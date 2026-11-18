import { act, fireEvent, waitFor } from '@testing-library/react';
import { DateTime } from 'luxon';
import md5 from 'md5';
import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import {
  expectNotificationBannerText,
  getShadowRootElement,
} from '../../testHelpers';
import { DismissibleNotificationBanner } from './DismissibleNotificationBanner';

import type { ManagerPreferences } from '@linode/utilities';

/** Same key the local hook stores: md5(JSON.stringify(preferenceKey)). */
const preferenceHash = (preferenceKey: string) =>
  md5(JSON.stringify(preferenceKey));

const queryMocks = vi.hoisted(() => ({
  preferences: {} as ManagerPreferences,
  updatePreferences: vi.fn(),
}));

vi.mock('@linode/queries', async () => {
  const actual =
    await vi.importActual<typeof import('@linode/queries')>('@linode/queries');

  return {
    ...actual,
    useMutatePreferences: () => ({
      mutateAsync: queryMocks.updatePreferences,
    }),
    usePreferences: (
      select?: (preferences: ManagerPreferences | undefined) => unknown
    ) => ({
      data: select ? select(queryMocks.preferences) : queryMocks.preferences,
    }),
  };
});

const preferenceKey = 'dismissible-banner';
const bannerCopy = 'This is a dismissible banner';
const bannerTag = 'cds-notification-banner';
const closeButtonSelector = 'button[aria-label="Close notification"]';

const getBannerHost = async () => {
  let host: HTMLElement | null = null;

  await waitFor(() => {
    host = document.querySelector(bannerTag);
    expect(host?.shadowRoot).toBeTruthy();
  });

  return host!;
};

const slotText = async (banner: HTMLElement) => {
  const slot = await getShadowRootElement<HTMLSlotElement>(banner, 'slot');

  return (slot?.assignedNodes({ flatten: true }) ?? [])
    .map((node) => node.textContent ?? '')
    .join('');
};

/**
 * jsdom never runs the close animation, so `dismissed` is not fired until
 * `animationend` is dispatched on the banner container.
 */
const dismissBanner = async (banner: HTMLElement) => {
  const closeButton = await getShadowRootElement<HTMLButtonElement>(
    banner,
    closeButtonSelector
  );

  expect(closeButton).toBeTruthy();

  await act(async () => {
    fireEvent.click(closeButton!);
  });

  const element = banner as HTMLElement & { updateComplete?: Promise<void> };
  await element.updateComplete;
  await Promise.resolve();

  const container = await getShadowRootElement<HTMLElement>(
    banner,
    '.cds-banner__container.is-dismissing'
  );

  expect(container).toBeTruthy();

  await act(async () => {
    container!.dispatchEvent(new Event('animationend'));
  });
};

describe('Dismissible Notification banner', () => {
  beforeEach(() => {
    queryMocks.preferences = {};
    queryMocks.updatePreferences.mockReset();
    queryMocks.updatePreferences.mockResolvedValue({});
  });

  it('renders slotted content and the shadow-dom close button', async () => {
    renderWithTheme(
      <DismissibleNotificationBanner preferenceKey={preferenceKey} type="info">
        <p>{bannerCopy}</p>
      </DismissibleNotificationBanner>
    );

    const banner = await getBannerHost();

    expect(banner).toHaveAttribute('type', 'info');
    expect(
      (banner as HTMLElement & { dismissible?: boolean }).dismissible
    ).toBe(true);
    expect(await slotText(banner)).toContain(bannerCopy);

    const closeButton = await getShadowRootElement<HTMLButtonElement>(
      banner,
      closeButtonSelector
    );

    expect(closeButton).toBeTruthy();
  });

  it('renders the text property inside the shadow root', async () => {
    renderWithTheme(
      <DismissibleNotificationBanner
        preferenceKey={preferenceKey}
        text="Preference saved"
        type="success"
      />
    );

    await expectNotificationBannerText('Preference saved');

    const banner = await getBannerHost();
    expect(banner).toHaveAttribute('type', 'success');
  });

  it('forwards CDS bannerId and dismissedAfter onto the host', async () => {
    renderWithTheme(
      <DismissibleNotificationBanner
        bannerId="vpc-landing-banner"
        dismissedAfter={5000}
        preferenceKey={preferenceKey}
      >
        <p>{bannerCopy}</p>
      </DismissibleNotificationBanner>
    );

    const banner = (await getBannerHost()) as HTMLElement & {
      bannerId?: string;
      dismissedAfter?: number;
    };

    expect(banner.bannerId).toBe('vpc-landing-banner');
    expect(banner.dismissedAfter).toBe(5000);
  });

  it('hides the banner and stores the preference when dismissed', async () => {
    renderWithTheme(
      <DismissibleNotificationBanner preferenceKey={preferenceKey}>
        <p>{bannerCopy}</p>
      </DismissibleNotificationBanner>
    );

    await dismissBanner(await getBannerHost());

    await waitFor(() => {
      expect(document.querySelector(bannerTag)).not.toBeInTheDocument();
    });

    const hash = preferenceHash(preferenceKey);

    expect(queryMocks.updatePreferences).toHaveBeenCalledWith({
      dismissed_notifications: {
        [hash]: expect.objectContaining({
          created: expect.any(String),
          expiry: undefined,
          id: hash,
          label: undefined,
        }),
      },
    });
  });

  it('stores expiry and label from options', async () => {
    const expiry = DateTime.utc().plus({ days: 7 }).toISO()!;

    renderWithTheme(
      <DismissibleNotificationBanner
        options={{ expiry, label: 'vpc-landing' }}
        preferenceKey={preferenceKey}
      >
        <p>{bannerCopy}</p>
      </DismissibleNotificationBanner>
    );

    await dismissBanner(await getBannerHost());

    const hash = preferenceHash(preferenceKey);

    await waitFor(() => {
      expect(queryMocks.updatePreferences).toHaveBeenCalledWith({
        dismissed_notifications: {
          [hash]: expect.objectContaining({
            created: expect.any(String),
            expiry,
            id: hash,
            label: 'vpc-landing',
          }),
        },
      });
    });
  });

  it('renders nothing when the preference is already dismissed', () => {
    const hash = preferenceHash(preferenceKey);

    queryMocks.preferences = {
      dismissed_notifications: {
        [hash]: {
          created: DateTime.utc().toISO()!,
          id: hash,
        },
      },
    };

    renderWithTheme(
      <DismissibleNotificationBanner preferenceKey={preferenceKey}>
        <p>{bannerCopy}</p>
      </DismissibleNotificationBanner>
    );

    expect(document.querySelector(bannerTag)).not.toBeInTheDocument();
  });

  it('still renders when the stored dismissal has expired', async () => {
    const hash = preferenceHash(preferenceKey);

    queryMocks.preferences = {
      dismissed_notifications: {
        [hash]: {
          created: DateTime.utc().toISO()!,
          expiry: DateTime.utc().minus({ minutes: 5 }).toISO()!,
          id: hash,
        },
      },
    };

    renderWithTheme(
      <DismissibleNotificationBanner preferenceKey={preferenceKey}>
        <p>{bannerCopy}</p>
      </DismissibleNotificationBanner>
    );

    expect(await slotText(await getBannerHost())).toContain(bannerCopy);
  });
});
