import { streamType } from '@linode/api-v4';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, describe, expect } from 'vitest';

import { accountFactory } from 'src/factories';
import { mockScrollIntoView } from 'src/features/Delivery/Shared/testHelpers';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { StreamFormGeneralInfo } from './StreamFormGeneralInfo';

const queryMocks = vi.hoisted(() => ({
  useAccount: vi.fn().mockReturnValue({}),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useAccount: queryMocks.useAccount,
  };
});

const user = userEvent.setup();

describe('StreamFormGeneralInfo', () => {
  beforeEach(() => {
    mockScrollIntoView();
  });

  describe('when in create mode', () => {
    it('should render Name input and allow to type text', async () => {
      renderWithThemeAndHookFormContext({
        component: <StreamFormGeneralInfo mode="create" />,
      });

      // Type test value inside the input
      const nameInput = screen.getByLabelText('Stream Name');
      await user.type(nameInput, 'Test');

      await waitFor(() => {
        expect(nameInput.getAttribute('value')).toEqual('Test');
      });
    });

    describe('when user has Akamai Cloud Pulse Logs LKE-E Audit capability', () => {
      it('should render Stream type input and allow to select different options', async () => {
        const account = accountFactory.build({
          capabilities: ['Akamai Cloud Pulse Logs LKE-E Audit'],
        });

        queryMocks.useAccount.mockReturnValue({
          data: account,
          isLoading: false,
          error: null,
        });

        renderWithThemeAndHookFormContext({
          component: <StreamFormGeneralInfo mode="create" />,
          useFormOptions: {
            defaultValues: {
              stream: {
                type: streamType.AuditLogs,
              },
            },
          },
        });

        const streamTypesAutocomplete = screen.getByRole('combobox');

        expect(streamTypesAutocomplete).toHaveValue('Audit Logs');

        // Open the dropdown
        await user.click(streamTypesAutocomplete);

        // Select the "Kubernetes API Audit Logs" option
        const kubernetesApiAuditLogs = await screen.findByText(
          'Kubernetes API Audit Logs'
        );
        await user.click(kubernetesApiAuditLogs);

        await waitFor(() => {
          expect(streamTypesAutocomplete).toHaveValue(
            'Kubernetes API Audit Logs'
          );
        });
      });
    });

    describe('when user does not have Akamai Cloud Pulse Logs LKE-E Audit capability and vpnGatewayEnabled flag is disabled', () => {
      it('should render disabled Stream type input with Audit Logs selected', async () => {
        const account = accountFactory.build({
          capabilities: [],
        });

        queryMocks.useAccount.mockReturnValue({
          data: account,
          isLoading: false,
          error: null,
        });

        renderWithThemeAndHookFormContext({
          component: <StreamFormGeneralInfo mode="create" />,
          options: {
            flags: { aclpLogs: { vpnGatewayEnabled: false } },
          },
          useFormOptions: {
            defaultValues: {
              stream: {
                type: streamType.AuditLogs,
              },
            },
          },
        });

        const streamTypesAutocomplete = screen.getByRole('combobox');

        expect(streamTypesAutocomplete).toBeDisabled();
        expect(streamTypesAutocomplete).toHaveValue('Audit Logs');
      });
    });
  });

  describe('given "aclpLogs.vpnGatewayEnabled" feature flag', () => {
    const vpnGatewayStreamTypes = [
      {
        description:
          'VPN Gateway IPSec logs capture state-changing operations on VPN Gateway resources, and are delivered in native IPSec log format.',
        label: 'VPN Gateway IPSec Logs',
        type: streamType.VPNGW_IPSec,
      },
      {
        description:
          'VPN Gateway BGP logs capture state-changing operations on VPN Gateway resources, and are delivered in native BGP log format.',
        label: 'VPN Gateway BGP Logs',
        type: streamType.VPNGW_BGP,
      },
    ];

    beforeEach(() => {
      queryMocks.useAccount.mockReturnValue({});
    });

    const renderInCreateMode = (vpnGatewayEnabled: boolean) =>
      renderWithThemeAndHookFormContext({
        component: <StreamFormGeneralInfo mode="create" />,
        options: {
          flags: { aclpLogs: { vpnGatewayEnabled } },
        },
        useFormOptions: {
          defaultValues: {
            stream: {
              type: streamType.AuditLogs,
            },
          },
        },
      });

    const getStreamTypeOptionLabels = async () => {
      await user.click(screen.getByRole('combobox'));
      const options = await screen.findAllByRole('option');

      return options.map(({ textContent }) => textContent);
    };

    describe('when flag is enabled', () => {
      it('should render enabled Stream type input with VPN Gateway options', async () => {
        renderInCreateMode(true);

        expect(screen.getByRole('combobox')).toBeEnabled();
        expect(await getStreamTypeOptionLabels()).toEqual([
          'Audit Logs',
          'VPN Gateway IPSec Logs',
          'VPN Gateway BGP Logs',
        ]);
      });

      it.each(vpnGatewayStreamTypes)(
        'should allow to select "$label" option and render its description',
        async ({ description, label }) => {
          renderInCreateMode(true);
          const streamTypesAutocomplete = screen.getByRole('combobox');

          await user.click(streamTypesAutocomplete);
          await user.click(await screen.findByRole('option', { name: label }));

          await waitFor(() => {
            expect(streamTypesAutocomplete).toHaveValue(label);
          });
          expect(screen.getByText(description)).toBeVisible();
        }
      );
    });

    describe('when in edit mode', () => {
      it.each(vpnGatewayStreamTypes)(
        'should render disabled Stream type input with "$label" selected',
        ({ description, label, type }) => {
          renderWithThemeAndHookFormContext({
            component: <StreamFormGeneralInfo mode="edit" />,
            options: {
              flags: { aclpLogs: { vpnGatewayEnabled: true } },
            },
            useFormOptions: {
              defaultValues: {
                stream: { type },
              },
            },
          });

          const streamTypesAutocomplete = screen.getByRole('combobox');

          expect(streamTypesAutocomplete).toBeDisabled();
          expect(streamTypesAutocomplete).toHaveValue(label);
          expect(screen.getByText(description)).toBeVisible();
        }
      );
    });
  });

  describe('when in edit mode and with streamId prop', () => {
    it('should render Name input and allow to type text', async () => {
      renderWithThemeAndHookFormContext({
        component: <StreamFormGeneralInfo mode="edit" />,
      });

      // Type test value inside the input
      const nameInput = screen.getByLabelText('Stream Name');
      await user.type(nameInput, 'Test');

      await waitFor(() => {
        expect(nameInput.getAttribute('value')).toEqual('Test');
      });
    });

    it('should render disabled Stream type input', async () => {
      renderWithThemeAndHookFormContext({
        component: <StreamFormGeneralInfo mode="edit" />,
        useFormOptions: {
          defaultValues: {
            stream: {
              type: streamType.AuditLogs,
            },
          },
        },
      });

      const streamTypesAutocomplete = screen.getByRole('combobox');

      expect(streamTypesAutocomplete).toBeDisabled();
      expect(streamTypesAutocomplete).toHaveValue('Audit Logs');
    });
  });
});
