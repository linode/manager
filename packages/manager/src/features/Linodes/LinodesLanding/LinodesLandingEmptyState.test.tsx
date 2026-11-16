import { fireEvent } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { LinodesLandingEmptyState } from './LinodesLandingEmptyState';

const queryMocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  sendEvent: vi.fn(),
  userPermissions: vi.fn(() => ({
    data: {
      create_linode: false,
    },
  })),
  useNavigate: vi.fn(),
}));

vi.mock('src/features/IAM/hooks/usePermissions', () => ({
  usePermissions: queryMocks.userPermissions,
}));

vi.mock('@akamai/compute-ui-core/analytics', () => ({
  sendEvent: queryMocks.sendEvent,
}));

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
    useNavigate: () => queryMocks.navigate,
  };
});

describe('LinodesLandingEmptyState', () => {
  it('should disable the Create Linode action without create_linode permission', () => {
    const { getByText } = renderWithTheme(<LinodesLandingEmptyState />);
    const createButton = getByText('Create Linode').closest('cds-button');
    const docsButton = getByText('View API docs').closest('cds-button');

    expect(createButton).not.toBeNull();
    expect(createButton).toHaveAttribute('aria-disabled');
    expect(createButton).not.toHaveAttribute('href');
    expect(createButton).toHaveAttribute('title');
    expect(docsButton).not.toBeNull();
  });

  it('should enable the Create Linode action with create_linode permission', () => {
    queryMocks.userPermissions.mockReturnValue({
      data: {
        create_linode: true,
      },
    });
    const { getByText } = renderWithTheme(<LinodesLandingEmptyState />);
    const createButton = getByText('Create Linode').closest('cds-button');
    const docsButton = getByText('View API docs').closest('cds-button');

    expect(createButton).not.toBeNull();
    expect(createButton).toHaveAttribute('href', '/linodes/create');
    expect(createButton).not.toHaveAttribute('aria-disabled');
    expect(createButton).not.toHaveAttribute('title');
    expect(docsButton).not.toBeNull();
  });

  it('should open API docs when "View API docs" is clicked', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { getByText } = renderWithTheme(<LinodesLandingEmptyState />);
    const docsButton = getByText('View API docs').closest('cds-button');

    expect(docsButton).not.toBeNull();
    fireEvent.click(docsButton!);

    expect(openSpy).toHaveBeenCalledWith(
      'https://techdocs.akamai.com/linode-api/reference/api',
      '_blank',
      'noopener,noreferrer'
    );

    openSpy.mockRestore();
  });

  it('should navigate and track clicks on internal resource cards', () => {
    queryMocks.navigate.mockClear();
    queryMocks.sendEvent.mockClear();
    const { getByText } = renderWithTheme(<LinodesLandingEmptyState />);
    const card = getByText('Create a VPC').closest('cds-card-interactive-area');

    expect(card).not.toBeNull();
    expect(card?.querySelector('svg')).not.toBeInTheDocument();
    fireEvent.click(card!);

    expect(queryMocks.navigate).toHaveBeenCalledWith({ to: '/vpcs/create' });
    expect(queryMocks.sendEvent).toHaveBeenCalledWith({
      action: 'Click:link',
      category: 'Linodes landing page empty',
      label: 'Create a VPC',
    });
  });

  it('should open and track external resource cards', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    queryMocks.sendEvent.mockClear();
    const { getByText } = renderWithTheme(<LinodesLandingEmptyState />);
    const card = getByText('Configure a Firewall').closest(
      'cds-card-interactive-area'
    );

    expect(card).not.toBeNull();
    expect(card?.querySelector('svg')).toBeInTheDocument();
    fireEvent.click(card!);

    expect(openSpy).toHaveBeenCalledWith(
      'https://techdocs.akamai.com/cloud-computing/docs/create-a-cloud-firewall',
      '_blank',
      'noopener,noreferrer'
    );
    expect(queryMocks.sendEvent).toHaveBeenCalledWith({
      action: 'Click:link',
      category: 'Linodes landing page empty',
      label: 'Configure a Firewall',
    });

    openSpy.mockRestore();
  });
});
