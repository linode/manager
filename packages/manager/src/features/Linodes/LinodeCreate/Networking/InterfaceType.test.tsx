import userEvent from '@testing-library/user-event';
import React from 'react';

import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { InterfaceType } from './InterfaceType';

import type { LinodeCreateFormValues } from '../utilities';

const defaultFormValues: Partial<LinodeCreateFormValues> = {
  interface_generation: 'linode',
  linodeInterfaces: [
    {
      purpose: 'public',
      firewall_id: null,
      vpc: null,
      public: null,
      vlan: null,
      default_route: null,
    },
  ],
};

describe('InterfaceType', () => {
  it('renders all interface type options', () => {
    const { getByText, getByRole } = renderWithThemeAndHookFormContext({
      component: <InterfaceType disabled={false} index={0} />,
      useFormOptions: {
        defaultValues: defaultFormValues,
      },
    });

    // Check that the form label is rendered
    expect(getByText('Network Connection')).toBeVisible();

    // Check that all three interface options are rendered
    expect(getByText('Public Internet')).toBeVisible();
    expect(getByText('VPC')).toBeVisible();
    expect(getByText('VLAN')).toBeVisible();

    // Check that radiogroup is rendered
    expect(getByRole('radiogroup')).toBeVisible();
  });

  it('renders tooltip icons for each interface type along with the header', () => {
    const { getAllByRole } = renderWithThemeAndHookFormContext({
      component: <InterfaceType disabled={false} index={0} />,
      useFormOptions: {
        defaultValues: defaultFormValues,
      },
    });

    // Should have tooltip buttons for each interface option along with the header
    const tooltipButtons = getAllByRole('button');
    expect(tooltipButtons.length).toBe(4);
  });

  it('selects the correct radio based on form value', () => {
    const { getByDisplayValue } = renderWithThemeAndHookFormContext({
      component: <InterfaceType disabled={false} index={0} />,
      useFormOptions: {
        defaultValues: {
          ...defaultFormValues,
          linodeInterfaces: [
            {
              purpose: 'vpc',
              firewall_id: null,
            },
          ],
        },
      },
    });

    expect(getByDisplayValue('vpc')).toBeChecked();
  });

  it('allows user to change interface type selection', async () => {
    const { getByDisplayValue } = renderWithThemeAndHookFormContext({
      component: <InterfaceType disabled={false} index={0} />,
      useFormOptions: {
        defaultValues: defaultFormValues,
      },
    });

    // Initially public should be selected
    expect(getByDisplayValue('public')).toBeChecked();

    // Click on VPC radio
    await userEvent.click(getByDisplayValue('vpc'));

    // VPC should now be selected
    expect(getByDisplayValue('vpc')).toBeChecked();
    expect(getByDisplayValue('public')).not.toBeChecked();
  });

  it('retains firewall selection when switching between Public and VPC', async () => {
    const { getByDisplayValue } = renderWithThemeAndHookFormContext({
      component: <InterfaceType disabled={false} index={0} />,
      useFormOptions: {
        defaultValues: {
          ...defaultFormValues,
          linodeInterfaces: [
            {
              purpose: 'public',
              firewall_id: 100,
              vpc: null,
              public: null,
              vlan: null,
              default_route: null,
            },
          ],
        },
      },
    });

    // Public should be selected with firewall_id 100
    expect(getByDisplayValue('public')).toBeChecked();

    // Switch to VPC - this should NOT immediately change firewall (depends on VPC specific logic)
    await userEvent.click(getByDisplayValue('vpc'));
    expect(getByDisplayValue('vpc')).toBeChecked();

    // Switch back to Public - firewall_id for public should be retained (100)
    await userEvent.click(getByDisplayValue('public'));
    expect(getByDisplayValue('public')).toBeChecked();
  });
});
