import { destinationType, streamType } from '@linode/api-v4';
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
import {
  fillOutAkamaiObjectStorageDestinationFields,
  mockScrollIntoView,
} from 'src/features/Delivery/Shared/testHelpers';
import { StreamCreate } from 'src/features/Delivery/Streams/StreamForm/StreamCreate';
import { makeResourcePage } from 'src/mocks/serverHandlers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

const user = userEvent.setup({ delay: null });

const mockDestinations = [
  akamaiObjectStorageDestinationFactory.build({
    id: 1,
    label: 'Destination 1',
  }),
];

describe('StreamCreate', () => {
  beforeEach(() => {
    mockScrollIntoView();
    server.use(
      http.get('*/monitor/streams/quotas', () => {
        return HttpResponse.json(makeResourcePage([]));
      }),
      http.options('*/monitor/streams/quotas', () => {
        return HttpResponse.json({});
      })
    );
  });

  const renderStreamCreate = (flags = {}) => {
    renderWithThemeAndHookFormContext({
      component: <StreamCreate />,
      options: { flags },
      useFormOptions: {
        defaultValues: {
          stream: {
            type: streamType.AuditLogs,
            details: {},
          },
          destination: {
            type: destinationType.AkamaiObjectStorage,
            details: {
              path: '',
            },
          },
        },
      },
    });
  };

  const testConnectionButtonText = 'Test Connection';
  const createStreamButtonText = 'Create Stream';
  const eventCategoryError = 'At least one event category must be selected.';

  const fillOutStreamNameAndExistingDestination = async () => {
    await user.type(screen.getByLabelText('Stream Name'), 'Test');
    await user.click(await screen.findByLabelText('Destination Name'));
    await user.click(screen.getByText('Destination 1'));
  };

  it('should preselect default event categories, reject an empty selection, and submit the selected categories', async () => {
    const createStreamSpy = vi.fn();
    server.use(
      http.get('*/monitor/streams/destinations', () => {
        return HttpResponse.json(makeResourcePage(mockDestinations));
      }),
      http.post('*/monitor/streams', async ({ request }) => {
        createStreamSpy(await request.json());
        return HttpResponse.json(streamFactory.build());
      })
    );

    renderStreamCreate({ aclpLogs: { auditLogEventCategoriesEnabled: true } });
    await fillOutStreamNameAndExistingDestination();

    const managementEvents = screen.getByRole('checkbox', {
      name: 'Management Events',
    });
    const dataEvents = screen.getByRole('checkbox', { name: 'Data Events' });
    const loginEvents = screen.getByRole('checkbox', {
      name: 'Login Events',
    });
    expect(managementEvents).toBeChecked();
    expect(dataEvents).not.toBeChecked();
    expect(loginEvents).toBeChecked();

    const createStreamButton = screen.getByRole('button', {
      name: createStreamButtonText,
    });
    await user.click(managementEvents);
    await user.click(loginEvents);

    expect(await screen.findByText(eventCategoryError)).toBeVisible();
    expect(loginEvents).toHaveFocus();

    await user.click(createStreamButton);
    expect(createStreamSpy).not.toHaveBeenCalled();

    await user.click(managementEvents);
    await waitFor(() => {
      expect(screen.queryByText(eventCategoryError)).not.toBeInTheDocument();
    });
    expect(managementEvents).toHaveFocus();
    await user.click(dataEvents);
    await user.click(createStreamButton);

    await waitFor(() => {
      expect(createStreamSpy).toHaveBeenCalledWith({
        destinations: [mockDestinations[0].id],
        details: { sub_types: ['management_events', 'data_events'] },
        label: 'Test',
        type: streamType.AuditLogs,
      });
    });
  });

  it('should preserve the event category error when an existing destination is cleared', async () => {
    server.use(
      http.get('*/monitor/streams/destinations', () => {
        return HttpResponse.json(makeResourcePage(mockDestinations));
      })
    );
    renderStreamCreate({ aclpLogs: { auditLogEventCategoriesEnabled: true } });

    await user.click(
      screen.getByRole('checkbox', { name: 'Management Events' })
    );
    await user.click(screen.getByRole('checkbox', { name: 'Login Events' }));
    expect(await screen.findByText(eventCategoryError)).toBeVisible();

    await fillOutStreamNameAndExistingDestination();
    expect(screen.getByText(eventCategoryError)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    const destinationName = screen.getByRole('combobox', {
      name: 'Destination Name',
    });
    expect(destinationName).toHaveValue('');
    await user.click(destinationName);
    await user.tab();

    expect(
      await screen.findByText('Destination name is required.')
    ).toBeVisible();
    expect(screen.getByText(eventCategoryError)).toBeVisible();
  });

  describe('given Test Connection and Create Stream buttons', () => {
    const fillOutFormWithNewDestination = async () => {
      const streamNameInput = screen.getByLabelText('Stream Name');
      await user.type(streamNameInput, 'Test');
      const destinationNameInput =
        await screen.findByLabelText('Destination Name');
      await user.type(destinationNameInput, 'Test destination name');
      const createNewTestDestination = await screen.findByText(
        'Test destination name',
        { exact: false }
      );
      await user.click(createNewTestDestination);

      await fillOutAkamaiObjectStorageDestinationFields(user);
    };

    describe('when form properly filled out and Test Connection button clicked and connection verified positively', () => {
      describe('and creating new destination', () => {
        const createStreamSpy = vi.fn();
        const createDestinationSpy = vi.fn();
        const verifyDestinationSpy = vi.fn();

        it.each(['test.com', ' test.com  '])(
          'should verify and create a destination with endpoint %j when creating a stream',
          async (endpoint) => {
            server.use(
              http.get('*/monitor/streams/destinations', () => {
                return HttpResponse.json(makeResourcePage(mockDestinations));
              }),
              http.post(
                '*/monitor/streams/destinations/verify',
                async ({ request }) => {
                  verifyDestinationSpy(await request.json());
                  return HttpResponse.json({});
                }
              ),
              http.post(
                '*/monitor/streams/destinations',
                async ({ request }) => {
                  createDestinationSpy(await request.json());
                  return HttpResponse.json(mockDestinations[0]);
                }
              ),
              http.post('*/monitor/streams', () => {
                createStreamSpy();
                return HttpResponse.json({});
              })
            );

            renderStreamCreate();
            await fillOutFormWithNewDestination();
            const endpointInput = screen.getByLabelText('Endpoint');
            await user.clear(endpointInput);
            await user.type(endpointInput, endpoint);

            const testConnectionButton = screen.getByRole('button', {
              name: testConnectionButtonText,
            });
            const createStreamButton = screen.getByRole('button', {
              name: createStreamButtonText,
            });
            expect(createStreamButton).toBeDisabled();

            // Test connection
            await user.click(testConnectionButton);

            // Wait for async verification to complete
            await waitFor(() => {
              expect(verifyDestinationSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                  details: expect.objectContaining({ host: 'test.com' }),
                })
              );
            });
            expect(endpointInput).toHaveValue(endpoint);

            await waitFor(() => {
              expect(createStreamButton).toBeEnabled();
            });

            // Create stream
            await user.click(createStreamButton);

            // Wait for destination creation to complete
            await waitFor(() => {
              expect(createDestinationSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                  details: expect.objectContaining({ host: 'test.com' }),
                })
              );
            });

            await waitFor(() => {
              expect(createStreamSpy).toHaveBeenCalled();
            });
          }
        );
      });

      describe('and selected existing destination', () => {
        const createStreamSpy = vi.fn();
        const createDestinationSpy = vi.fn();

        it("should enable Create Stream button and perform proper calls when it's clicked", async () => {
          server.use(
            http.get('*/monitor/streams/destinations', () => {
              return HttpResponse.json(makeResourcePage(mockDestinations));
            }),
            http.post('*/monitor/streams/destinations', () => {
              createDestinationSpy();
              return HttpResponse.json(mockDestinations[0]);
            }),
            http.post('*/monitor/streams', async ({ request }) => {
              createStreamSpy(await request.json());
              return HttpResponse.json({});
            })
          );

          renderStreamCreate({
            aclpLogs: { auditLogEventCategoriesEnabled: false },
          });
          await fillOutStreamNameAndExistingDestination();

          expect(
            screen.queryByRole('checkbox', {
              name: /^(Management Events|Data Events|Login Events)$/,
            })
          ).not.toBeInTheDocument();

          const testConnectionButton = screen.getByRole('button', {
            name: testConnectionButtonText,
          });
          const createStreamButton = screen.getByRole('button', {
            name: createStreamButtonText,
          });

          // Create stream button should not be disabled with existing destination selected
          expect(createStreamButton).toBeEnabled();

          // Test connection should be disabled when using existing destination
          expect(testConnectionButton).toBeDisabled();

          // Create stream
          await user.click(createStreamButton);

          // New destination should not be created with existing destination selected
          expect(createDestinationSpy).not.toHaveBeenCalled();
          await waitFor(() => {
            expect(createStreamSpy).toHaveBeenCalledWith(
              expect.objectContaining({ details: null })
            );
          });
        });
      });
    });

    describe('when form properly filled out and Test Connection button clicked and connection verified negatively', () => {
      const verifyDestinationSpy = vi.fn();

      it('should not enable Create Stream button', async () => {
        server.use(
          http.get('*/monitor/streams/destinations', () => {
            return HttpResponse.json(makeResourcePage(mockDestinations));
          }),
          http.post('*/monitor/streams/destinations/verify', () => {
            verifyDestinationSpy();
            return HttpResponse.error();
          })
        );

        renderStreamCreate();

        const testConnectionButton = screen.getByRole('button', {
          name: testConnectionButtonText,
        });
        const createStreamButton = screen.getByRole('button', {
          name: createStreamButtonText,
        });

        await fillOutFormWithNewDestination();

        expect(createStreamButton).toBeDisabled();

        await user.click(testConnectionButton);

        expect(verifyDestinationSpy).toHaveBeenCalled();
        expect(createStreamButton).toBeDisabled();
      });
    });

    it('should keep Create Stream button disabled when stream creation quota limit is reached', async () => {
      server.use(
        http.get('*/monitor/streams/destinations', () => {
          return HttpResponse.json(makeResourcePage(mockDestinations));
        }),
        http.get('*/monitor/streams', () => {
          return HttpResponse.json(
            makeResourcePage([
              streamFactory.build({ type: streamType.AuditLogs }),
            ])
          );
        }),
        http.get('*/monitor/streams/quotas', () => {
          return HttpResponse.json(
            makeResourcePage([
              {
                description: 'Current number of streams per account',
                quota_id: 'aclp_logs',
                quota_name: 'Number of Streams per type',
                quota_limit: 1,
                quota_type: 'logs-streams-audit_logs',
              },
            ])
          );
        })
      );

      renderStreamCreate();

      const streamNameInput = screen.getByLabelText('Stream Name');
      await user.type(streamNameInput, 'Test');
      const destinationNameInput =
        await screen.findByLabelText('Destination Name');
      await user.click(destinationNameInput);
      const existingDestination = screen.getByText('Destination 1');
      await user.click(existingDestination);

      const createStreamButton = screen.getByRole('button', {
        name: 'Create Stream',
      });

      expect(createStreamButton).toBeDisabled();
    });
  });

  describe('given VPN Gateway stream types', () => {
    const vpnGateways = [
      vpnGatewayFactory.build({
        id: 1,
        label: 'vpn-gw-disabled',
        region: 'us-east',
        logs: { audit_enabled: true, bgp_enabled: false, ipsec_enabled: false },
      }),
      vpnGatewayFactory.build({
        id: 2,
        label: 'vpn-gw-enabled',
        region: 'us-east',
        logs: { audit_enabled: false, bgp_enabled: true, ipsec_enabled: true },
      }),
    ];
    const vpnGatewayFlags = { aclpLogs: { vpnGatewayEnabled: true } };
    const vpnGatewayStreamTypes = [
      { label: 'VPN Gateway IPSec Logs', type: streamType.VPNGW_IPSec },
      { label: 'VPN Gateway BGP Logs', type: streamType.VPNGW_BGP },
    ];

    const mockVPNGatewayRequests = () => {
      const createStreamSpy = vi.fn();

      server.use(
        http.get('*/monitor/streams/destinations', () => {
          return HttpResponse.json(makeResourcePage(mockDestinations));
        }),
        http.get('*/monitor/streams', () => {
          return HttpResponse.json(makeResourcePage([]));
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
        http.post('*/monitor/streams', async ({ request }) => {
          createStreamSpy(await request.json());
          return HttpResponse.json(streamFactory.build());
        })
      );

      return createStreamSpy;
    };

    const selectStreamType = async (label: string) => {
      await user.click(screen.getByLabelText('Stream Type'));
      await user.click(await screen.findByRole('option', { name: label }));
    };

    describe('when "aclpLogs.vpnGatewayEnabled" flag is disabled', () => {
      it('should not render VPN Gateways section nor fetch VPN gateways', async () => {
        const getVPNGatewaysSpy = vi.fn();
        mockVPNGatewayRequests();
        server.use(
          http.get('*/networking/vpngateways', () => {
            getVPNGatewaysSpy();
            return HttpResponse.json(makeResourcePage([]));
          })
        );
        renderStreamCreate({
          aclpLogs: { vpnGatewayEnabled: false },
        });

        expect(screen.getByLabelText('Stream Type')).toHaveValue('Audit Logs');
        expect(screen.queryByText('VPN Gateways')).not.toBeInTheDocument();
        expect(
          screen.queryByTestId('vpn-gateways-table')
        ).not.toBeInTheDocument();
        expect(getVPNGatewaysSpy).not.toHaveBeenCalled();
      });
    });

    describe.each(vpnGatewayStreamTypes)(
      'when "$label" stream type is selected',
      ({ label, type }) => {
        it('should render VPN Gateways section', async () => {
          mockVPNGatewayRequests();
          renderStreamCreate(vpnGatewayFlags);

          expect(screen.queryByText('VPN Gateways')).not.toBeInTheDocument();

          await selectStreamType(label);

          expect(await screen.findByText('VPN Gateways')).toBeVisible();
          expect(await screen.findByTestId('vpn-gateways-table')).toBeVisible();
        });

        it('should hide VPN Gateways section when stream type is changed back to Audit Logs', async () => {
          mockVPNGatewayRequests();
          renderStreamCreate(vpnGatewayFlags);

          await selectStreamType(label);
          expect(await screen.findByText('VPN Gateways')).toBeVisible();

          await selectStreamType('Audit Logs');
          expect(screen.queryByText('VPN Gateways')).not.toBeInTheDocument();
        });

        it('should create stream with selected VPN gateways', async () => {
          const createStreamSpy = mockVPNGatewayRequests();
          renderStreamCreate(vpnGatewayFlags);

          await selectStreamType(label);
          const table = await screen.findByTestId('vpn-gateways-table');
          await user.click(
            within(
              within(table).getByLabelText('Toggle vpn-gw-enabled VPN gateway')
            ).getByRole('checkbox')
          );
          await fillOutStreamNameAndExistingDestination();

          await user.click(
            screen.getByRole('button', { name: createStreamButtonText })
          );

          await waitFor(() => {
            expect(createStreamSpy).toHaveBeenCalledWith({
              destinations: [1],
              details: { vpn_gateway_ids: [2] },
              label: 'Test',
              type,
            });
          });
        });

        it('should not create stream and show error when no VPN gateway is selected', async () => {
          const createStreamSpy = mockVPNGatewayRequests();
          renderStreamCreate(vpnGatewayFlags);

          await selectStreamType(label);
          await screen.findByTestId('vpn-gateways-table');
          await fillOutStreamNameAndExistingDestination();

          await user.click(
            screen.getByRole('button', { name: createStreamButtonText })
          );

          expect(
            await screen.findByText(
              'At least one VPN gateway must be selected.'
            )
          ).toBeVisible();
          expect(createStreamSpy).not.toHaveBeenCalled();
        });
      }
    );
  });
});
