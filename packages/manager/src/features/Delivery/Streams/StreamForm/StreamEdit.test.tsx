import { streamStatus, streamType } from '@linode/api-v4';
import { regionFactory } from '@linode/utilities';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  akamaiObjectStorageDestinationFactory,
  streamFactory,
} from 'src/factories';
import { vpnGatewayFactory } from 'src/factories/vpngateways';
import { MASKED_VALUE } from 'src/features/Delivery/Destinations/constants';
import {
  fillOutAkamaiObjectStorageDestinationFields,
  mockScrollIntoView,
  waitForLoadingToComplete,
} from 'src/features/Delivery/Shared/testHelpers';
import { StreamEdit } from 'src/features/Delivery/Streams/StreamForm/StreamEdit';
import { makeResourcePage } from 'src/mocks/serverHandlers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

const user = userEvent.setup({ delay: null });

const streamId = 123;
const mockDestinations = [
  akamaiObjectStorageDestinationFactory.build({ id: 1 }),
];
const mockStream = streamFactory.build({
  id: streamId,
  label: `Stream ${streamId}`,
  destinations: mockDestinations,
});

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
    useParams: vi.fn().mockReturnValue({ streamId: 123 }),
  };
});

describe('StreamEdit', () => {
  beforeEach(() => {
    mockScrollIntoView();
  });

  const testConnectionButtonText = 'Test Connection';
  const saveStreamButtonText = 'Save Changes';

  const fillOutNewDestinationForm = async () => {
    const destinationNameInput = screen.getByLabelText('Destination Name');
    await user.clear(destinationNameInput);
    await user.type(destinationNameInput, 'Test destination name');
    const createNewTestDestination = await screen.findByText(
      'Test destination name',
      { exact: false }
    );
    await user.click(createNewTestDestination);

    await fillOutAkamaiObjectStorageDestinationFields(user);
  };

  it('should render edited stream when stream fetched properly', async () => {
    server.use(
      http.get(`*/monitor/streams/${streamId}`, () => {
        return HttpResponse.json(mockStream);
      }),
      http.get('*/monitor/streams/destinations', () => {
        return HttpResponse.json(makeResourcePage(mockDestinations));
      })
    );

    renderWithThemeAndHookFormContext({
      component: <StreamEdit />,
    });

    await waitForLoadingToComplete();

    expect(screen.getByLabelText('Stream Name')).toHaveValue(
      `Stream ${streamId}`
    );
    expect(screen.getByLabelText('Stream Type')).toHaveValue('Audit Logs');
    expect(screen.getByLabelText('Destination Type')).toHaveValue(
      'Akamai Object Storage'
    );
    expect(screen.getByLabelText('Destination Name')).toHaveValue(
      'Akamai Object Storage Destination 1'
    );

    // Host:
    expect(screen.getByText('destinations-bucket-name.host.com')).toBeVisible();
    // Bucket:
    expect(screen.getByText('destinations-bucket-name')).toBeVisible();
    // Access Key:
    expect(screen.getByTestId('access-key')).toHaveTextContent(MASKED_VALUE);
    // Secret Key:
    expect(screen.getByTestId('secret-key')).toHaveTextContent(MASKED_VALUE);
    // Log Path:
    expect(screen.getByText('file')).toBeVisible();
  });

  describe('given an Audit Logs stream with saved event categories', () => {
    const renderAuditLogsStreamEdit = async (
      auditLogEventCategoriesEnabled: boolean
    ) => {
      const editStreamSpy = vi.fn();
      const auditStream = {
        ...mockStream,
        details: { sub_types: ['data_events'] },
      };

      server.use(
        http.get(`*/monitor/streams/${streamId}`, () => {
          return HttpResponse.json(auditStream);
        }),
        http.get('*/monitor/streams/destinations', () => {
          return HttpResponse.json(makeResourcePage(mockDestinations));
        }),
        http.put(`*/monitor/streams/${streamId}`, async ({ request }) => {
          editStreamSpy(await request.json());
          return HttpResponse.json(auditStream);
        })
      );

      renderWithThemeAndHookFormContext({
        component: <StreamEdit />,
        options: { flags: { aclpLogs: { auditLogEventCategoriesEnabled } } },
      });
      await waitForLoadingToComplete();

      return editStreamSpy;
    };

    it('should show exactly the saved event categories and submit the updated selection', async () => {
      const editStreamSpy = await renderAuditLogsStreamEdit(true);
      const dataEvents = screen.getByRole('checkbox', { name: 'Data Events' });
      const loginEvents = screen.getByRole('checkbox', {
        name: 'Login Events',
      });

      expect(
        screen.getByRole('checkbox', { name: 'Management Events' })
      ).not.toBeChecked();
      expect(dataEvents).toBeChecked();
      expect(loginEvents).not.toBeChecked();

      await user.click(dataEvents);
      await user.click(loginEvents);
      await user.click(
        screen.getByRole('button', { name: saveStreamButtonText })
      );

      await waitFor(() => {
        expect(editStreamSpy).toHaveBeenCalledWith(
          expect.objectContaining({ details: { sub_types: ['login_events'] } })
        );
      });
    });

    it('should hide event categories and submit null details when the flag is disabled', async () => {
      const editStreamSpy = await renderAuditLogsStreamEdit(false);

      expect(
        screen.queryByRole('checkbox', {
          name: /^(Management Events|Data Events|Login Events)$/,
        })
      ).not.toBeInTheDocument();

      await user.type(screen.getByLabelText('Stream Name'), ' updated');
      await user.click(
        screen.getByRole('button', { name: saveStreamButtonText })
      );

      await waitFor(() => {
        expect(editStreamSpy).toHaveBeenCalledWith(
          expect.objectContaining({ details: null })
        );
      });
    });
  });

  describe('given Test Connection and Save Changes buttons', () => {
    describe('when creating new destination and connection verified positively', () => {
      const editStreamSpy = vi.fn();
      const createDestinationSpy = vi.fn();
      const verifyDestinationSpy = vi.fn();

      it("should enable Save Changes button and perform proper calls when it's clicked", async () => {
        server.use(
          http.get('*/monitor/streams/destinations', () => {
            return HttpResponse.json(makeResourcePage(mockDestinations));
          }),
          http.post('*/monitor/streams/destinations/verify', () => {
            verifyDestinationSpy();
            return HttpResponse.json({});
          }),
          http.post('*/monitor/streams/destinations', () => {
            createDestinationSpy();
            return HttpResponse.json(mockDestinations[0]);
          }),
          http.get(`*/monitor/streams/${streamId}`, () => {
            return HttpResponse.json(mockStream);
          }),
          http.put(`*/monitor/streams/${streamId}`, () => {
            editStreamSpy();
            return HttpResponse.json({});
          })
        );

        renderWithThemeAndHookFormContext({
          component: <StreamEdit />,
        });

        await waitForLoadingToComplete();
        await fillOutNewDestinationForm();

        const testConnectionButton = screen.getByRole('button', {
          name: testConnectionButtonText,
        });
        const saveStreamButton = screen.getByRole('button', {
          name: saveStreamButtonText,
        });
        expect(saveStreamButton).toBeDisabled();

        // Test connection
        await user.click(testConnectionButton);
        await waitFor(() => {
          expect(verifyDestinationSpy).toHaveBeenCalled();
        });

        await waitFor(() => {
          expect(saveStreamButton).toBeEnabled();
        });

        // Edit stream
        await user.click(saveStreamButton);
        await waitFor(() => {
          expect(createDestinationSpy).toHaveBeenCalled();
        });

        await waitFor(() => {
          expect(editStreamSpy).toHaveBeenCalled();
        });
      });
    });

    describe('when creating new destination and connection verified negatively', () => {
      const verifyDestinationSpy = vi.fn();

      it('should not enable Save Changes button', async () => {
        server.use(
          http.get('*/monitor/streams/destinations', () => {
            return HttpResponse.json(makeResourcePage(mockDestinations));
          }),
          http.post('*/monitor/streams/destinations/verify', () => {
            verifyDestinationSpy();
            return HttpResponse.error();
          }),
          http.get(`*/monitor/streams/${streamId}`, () => {
            return HttpResponse.json(mockStream);
          })
        );

        renderWithThemeAndHookFormContext({
          component: <StreamEdit />,
        });
        await waitForLoadingToComplete();

        const testConnectionButton = screen.getByRole('button', {
          name: testConnectionButtonText,
        });
        const saveStreamButton = screen.getByRole('button', {
          name: saveStreamButtonText,
        });

        await fillOutNewDestinationForm();

        expect(saveStreamButton).toBeDisabled();

        await user.click(testConnectionButton);
        await waitFor(() => {
          expect(verifyDestinationSpy).toHaveBeenCalled();
        });

        expect(saveStreamButton).toBeDisabled();
      });
    });

    describe('when selecting existing destination', () => {
      const editStreamSpy = vi.fn();
      const createDestinationSpy = vi.fn();

      it("should enable Save Changes button and perform proper calls when it's clicked", async () => {
        server.use(
          http.get('*/monitor/streams/destinations', () => {
            return HttpResponse.json(makeResourcePage(mockDestinations));
          }),
          http.post('*/monitor/streams/destinations', () => {
            createDestinationSpy();
            return HttpResponse.json(mockDestinations[0]);
          }),
          http.get(`*/monitor/streams/${streamId}`, () => {
            return HttpResponse.json(mockStream);
          }),
          http.put(`*/monitor/streams/${streamId}`, () => {
            editStreamSpy();
            return HttpResponse.json({});
          })
        );

        renderWithThemeAndHookFormContext({
          component: <StreamEdit />,
        });
        await waitForLoadingToComplete();

        // Change name and leave existing destination
        const streamNameInput = screen.getByLabelText('Stream Name');
        await user.type(streamNameInput, 'Test');

        const testConnectionButton = screen.getByRole('button', {
          name: testConnectionButtonText,
        });
        const editStreamButton = screen.getByRole('button', {
          name: saveStreamButtonText,
        });

        // Save Changes button should not be disabled with existing destination selected
        expect(editStreamButton).toBeEnabled();

        // Test connection should be disabled when using existing destination
        expect(testConnectionButton).toBeDisabled();

        // Edit stream
        await user.click(editStreamButton);

        // New destination should not be created with existing destination selected
        expect(createDestinationSpy).not.toHaveBeenCalled();
        await waitFor(() => {
          expect(editStreamSpy).toHaveBeenCalled();
        });
      });
    });

    describe('when stream has a blocking status', () => {
      const blockingStatuses = [
        streamStatus.Deactivating,
        streamStatus.Failed,
        streamStatus.Provisioning,
      ];

      it.each(blockingStatuses)(
        'should disable Save Changes button and show info tooltip when status is %s',
        async (status) => {
          server.use(
            http.get('*/monitor/streams/destinations', () => {
              return HttpResponse.json(makeResourcePage(mockDestinations));
            }),
            http.get(`*/monitor/streams/${streamId}`, () => {
              return HttpResponse.json({
                ...mockStream,
                status,
              });
            })
          );

          renderWithThemeAndHookFormContext({
            component: <StreamEdit />,
          });
          await waitForLoadingToComplete();

          const editStreamButton = screen.getByRole('button', {
            name: saveStreamButtonText,
          });

          expect(editStreamButton).toBeDisabled();

          await user.hover(editStreamButton);
          await screen.findByRole('tooltip');

          const disabledButtonTooltip = screen.getByText((content) =>
            content.includes(
              `You cannot save changes while the stream status is ${status}`
            )
          );

          expect(disabledButtonTooltip).toBeInTheDocument();
        }
      );
    });
  });

  describe('given VPN Gateway stream types', () => {
    const vpnGateways = [
      vpnGatewayFactory.build({
        id: 1,
        label: 'vpn-gw-1',
        region: 'us-east',
        logs: { audit_enabled: true, bgp_enabled: true, ipsec_enabled: true },
      }),
      vpnGatewayFactory.build({
        id: 2,
        label: 'vpn-gw-2',
        region: 'us-east',
        logs: { audit_enabled: true, bgp_enabled: true, ipsec_enabled: true },
      }),
      vpnGatewayFactory.build({
        id: 3,
        label: 'vpn-gw-3',
        region: 'us-east',
        logs: {
          audit_enabled: true,
          bgp_enabled: false,
          ipsec_enabled: false,
        },
      }),
    ];
    const vpnGatewayStreamTypes = [
      { label: 'VPN Gateway IPSec Logs', type: streamType.VPNGW_IPSec },
      { label: 'VPN Gateway BGP Logs', type: streamType.VPNGW_BGP },
    ];

    const getCheckboxByVPNGatewayName = (vpnGatewayName: string) =>
      within(
        screen.getByLabelText(`Toggle ${vpnGatewayName} VPN gateway`)
      ).getByRole('checkbox');

    const mockVPNGatewayStreamRequests = (
      vpnGatewayIds: number[],
      type: (typeof vpnGatewayStreamTypes)[number]['type']
    ) => {
      const editStreamSpy = vi.fn();
      const vpnStream = {
        ...mockStream,
        type,
        details: { vpn_gateway_ids: vpnGatewayIds },
      };

      server.use(
        http.get('*/monitor/streams/destinations', () => {
          return HttpResponse.json(makeResourcePage(mockDestinations));
        }),
        http.get(`*/monitor/streams/${streamId}`, () => {
          return HttpResponse.json(vpnStream);
        }),
        http.get('*/monitor/streams', () => {
          return HttpResponse.json(makeResourcePage([vpnStream]));
        }),
        http.get('*/networking/vpngateways', () => {
          return HttpResponse.json(makeResourcePage(vpnGateways));
        }),
        http.get('*/regions', () => {
          return HttpResponse.json(
            makeResourcePage([
              regionFactory.build({ id: 'us-east', label: 'Newark, NJ' }),
            ])
          );
        }),
        http.put(`*/monitor/streams/${streamId}`, async ({ request }) => {
          editStreamSpy(await request.json());
          return HttpResponse.json(vpnStream);
        })
      );

      return editStreamSpy;
    };

    const renderStreamEdit = (vpnGatewayEnabled = true) =>
      renderWithThemeAndHookFormContext({
        component: <StreamEdit />,
        options: {
          flags: {
            aclpLogs: {
              vpnGatewayEnabled,
              vpnGatewayLoggingSwitchEnabled: true,
            },
          },
        },
      });

    describe.each(vpnGatewayStreamTypes)(
      'and "$label" stream',
      ({ label, type }) => {
        it('should render edited stream with selected VPN gateways', async () => {
          mockVPNGatewayStreamRequests([2], type);
          renderStreamEdit();

          await waitForLoadingToComplete();
          await screen.findByTestId('vpn-gateways-table');

          expect(screen.getByLabelText('Stream Type')).toHaveValue(label);
          expect(screen.getByLabelText('Stream Type')).toBeDisabled();
          expect(getCheckboxByVPNGatewayName('vpn-gw-1')).not.toBeChecked();
          expect(getCheckboxByVPNGatewayName('vpn-gw-2')).toBeChecked();
          expect(getCheckboxByVPNGatewayName('vpn-gw-3')).not.toBeChecked();
          expect(getCheckboxByVPNGatewayName('vpn-gw-3')).toBeDisabled();
        });

        it('should not ask for confirmation when disabling logging on VPN gateway used only by edited stream', async () => {
          const updateVPNGatewaySpy = vi.fn();
          mockVPNGatewayStreamRequests([2], type);
          server.use(
            http.put('*/networking/vpngateways/:id', ({ params }) => {
              updateVPNGatewaySpy(Number(params.id));
              return HttpResponse.json(vpnGateways[1]);
            })
          );
          renderStreamEdit();

          await waitForLoadingToComplete();
          await screen.findByTestId('vpn-gateways-table');

          await user.click(
            within(
              screen.getByLabelText('Toggle logging for vpn-gw-2 VPN gateway')
            ).getByRole('switch')
          );

          await waitFor(() => {
            expect(updateVPNGatewaySpy).toHaveBeenCalledWith(2);
          });
          expect(
            screen.queryByRole('button', { name: 'Disable anyway' })
          ).not.toBeInTheDocument();
        });

        it('should save stream with updated VPN gateways selection', async () => {
          const editStreamSpy = mockVPNGatewayStreamRequests([2], type);
          renderStreamEdit();

          await waitForLoadingToComplete();
          await screen.findByTestId('vpn-gateways-table');

          await user.click(getCheckboxByVPNGatewayName('vpn-gw-1'));
          await user.click(getCheckboxByVPNGatewayName('vpn-gw-2'));

          await user.click(
            screen.getByRole('button', { name: saveStreamButtonText })
          );

          await waitFor(() => {
            expect(editStreamSpy).toHaveBeenCalledWith(
              expect.objectContaining({
                details: { vpn_gateway_ids: [1] },
                destinations: [mockDestinations[0].id],
                label: mockStream.label,
              })
            );
          });
        });

        it('should remove VPN gateways with logging disabled from saved selection', async () => {
          // vpn-gw-3 (id: 3) has logging disabled for both VPN stream types
          const editStreamSpy = mockVPNGatewayStreamRequests([2, 3], type);
          renderStreamEdit();

          await waitForLoadingToComplete();
          await screen.findByTestId('vpn-gateways-table');

          await user.click(
            screen.getByRole('button', { name: saveStreamButtonText })
          );

          await waitFor(() => {
            expect(editStreamSpy).toHaveBeenCalledWith(
              expect.objectContaining({
                details: { vpn_gateway_ids: [2] },
              })
            );
          });
        });

        it('should not save stream and show error when all VPN gateways are deselected', async () => {
          const editStreamSpy = mockVPNGatewayStreamRequests([2], type);
          renderStreamEdit();

          await waitForLoadingToComplete();
          await screen.findByTestId('vpn-gateways-table');

          await user.click(getCheckboxByVPNGatewayName('vpn-gw-2'));
          await user.click(
            screen.getByRole('button', { name: saveStreamButtonText })
          );

          expect(
            await screen.findByText(
              'At least one VPN gateway must be selected.'
            )
          ).toBeVisible();
          expect(editStreamSpy).not.toHaveBeenCalled();
        });

        it('should not render VPN Gateways section when "aclpLogs.vpnGatewayEnabled" flag is disabled', async () => {
          mockVPNGatewayStreamRequests([2], type);
          renderStreamEdit(false);

          await waitForLoadingToComplete();

          expect(screen.getByLabelText('Stream Name')).toHaveValue(
            mockStream.label
          );
          expect(screen.queryByText('VPN Gateways')).not.toBeInTheDocument();
        });
      }
    );
  });
});
