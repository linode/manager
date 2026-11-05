import { regionFactory } from '@linode/utilities';
import React from 'react';

import { makeResourcePage } from 'src/mocks/serverHandlers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { Addons } from './Addons';

describe('Linode Create Addons', () => {
  it('should render an "Add-ons" heading', () => {
    const { getByText } = renderWithThemeAndHookFormContext({
      component: <Addons />,
    });

    const heading = getByText('Add-ons');

    expect(heading).toBeVisible();
    expect(heading.tagName).toBe('H2');
  });

  it('renders a warning if a distributed region is selected', async () => {
    const region = regionFactory.build({ site_type: 'distributed' });

    server.use(
      http.get('*/v4*/regions', () => {
        return HttpResponse.json(makeResourcePage([region]));
      })
    );

    const { findByText } = renderWithThemeAndHookFormContext({
      component: <Addons />,
      useFormOptions: { defaultValues: { region: region.id } },
    });

    await findByText('Private IP is not available for distributed regions.');
  });

  it('should hide the Add-ons paper if interface generation is "linode"', () => {
    const { queryByText } = renderWithThemeAndHookFormContext({
      component: <Addons />,
      useFormOptions: {
        values: {
          interface_generation: 'linode',
        },
      },
    });

    const privateIPLabel = queryByText('Private IP');

    expect(privateIPLabel).not.toBeInTheDocument();
    expect(queryByText('Add-ons')).not.toBeInTheDocument();
  });

  it('should show the Private IP addon if interface generation is not "linode"', () => {
    const { queryByText } = renderWithThemeAndHookFormContext({
      component: <Addons />,
      useFormOptions: {
        values: {
          interface_generation: 'legacy_config',
        },
      },
    });

    const privateIPLabel = queryByText('Private IP');

    expect(privateIPLabel).toBeVisible();
  });
});
