import { linodeFactory } from '@linode/utilities';
import { waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import * as React from 'react';

import { objectStorageBucketFactory } from 'src/factories';
import { supportTicketFactory } from 'src/factories/support';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { storage, supportTicketStorageDefaults } from 'src/utilities/storage';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { SupportTicketDialog } from './SupportTicketDialog';

import type { SupportTicketDialogProps } from './SupportTicketDialog';

const mocks = vi.hoisted(() => ({
  useObjectStorageBuckets: vi.fn(),
}));

vi.mock(
  'src/features/ObjectStorage/Buckets/hooks/useObjectStorageBuckets',
  () => ({
    useObjectStorageBuckets: mocks.useObjectStorageBuckets,
  })
);

const props: SupportTicketDialogProps = {
  onClose: vi.fn(),
  onSuccess: vi.fn(),
  open: true,
};

const BUCKET_LABEL = 'example-bucket';
const LINODE_DESCRIPTION = 'My Linode is unreachable.';
const LINODE_SUMMARY = 'Linode connectivity issue';
const OPEN_TICKET = 'Open Ticket';
const SUPPORT_TICKETS_URL = '*/support/tickets';

describe('Support Ticket Drawer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storage.supportTicket.set(supportTicketStorageDefaults);
    mocks.useObjectStorageBuckets.mockReturnValue({
      data: [],
      error: null,
      isLoading: false,
    });
  });

  it('should render', async () => {
    const { getByText } = renderWithTheme(<SupportTicketDialog {...props} />);
    expect(getByText('Open a Support Ticket')).toBeVisible();
  });

  it('submits an Object Storage ticket without requiring a bucket', async () => {
    const user = userEvent.setup();
    storage.supportTicket.set({
      ...supportTicketStorageDefaults,
      description: 'I need help creating an Object Storage key.',
      entityType: 'bucket',
      summary: 'Object Storage key issue',
    });

    let requestPayload: unknown;
    server.use(
      http.post(SUPPORT_TICKETS_URL, async ({ request }) => {
        requestPayload = await request.json();
        return HttpResponse.json(supportTicketFactory.build({ id: 123 }));
      })
    );

    const { getByRole } = renderWithTheme(<SupportTicketDialog {...props} />);

    await user.click(getByRole('button', { name: OPEN_TICKET }));

    await vi.waitFor(() => {
      expect(requestPayload).toEqual({
        description: 'I need help creating an Object Storage key.',
        summary: 'Object Storage key issue',
      });
    });
    await waitFor(() => expect(props.onSuccess).toHaveBeenCalledWith(123, []));
  });

  it('includes the bucket and region when a bucket is selected', async () => {
    const user = userEvent.setup();
    const bucket = objectStorageBucketFactory.build({
      label: BUCKET_LABEL,
      region: 'us-east',
    });
    mocks.useObjectStorageBuckets.mockReturnValue({
      data: [bucket],
      error: null,
      isLoading: false,
    });
    storage.supportTicket.set({
      ...supportTicketStorageDefaults,
      description: 'Uploads to this bucket are failing.',
      entityId: 'us-east',
      entityInputValue: BUCKET_LABEL,
      entityType: 'bucket',
      summary: 'Bucket upload issue',
    });

    let requestPayload: unknown;
    server.use(
      http.post(SUPPORT_TICKETS_URL, async ({ request }) => {
        requestPayload = await request.json();
        return HttpResponse.json(supportTicketFactory.build({ id: 456 }));
      })
    );

    const { findByRole, getByRole } = renderWithTheme(
      <SupportTicketDialog {...props} />
    );

    await user.click(getByRole('combobox', { name: 'Bucket' }));
    await user.click(await findByRole('option', { name: BUCKET_LABEL }));
    await user.click(getByRole('button', { name: OPEN_TICKET }));

    await vi.waitFor(() => {
      expect(requestPayload).toEqual({
        bucket: BUCKET_LABEL,
        description: 'Uploads to this bucket are failing.',
        region: 'us-east',
        summary: 'Bucket upload issue',
      });
    });
    await waitFor(() => expect(props.onSuccess).toHaveBeenCalledWith(456, []));
  });

  it('submits a General ticket without an associated entity', async () => {
    const user = userEvent.setup();
    storage.supportTicket.set({
      ...supportTicketStorageDefaults,
      description: 'I need help with my account.',
      summary: 'General account issue',
    });

    let requestPayload: unknown;
    server.use(
      http.post(SUPPORT_TICKETS_URL, async ({ request }) => {
        requestPayload = await request.json();
        return HttpResponse.json(supportTicketFactory.build({ id: 789 }));
      })
    );

    const { findByRole, getByRole } = renderWithTheme(
      <SupportTicketDialog {...props} />
    );

    await user.click(
      getByRole('combobox', { name: 'What is this regarding?' })
    );
    await user.click(await findByRole('option', { name: 'General' }));
    await user.click(getByRole('button', { name: OPEN_TICKET }));

    await waitFor(() => {
      expect(requestPayload).toEqual({
        description: 'I need help with my account.',
        summary: 'General account issue',
      });
    });
    await waitFor(() => expect(props.onSuccess).toHaveBeenCalledWith(789, []));
  });

  it('includes the selected Linode ID in the request', async () => {
    const user = userEvent.setup();
    const linode = linodeFactory.build({ id: 123, label: 'example-linode' });
    storage.supportTicket.set({
      ...supportTicketStorageDefaults,
      description: LINODE_DESCRIPTION,
      entityType: 'linode_id',
      summary: LINODE_SUMMARY,
    });

    let requestPayload: unknown;
    server.use(
      http.post(SUPPORT_TICKETS_URL, async ({ request }) => {
        requestPayload = await request.json();
        return HttpResponse.json(supportTicketFactory.build({ id: 101 }));
      })
    );

    const { getByRole } = renderWithTheme(
      <SupportTicketDialog
        {...props}
        prefilledEntity={{ id: linode.id, type: 'linode_id' }}
      />
    );

    await user.click(getByRole('button', { name: OPEN_TICKET }));

    await waitFor(() => {
      expect(requestPayload).toEqual({
        description: LINODE_DESCRIPTION,
        linode_id: 123,
        summary: LINODE_SUMMARY,
      });
    });
    await waitFor(() => expect(props.onSuccess).toHaveBeenCalledWith(101, []));
  });

  it('requires a Linode for Linode tickets', async () => {
    const user = userEvent.setup();
    storage.supportTicket.set({
      ...supportTicketStorageDefaults,
      description: LINODE_DESCRIPTION,
      entityType: 'linode_id',
      summary: LINODE_SUMMARY,
    });
    const createTicket = vi.fn();
    server.use(
      http.post(SUPPORT_TICKETS_URL, () => {
        createTicket();
        return HttpResponse.json(supportTicketFactory.build());
      })
    );

    const { findByText, getByRole } = renderWithTheme(
      <SupportTicketDialog {...props} />
    );

    await user.click(getByRole('button', { name: OPEN_TICKET }));

    expect(await findByText('Please select a Linode.')).toBeVisible();
    expect(createTicket).not.toHaveBeenCalled();
  });

  it('validates required ticket fields', async () => {
    const user = userEvent.setup();
    storage.supportTicket.set({
      ...supportTicketStorageDefaults,
      entityType: 'bucket',
    });

    const { findByText, getByRole } = renderWithTheme(
      <SupportTicketDialog {...props} />
    );

    await user.click(getByRole('button', { name: OPEN_TICKET }));

    expect(await findByText('Summary is required.')).toBeVisible();
    expect(await findByText('Description is required.')).toBeVisible();
  });

  it('closes the dialog when canceled', async () => {
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(<SupportTicketDialog {...props} />);

    await user.click(getByRole('button', { name: 'Cancel' }));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
