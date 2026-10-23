import { destinationType } from '@linode/api-v4';
import { profileFactory } from '@linode/utilities';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  fillOutAkamaiObjectStorageDestinationFields,
  mockObjectStorageBuckets,
  mockScrollIntoView,
} from 'src/features/Delivery/Shared/testHelpers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { DestinationCreate } from './DestinationCreate';

const queryMocks = vi.hoisted(() => ({
  useObjectStorageBuckets: vi.fn().mockReturnValue({
    data: null,
    error: null,
    isLoading: true,
    isPending: true,
  }),
}));

vi.mock(
  'src/features/ObjectStorage/Buckets/hooks/useObjectStorageBuckets',
  () => ({
    useObjectStorageBuckets: queryMocks.useObjectStorageBuckets,
  })
);

const user = userEvent.setup({ delay: null });

describe('DestinationCreate', () => {
  beforeEach(() => {
    mockScrollIntoView();
    queryMocks.useObjectStorageBuckets.mockReturnValue({
      data: mockObjectStorageBuckets,
      error: null,
      isLoading: false,
      isPending: false,
    });
  });

  const renderDestinationCreate = () => {
    renderWithThemeAndHookFormContext({
      component: <DestinationCreate />,
      useFormOptions: {
        defaultValues: {
          type: destinationType.AkamaiObjectStorage,
        },
      },
    });
  };

  const verifyAndCreateDestination = async () => {
    const testConnectionButton = screen.getByRole('button', {
      name: 'Test Connection',
    });
    const createDestinationButton = screen.getByRole('button', {
      name: 'Create Destination',
    });

    expect(createDestinationButton).toBeDisabled();
    await user.click(testConnectionButton);
    await waitFor(() => expect(createDestinationButton).toBeEnabled());
    await user.click(createDestinationButton);
  };

  beforeEach(() => {
    server.use(
      http.get('*/profile', () => HttpResponse.json(profileFactory.build()))
    );
  });

  it.each(['test.com', ' test.com  '])(
    'should create an Akamai Object Storage destination using endpoint %j',
    async (endpoint) => {
      const createDestinationSpy = vi.fn();
      const verifyDestinationSpy = vi.fn();
      server.use(
        http.post(
          '*/monitor/streams/destinations/verify',
          async ({ request }) => {
            verifyDestinationSpy(await request.json());
            return HttpResponse.json({});
          }
        ),
        http.post('*/monitor/streams/destinations', async ({ request }) => {
          createDestinationSpy(await request.json());
          return HttpResponse.json({});
        })
      );
      renderDestinationCreate();

      await user.type(screen.getByLabelText('Destination Name'), 'Test');
      await fillOutAkamaiObjectStorageDestinationFields(user);
      const endpointInput = screen.getByLabelText('Endpoint');
      await user.clear(endpointInput);
      await user.type(endpointInput, endpoint);
      await verifyAndCreateDestination();

      const expectedPayload = expect.objectContaining({
        details: expect.objectContaining({ host: 'test.com' }),
      });
      expect(verifyDestinationSpy).toHaveBeenCalledWith(expectedPayload);
      await waitFor(() =>
        expect(createDestinationSpy).toHaveBeenCalledWith(expectedPayload)
      );
      expect(endpointInput).toHaveValue(endpoint);
    }
  );

  it.each(['https://test-endpoint.com', ' https://test-endpoint.com  '])(
    'should create a Custom HTTPS destination using endpoint URL %j',
    async (endpointUrl) => {
      const createDestinationSpy = vi.fn();
      const verifyDestinationSpy = vi.fn();
      server.use(
        http.post(
          '*/monitor/streams/destinations/verify',
          async ({ request }) => {
            verifyDestinationSpy(await request.json());
            return HttpResponse.json({});
          }
        ),
        http.post('*/monitor/streams/destinations', async ({ request }) => {
          createDestinationSpy(await request.json());
          return HttpResponse.json({});
        })
      );
      renderDestinationCreate();

      const destinationTypeAutocomplete =
        screen.getByLabelText('Destination Type');
      await user.click(destinationTypeAutocomplete);
      await user.click(await screen.findByText('Custom HTTPS'));
      await user.type(screen.getByLabelText('Destination Name'), 'Test');
      const endpointInput = screen.getByLabelText('Endpoint URL');
      await user.type(endpointInput, endpointUrl);
      const tlsHostnameInput = screen.getByLabelText('TLS Hostname');
      await user.type(tlsHostnameInput, ' tls.example.com  ');
      await user.type(screen.getByLabelText('CA Certificate'), 'ca-cert');
      await user.type(screen.getByLabelText('Client Certificate'), 'cert');
      await user.type(screen.getByLabelText('Client Private Key'), 'key');
      await verifyAndCreateDestination();

      const expectedPayload = expect.objectContaining({
        details: expect.objectContaining({
          endpoint_url: 'https://test-endpoint.com',
          client_certificate_details: {
            client_ca_certificate: 'ca-cert',
            client_certificate: 'cert',
            client_private_key: 'key',
            tls_hostname: 'tls.example.com',
          },
        }),
      });
      expect(verifyDestinationSpy).toHaveBeenCalledWith(expectedPayload);
      await waitFor(() =>
        expect(createDestinationSpy).toHaveBeenCalledWith(expectedPayload)
      );
      expect(endpointInput).toHaveValue(endpointUrl);
      expect(tlsHostnameInput).toHaveValue(' tls.example.com  ');
    }
  );
});
