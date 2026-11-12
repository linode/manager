import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';
import { act } from 'react';

import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { InferencePlatformContext } from '../InferencePlatformContext';
import { CreateApiKeyDrawer } from './CreateApiKeyDrawer';

import type { InferenceModel } from '@linode/api-v4';

vi.mock('../hooks/useInferenceApiKeyPermissions', () => ({
  useInferenceAccountPermissions: () => ({
    can: () => true,
    isChecking: false,
    isError: false,
    reason: '',
    refetch: vi.fn(),
  }),
}));

const defaultProps = {
  onClose: vi.fn(),
  open: true,
};

/**
 * Helper to find a CDS button host element by its text content
 */
const getCdsButtonHostByText = (
  root: ParentNode,
  text: string
): HTMLElement | undefined =>
  // eslint-disable-next-line testing-library/no-node-access -- CDS web component
  Array.from(root.querySelectorAll<HTMLElement>('cds-button')).find(
    (button) => button.textContent?.trim() === text
  );

/**
 * Helper to find a CDS text field by looking for the form-label with the given text
 */
const getCdsTextFieldByLabel = (
  root: ParentNode,
  labelText: string
): HTMLElement | null => {
  // eslint-disable-next-line testing-library/no-node-access -- CDS web component
  const formLabels = root.querySelectorAll('cds-form-label');
  for (const label of Array.from(formLabels)) {
    if (label.textContent?.trim() === labelText) {
      // eslint-disable-next-line testing-library/no-node-access -- CDS web component
      const formField = label.closest('cds-form-field');
      // eslint-disable-next-line testing-library/no-node-access -- CDS web component
      return formField?.querySelector('cds-text-field') ?? null;
    }
  }
  return null;
};

