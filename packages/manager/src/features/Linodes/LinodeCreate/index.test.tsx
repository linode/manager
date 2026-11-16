import React from 'react';

import { accountSettingsFactory } from 'src/factories';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { LinodeCreate } from '.';

const queryMocks = vi.hoisted(() => ({
  useNavigate: vi.fn(),
  useParams: vi.fn(),
  useSearch: vi.fn(),
}));

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
    useNavigate: queryMocks.useNavigate,
    useSearch: queryMocks.useSearch,
    useParams: queryMocks.useParams,
  };
});

describe('Linode Create', () => {
  beforeEach(() => {
    queryMocks.useNavigate.mockReturnValue(vi.fn());
    queryMocks.useSearch.mockReturnValue({});
    queryMocks.useParams.mockReturnValue({});
  });

  it('renders backups in its own paper between Linode Plan and Details', async () => {
    server.use(
      http.get('*/v4*/account/settings', () =>
        HttpResponse.json(accountSettingsFactory.build())
      ),
      http.get('*/v4*/networking/firewalls/settings', () =>
        HttpResponse.json({ default_firewall_ids: { linode: null } })
      )
    );

    const { findByTestId } = renderWithTheme(<LinodeCreate />, {
      initialRoute: '/linodes/create/os',
      initialEntries: ['/linodes/create/os'],
    });

    const backups = await findByTestId('backups');
    const paper = backups.closest('[data-qa-backups]');

    expect(paper).toBeInTheDocument();
    expect(paper?.previousElementSibling).toHaveTextContent('Linode Plan');
    expect(paper?.nextElementSibling).toHaveTextContent('Details');
  });

  it('Should not render VLANs when cloning', () => {
    const { queryByText } = renderWithTheme(<LinodeCreate />, {
      initialRoute: '/linodes/create/clone',
      initialEntries: ['/linodes/create/clone'],
    });

    expect(queryByText('VLAN')).toBeNull();
  });

  it('Should not render access panel items when cloning', () => {
    const { queryByText } = renderWithTheme(<LinodeCreate />, {
      initialRoute: '/linodes/create/clone',
      initialEntries: ['/linodes/create/clone'],
    });

    expect(queryByText('Root Password')).toBeNull();
    expect(queryByText('SSH Keys')).toBeNull();
  });

  it('Should not render the region select when creating from a backup', () => {
    const { queryByText } = renderWithTheme(<LinodeCreate />, {
      initialRoute: '/linodes/create/backups',
      initialEntries: ['/linodes/create/backups'],
    });

    expect(queryByText('Region')).toBeNull();
  });
});