describe('CreateApiKeyDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the drawer with title', () => {
    const { getByText } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} />
    );

    // CDS Drawer has the title in a slot, not as a heading role
    expect(getByText('Create API Key')).toBeVisible();
  });

  it('renders the label field', () => {
    const { container } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} />
    );

    // CDS form-label elements don't connect with inputs for getByLabelText
    const textField = getCdsTextFieldByLabel(container, 'Name');
    expect(textField).toBeInTheDocument();
  });

  it('renders the description field', () => {
    const { getByText } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} />
    );

    // CDS form-label elements render the text
    expect(getByText('Description')).toBeVisible();
  });

  it('renders expiry options', () => {
    const { getByText } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} />
    );

    // CDS radio buttons don't have role="radio" accessible, check labels
    expect(getByText('In 6 months')).toBeVisible();
    expect(getByText('In 3 months')).toBeVisible();
    expect(getByText('Never')).toBeVisible();
  });

  it('has 6 months selected by default', () => {
    const { container } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} />
    );

    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container -- CDS web component
    const radioButtons = container.querySelectorAll('cds-radio-button');
    // First radio button should be checked (6 months) - CDS reflects checked as a property
    const firstRadio = radioButtons[0] as HTMLElement & { checked?: boolean };
    expect(firstRadio?.checked).toBe(true);
  });

  it('shows error when submitting without a label', async () => {
    const user = userEvent.setup();
    renderWithTheme(<CreateApiKeyDrawer {...defaultProps} />);

    const createButton = getCdsButtonHostByText(
      document.body,
      'Create API key'
    );
    expect(createButton).toBeInTheDocument();
    await user.click(createButton!);

    // Error is shown via NotificationBanner
    await waitFor(() => {
      // eslint-disable-next-line testing-library/no-node-access -- CDS web component
      const banner = document.body.querySelector(
        'cds-notification-banner'
      ) as HTMLElement & { text?: string };
      expect(banner).toBeInTheDocument();
      // CDS web component sets text as a property, not an attribute
      expect(banner?.text).toBe('Name is required');
    });
  });

  it('calls onClose when cancel button is clicked', async () => {
    const user = userEvent.setup();
    renderWithTheme(<CreateApiKeyDrawer {...defaultProps} />);

    const cancelButton = getCdsButtonHostByText(document.body, 'Cancel');
    expect(cancelButton).toBeVisible();
    await user.click(cancelButton!);

    expect(defaultProps.onClose).toHaveBeenCalled();
  });

  it('creates an API key successfully', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('*/v4beta/inference/api-keys', () => {
        return HttpResponse.json({
          allowed_models: ['*'],
          created: '2024-01-01T00:00:00Z',
          description: 'Test description',
          expiry: '2024-07-01T00:00:00Z',
          id: 1,
          key: 'linf_abc123_full_secret_key',
          key_prefix: 'linf_abc123',
          key_type: 'user',
          label: 'Test Key',
          last_used: null,
          status: 'active',
          updated: '2024-01-01T00:00:00Z',
        });
      })
    );

    const { container, getByText } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} />
    );

    // Populate the Name field by dispatching the CDS `change` event, matching
    // the way the component reads `e.detail` in its onChange handler.
    const labelInput = getCdsTextFieldByLabel(container, 'Name');
    expect(labelInput).toBeInTheDocument();
    act(() => {
      labelInput!.dispatchEvent(
        new CustomEvent('change', { bubbles: true, detail: 'Test Key' })
      );
    });

    const createButton = getCdsButtonHostByText(
      document.body,
      'Create API key'
    );
    await user.click(createButton!);

    // Should show the secret token dialog with the confirmation button
    await waitFor(() => {
      expect(getByText('I Have Saved My API Key')).toBeVisible();
    });
  });

  it('does not render when open is false', () => {
    const { container } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} open={false} />
    );

    // CDS Drawer still renders children but doesn't have 'open' attribute
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container -- CDS web component
    const drawer = container.querySelector('cds-drawer');
    expect(drawer).not.toHaveAttribute('open');
  });

  it('shows an error and disables submit when Name exceeds 255 characters', () => {
    const { container, getByText } = renderWithTheme(
      <CreateApiKeyDrawer {...defaultProps} />
    );

    const labelInput = getCdsTextFieldByLabel(container, 'Name') as
      | (HTMLElement & { value?: string })
      | null;
    expect(labelInput).toBeInTheDocument();

    // Simulate a paste of 300 chars via a CDS-style change event.
    const longString = 'a'.repeat(300);
    act(() => {
      labelInput!.dispatchEvent(
        new CustomEvent('change', { bubbles: true, detail: longString })
      );
    });

    const reflected =
      labelInput!.value ?? labelInput!.getAttribute('value') ?? '';
    expect(reflected.length).toBe(300);

    // The character counter is rendered inside cds-form-field's shadow DOM,
    // but its value is set on the host via the `annotation` property.
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container -- CDS web component with shadow DOM
    const formField = container.querySelector('cds-form-field') as
      | (HTMLElement & { annotation?: string; error?: boolean })
      | null;
    expect(formField?.annotation).toBe('300/255');
    expect(formField?.error).toBe(true);

    // Error message content is slotted as light DOM, so it is queryable.
    getByText(/name cannot exceed 255 characters/i);

    // Submit button is disabled while the value is too long. cds-button
    // doesn't expose a native `button` role, so query by data-testid.
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container -- CDS web component
    const submit = container.querySelector(
      '[data-testid="create-api-key-submit"]'
    ) as (HTMLElement & { disabled?: boolean }) | null;
    expect(submit?.disabled).toBe(true);
  });

  describe('Allowed models', () => {
    const buildModel = (id: string): InferenceModel =>
      ({
        id,
        label: id,
        lifecycle_status: 'active',
        modalities: { input: ['text'], output: ['text'] },
        playground_available: true,
        provider: { id: 'test', name: 'Test' },
        regions: ['us-ord'],
        tags: [],
        type: 'text-generation',
        use_cases: [],
      }) as unknown as InferenceModel;

    const models = [
      buildModel('zeta-1'),
      buildModel('alpha-1'),
      buildModel('mu-1'),
    ];

    const renderWithModels = () =>
      renderWithTheme(
        <InferencePlatformContext.Provider
          value={{ isModelsLoading: false, models }}
        >
          <CreateApiKeyDrawer {...defaultProps} />
        </InferencePlatformContext.Provider>
      );

    /**
     * Locate a CDS checkbox host by its slotted label text.
     */
    const getCheckbox = (root: ParentNode, label: string) =>
      // eslint-disable-next-line testing-library/no-node-access -- CDS web component
      Array.from(root.querySelectorAll<HTMLElement>('cds-checkbox')).find(
        (el) => el.textContent?.trim() === label
      );

    it('has "All" checked by default and does not render per-model checkboxes', () => {
      const { container } = renderWithModels();
      const all = getCheckbox(container, 'All') as
        | (HTMLElement & { checked?: boolean })
        | undefined;
      expect(all?.checked).toBe(true);
      expect(getCheckbox(container, 'alpha-1')).toBeUndefined();
      expect(getCheckbox(container, 'mu-1')).toBeUndefined();
      expect(getCheckbox(container, 'zeta-1')).toBeUndefined();
    });

    it('reveals model checkboxes in alphabetical order when "All" is unchecked', () => {
      const { container } = renderWithModels();
      const all = getCheckbox(container, 'All')!;
      act(() => {
        all.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: false })
        );
      });

      // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container -- CDS web component
      const rendered = Array.from(container.querySelectorAll('cds-checkbox'))
        .map((el) => el.textContent?.trim() ?? '')
        .filter((t) => t !== 'All');
      expect(rendered).toEqual(['alpha-1', 'mu-1', 'zeta-1']);
    });

    it('submits allowed_models: ["*"] when "All" is checked', async () => {
      const user = userEvent.setup();
      let capturedBody: unknown = null;
      server.use(
        http.post('*/v4beta/inference/api-keys', async ({ request }) => {
          capturedBody = await request.json();
          return HttpResponse.json({
            allowed_models: ['*'],
            created: '2024-01-01T00:00:00Z',
            description: '',
            expiry: null,
            id: 1,
            key: 'linf_abc123_full_secret_key',
            key_prefix: 'linf_abc123',
            key_type: 'user',
            label: 'Test Key',
            last_used: null,
            status: 'active',
            updated: '2024-01-01T00:00:00Z',
          });
        })
      );

      const { container } = renderWithModels();

      const labelInput = getCdsTextFieldByLabel(container, 'Name');
      act(() => {
        labelInput!.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: 'Test Key' })
        );
      });

      const submit = getCdsButtonHostByText(document.body, 'Create API key');
      await user.click(submit!);

      await waitFor(() => {
        expect(
          (capturedBody as { allowed_models?: string[] })?.allowed_models
        ).toEqual(['*']);
      });
    });

    it('submits the selected subset when "All" is unchecked', async () => {
      const user = userEvent.setup();
      let capturedBody: unknown = null;
      server.use(
        http.post('*/v4beta/inference/api-keys', async ({ request }) => {
          capturedBody = await request.json();
          return HttpResponse.json({
            allowed_models: ['alpha-1', 'mu-1'],
            created: '2024-01-01T00:00:00Z',
            description: '',
            expiry: null,
            id: 1,
            key: 'linf_abc123',
            key_prefix: 'linf_abc',
            key_type: 'user',
            label: 'Test Key',
            last_used: null,
            status: 'active',
            updated: '2024-01-01T00:00:00Z',
          });
        })
      );

      const { container } = renderWithModels();

      // Uncheck "All"
      const all = getCheckbox(container, 'All')!;
      act(() => {
        all.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: false })
        );
      });

      // Select two models
      act(() => {
        getCheckbox(container, 'alpha-1')!.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: true })
        );
        getCheckbox(container, 'mu-1')!.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: true })
        );
      });

      // Fill Name
      const labelInput = getCdsTextFieldByLabel(container, 'Name');
      act(() => {
        labelInput!.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: 'Test Key' })
        );
      });

      const submit = getCdsButtonHostByText(document.body, 'Create API key');
      await user.click(submit!);

      await waitFor(() => {
        expect(
          (capturedBody as { allowed_models?: string[] })?.allowed_models
        ).toEqual(['alpha-1', 'mu-1']);
      });
    });

    it('submits allowed_models: ["*"] when "All" is unchecked and no model is selected', async () => {
      const user = userEvent.setup();
      let capturedBody: unknown = null;
      server.use(
        http.post('*/v4beta/inference/api-keys', async ({ request }) => {
          capturedBody = await request.json();
          return HttpResponse.json({
            allowed_models: ['*'],
            created: '2024-01-01T00:00:00Z',
            description: '',
            expiry: null,
            id: 1,
            key: 'linf_abc123',
            key_prefix: 'linf_abc',
            key_type: 'user',
            label: 'Test Key',
            last_used: null,
            status: 'active',
            updated: '2024-01-01T00:00:00Z',
          });
        })
      );

      const { container } = renderWithModels();

      // Uncheck "All"
      const all = getCheckbox(container, 'All')!;
      act(() => {
        all.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: false })
        );
      });

      // Fill Name so we get past label validation
      const labelInput = getCdsTextFieldByLabel(container, 'Name');
      act(() => {
        labelInput!.dispatchEvent(
          new CustomEvent('change', { bubbles: true, detail: 'Test Key' })
        );
      });

      const submit = getCdsButtonHostByText(document.body, 'Create API key');
      await user.click(submit!);

      await waitFor(() => {
        expect(
          (capturedBody as { allowed_models?: string[] })?.allowed_models
        ).toEqual(['*']);
      });
    });
  });
});
