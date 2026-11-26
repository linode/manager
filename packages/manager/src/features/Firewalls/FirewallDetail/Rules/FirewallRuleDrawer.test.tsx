import {
  IP_ERROR_MESSAGE,
  stringToExtendedIP,
} from '@akamai/compute-ui-core/api';
import { capitalize } from '@akamai/compute-ui-core/formatting';
import { within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { firewallRuleSetFactory } from 'src/factories';
import { allIPs } from 'src/features/Firewalls/shared';
import { renderWithTheme } from 'src/utilities/testHelpers';

import * as shared from '../../shared';
import { FirewallRuleDrawer } from './FirewallRuleDrawer';
import {
  classifyIPs,
  deriveTypeFromValuesAndIPs,
  formValueToIPs,
  getInitialFormValues,
  getInitialIPsOrPLs,
  itemsToPortString,
  portStringToItems,
  validateForm,
} from './FirewallRuleDrawer.utils';
import { PORT_PRESETS, RULESET_MARKED_FOR_DELETION_TEXT } from './shared';

import type { FirewallRuleDrawerProps } from './FirewallRuleDrawer.types';
import type { ExtendedFirewallRule } from './firewallRuleEditor';
import type { Category, FirewallRuleError } from './shared';
import type {
  FirewallPolicyType,
  FirewallRuleProtocol,
  FirewallRuleSet,
} from '@linode/api-v4/lib/firewalls/types';

const queryMocks = vi.hoisted(() => ({
  useFirewallRuleSetQuery: vi.fn().mockReturnValue({}),
  useAccount: vi.fn().mockReturnValue({ data: { capabilities: [] } }),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useAccount: queryMocks.useAccount,
    useFirewallRuleSetQuery: queryMocks.useFirewallRuleSetQuery,
    useProfile: vi.fn().mockReturnValue({ data: { timezone: 'utc' } }),
  };
});

vi.mock('@akamai/compute-ui-core/datetime', async () => {
  const actual = await vi.importActual('@akamai/compute-ui-core/datetime');
  return {
    ...actual,
    getUserTimezone: vi.fn().mockReturnValue('utc'),
  };
});

const mockHandleOpenPrefixListDrawer = vi.fn();
const mockOnClose = vi.fn();
const mockOnSubmit = vi.fn();

const baseItems = [PORT_PRESETS['22'], PORT_PRESETS['443']];

const props: FirewallRuleDrawerProps = {
  category: 'inbound',
  isOpen: true,
  mode: 'create',
  inboundAndOutboundRules: [],
  handleOpenPrefixListDrawer: mockHandleOpenPrefixListDrawer,
  onClose: mockOnClose,
  onSubmit: mockOnSubmit,
};

const spy = vi.spyOn(shared, 'useIsFirewallRulesetsPrefixlistsEnabled');

describe('AddRuleDrawer', () => {
  beforeEach(() => {
    queryMocks.useAccount.mockReturnValue({ data: { capabilities: [] } });
  });

  it('renders the title', () => {
    spy.mockReturnValue({
      isFirewallRulesetsPrefixlistsFeatureEnabled: false,
      isFirewallRulesetsPrefixListsBetaEnabled: false,
      isFirewallRulesetsPrefixListsLAEnabled: false,
      isFirewallRulesetsPrefixListsGAEnabled: false,
    });

    const { getByText } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />
    );
    getByText('Add an Inbound Rule');
  });

  it('disables the port input when the ICMP protocol is selected', async () => {
    const { getByText, getByPlaceholderText } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />
    );
    expect(getByPlaceholderText('Select a port...')).not.toBeDisabled();
    const user = userEvent.setup();
    await user.click(getByPlaceholderText('Select a protocol...'));
    await user.click(getByText('ICMP'));
    expect(getByPlaceholderText('Select a port...')).toBeDisabled();
  });

  it('disables the port input when the IPENCAP protocol is selected', async () => {
    const { getByText, getByPlaceholderText } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />
    );
    expect(getByPlaceholderText('Select a port...')).not.toBeDisabled();
    const user = userEvent.setup();
    await user.click(getByPlaceholderText('Select a protocol...'));
    await user.click(getByText('IPENCAP'));
    expect(getByPlaceholderText('Select a port...')).toBeDisabled();
  });

  it('disables the port input when the ALL protocol is selected', async () => {
    queryMocks.useAccount.mockReturnValue({
      data: {
        capabilities: ['Cloud Firewall Numeric And All Protocols'],
      },
    });
    const { getByText, getByPlaceholderText } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />,
      { flags: { nitro: { enabled: true } } }
    );
    expect(getByPlaceholderText('Select a port...')).not.toBeDisabled();
    const user = userEvent.setup();
    await user.click(getByPlaceholderText('Select a protocol...'));
    await user.click(getByText('All'));
    expect(getByPlaceholderText('Select a port...')).toBeDisabled();
  });

  it('shows the custom protocol number text field when Other Protocol is selected', async () => {
    queryMocks.useAccount.mockReturnValue({
      data: {
        capabilities: ['Cloud Firewall Numeric And All Protocols'],
      },
    });
    const { getByText, getByPlaceholderText, queryByPlaceholderText } =
      renderWithTheme(
        <FirewallRuleDrawer {...props} category="inbound" mode="create" />,
        { flags: { nitro: { enabled: true } } }
      );
    expect(
      queryByPlaceholderText('Enter a number (0\u2013255)...')
    ).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(getByPlaceholderText('Select a protocol...'));
    await user.click(getByText('Other Protocol'));
    getByPlaceholderText('eg. 47 (GRE), 50 (ESP), 51 (AH), 89(OSPF)');
  });
});

describe('AddRuleSetDrawer', () => {
  beforeEach(() => {
    spy.mockReturnValue({
      isFirewallRulesetsPrefixlistsFeatureEnabled: true,
      isFirewallRulesetsPrefixListsBetaEnabled: false,
      isFirewallRulesetsPrefixListsLAEnabled: false,
      isFirewallRulesetsPrefixListsGAEnabled: false,
    });
  });

  it('renders the drawer title', () => {
    const { getByText } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />
    );

    expect(getByText('Add an Inbound Rule or Rule Set')).toBeVisible();
  });

  it('renders the selection cards', () => {
    const { getByText } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />
    );

    expect(getByText(/Create a Rule/i)).toBeVisible();
    expect(getByText(/Reference Rule Set/i)).toBeVisible();
  });

  it('renders the Rule Set form and its elements when selection card is clicked', async () => {
    const { getByText, getByPlaceholderText, getByRole } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />
    );

    const ruleSetCard = getByText(/Reference Rule Set/i);
    await userEvent.click(ruleSetCard);

    // Description
    expect(
      getByText(
        'Rule Sets are reusable collections of Cloud Firewall rules that use the same fields as individual rules. They let you manage and update multiple rules as a group. You can then apply them across different firewalls by reference.'
      )
    ).toBeVisible();

    // Autocomplete field
    expect(getByText('Rule Set')).toBeVisible();
    expect(
      getByPlaceholderText('Type to search or select a Rule Set')
    ).toBeVisible();

    // Action buttons
    expect(getByRole('button', { name: 'Add Rule' })).toBeVisible();
    expect(getByRole('button', { name: 'Cancel' })).toBeVisible();

    // Footer text
    expect(
      getByText(
        'Rule changes don’t take effect immediately. You can add or delete rules before saving all your changes to this Firewall.'
      )
    ).toBeVisible();
  });

  it('shows validation message when Rule Set form is submitted without selecting a value', async () => {
    const { getByText, getByRole } = renderWithTheme(
      <FirewallRuleDrawer {...props} category="inbound" mode="create" />
    );

    // Click the Rule Set Selection card to open the Rule Set form
    const ruleSetCard = getByText(/Reference Rule Set/i);
    await userEvent.click(ruleSetCard);

    // Click the "Add Rule" button without selecting the Autocomplete field
    const addRuleButton = getByRole('button', { name: 'Add Rule' });
    await userEvent.click(addRuleButton);

    // Expect the validation message to appear
    getByText('Rule Set is required.');
  });
});

describe('ViewRuleSetDetailsDrawer', () => {
  beforeEach(() => {
    spy.mockReturnValue({
      isFirewallRulesetsPrefixlistsFeatureEnabled: true,
      isFirewallRulesetsPrefixListsBetaEnabled: false,
      isFirewallRulesetsPrefixListsLAEnabled: false,
      isFirewallRulesetsPrefixListsGAEnabled: false,
    });
  });

  const activeRuleSet = firewallRuleSetFactory.build({ id: 123 });
  const deletedRuleSet = firewallRuleSetFactory.build({
    id: 456,
    deleted: '2025-07-24T04:23:17',
  });

  it.each([
    ['inbound', activeRuleSet],
    ['outbound', activeRuleSet],
    ['inbound', deletedRuleSet],
    ['outbound', deletedRuleSet],
  ] as [Category, FirewallRuleSet][])(
    'renders %s ruleset drawer (%s)',
    async (category, mockData) => {
      queryMocks.useFirewallRuleSetQuery.mockReturnValue({
        data: mockData,
        isFetching: false,
        error: null,
      });

      const { getByText, getByRole, getByTestId, findByText, queryByText } =
        renderWithTheme(
          <FirewallRuleDrawer
            {...props}
            category={category}
            mode="view"
            ruleToModifyOrView={{
              ruleset: mockData.id,
              originalIndex: 0,
              status: 'NEW',
            }}
          />
        );

      // Drawer title
      expect(
        getByText(`${capitalize(category)} Rule Set details`)
      ).toBeVisible();

      // Labels
      const labels = [
        'Label',
        'ID',
        'Description',
        'Service Defined',
        'Version',
        'Created',
        'Updated',
      ];
      labels.forEach((label) => expect(getByText(`${label}:`)).toBeVisible());

      // Check ID value
      expect(getByText(`${mockData.id}`)).toBeVisible();

      if (mockData.deleted) {
        // Marked for deletion status section
        expect(getByText('Marked for deletion:')).toBeVisible();
        expect(getByText('2025-07-24 04:23')).toBeVisible();
        // Tooltip icon should exist
        const tooltipIcon = getByTestId('tooltip-info-icon');
        expect(tooltipIcon).toBeInTheDocument();

        // Tooltip text should exist
        await userEvent.hover(tooltipIcon);
        expect(
          await findByText(RULESET_MARKED_FOR_DELETION_TEXT)
        ).toBeVisible();
      } else {
        // Marked for deletion status section should not exist
        expect(queryByText('Marked for deletion:')).not.toBeInTheDocument();
      }

      // Rules section
      expect(getByText(`${capitalize(category)} Rules`)).toBeVisible();

      // Cancel button
      expect(getByRole('button', { name: 'Close' })).toBeVisible();
    }
  );
});

describe('EditRuleDrawer', () => {
  it('should not show the Firewall RS & PL feature chip in the title in Edit mode', () => {
    spy.mockReturnValue({
      isFirewallRulesetsPrefixlistsFeatureEnabled: true,
      isFirewallRulesetsPrefixListsBetaEnabled: true,
      isFirewallRulesetsPrefixListsLAEnabled: false,
      isFirewallRulesetsPrefixListsGAEnabled: false,
    });

    const { getByTestId } = renderWithTheme(
      <FirewallRuleDrawer {...props} mode="edit" />
    );

    const titleContainer = getByTestId('drawer-title-container');

    // The beta (chip) should NOT be in the title area
    expect(within(titleContainer).queryByText('beta')).not.toBeInTheDocument();
  });
});

describe('utilities', () => {
  describe('formValueToIPs', () => {
    it('returns a complete set of IPs given a string form value', () => {
      expect(formValueToIPs('all', [''].map(stringToExtendedIP), [])).toEqual(
        allIPs
      );
      expect(
        formValueToIPs('allIPv4', [''].map(stringToExtendedIP), [])
      ).toEqual({
        ipv4: ['0.0.0.0/0'],
      });
      expect(
        formValueToIPs('allIPv6', [''].map(stringToExtendedIP), [])
      ).toEqual({
        ipv6: ['::/0'],
      });
      expect(
        formValueToIPs(
          'ip/netmask/prefixlist',
          ['1.1.1.1'].map(stringToExtendedIP),
          []
        )
      ).toEqual({
        ipv4: ['1.1.1.1'],
      });
    });
  });

  describe('validateForm', () => {
    const baseOptions = {
      validatedIPs: [],
      validatedPLs: [],
      isFirewallRulesetsPrefixlistsFeatureEnabled: false,
    };

    it('validates protocol', () => {
      expect(validateForm({}, baseOptions)).toHaveProperty(
        'protocol',
        'Protocol is required.'
      );
    });
    it('validates ports', () => {
      expect(
        validateForm({ ports: '80', protocol: 'ICMP' }, baseOptions)
      ).toHaveProperty('ports', 'Ports are not allowed for ICMP protocols.');
      expect(
        validateForm({ ports: '443', protocol: 'IPENCAP' }, baseOptions)
      ).toHaveProperty('ports', 'Ports are not allowed for IPENCAP protocols.');
      expect(
        validateForm({ ports: '80', protocol: 'ALL' }, baseOptions)
      ).toHaveProperty('ports', 'Ports are not allowed for ALL protocols.');
      expect(
        validateForm({ ports: 'invalid-port', protocol: 'TCP' }, baseOptions)
      ).toHaveProperty('ports');
    });
    it('validates custom ports', () => {
      const rest = {
        addresses: 'All IPv4',
        label: 'Firewalllabel',
      };
      // SUCCESS CASES
      expect(
        validateForm({ ports: '1234', protocol: 'TCP', ...rest }, baseOptions)
      ).toEqual({});
      expect(
        validateForm(
          { ports: '1,2,3,4,5', protocol: 'TCP', ...rest },
          baseOptions
        )
      ).toEqual({});
      expect(
        validateForm(
          { ports: '1, 2, 3, 4, 5', protocol: 'TCP', ...rest },
          baseOptions
        )
      ).toEqual({});
      expect(
        validateForm({ ports: '1-20', protocol: 'TCP', ...rest }, baseOptions)
      ).toEqual({});
      expect(
        validateForm(
          {
            ports: '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15',
            protocol: 'TCP',
            ...rest,
          },
          baseOptions
        )
      ).toEqual({});
      expect(
        validateForm(
          { ports: '1-2,3-4', protocol: 'TCP', ...rest },
          baseOptions
        )
      ).toEqual({});
      expect(
        validateForm({ ports: '1,5-12', protocol: 'TCP', ...rest }, baseOptions)
      ).toEqual({});
      // FAILURE CASES
      expect(
        validateForm(
          { ports: '1,21-12', protocol: 'TCP', ...rest },
          baseOptions
        )
      ).toHaveProperty(
        'ports',
        'Range must start with a smaller number and end with a larger number'
      );
      expect(
        validateForm(
          { ports: '1-21-45', protocol: 'TCP', ...rest },
          baseOptions
        )
      ).toHaveProperty('ports', 'Ranges must have 2 values');
      expect(
        validateForm({ ports: 'abc', protocol: 'TCP', ...rest }, baseOptions)
      ).toHaveProperty('ports', 'Must be 1-65535');
      expect(
        validateForm({ ports: '1--20', protocol: 'TCP', ...rest }, baseOptions)
      ).toHaveProperty('ports', 'Must be 1-65535');
      expect(
        validateForm({ ports: '-20', protocol: 'TCP', ...rest }, baseOptions)
      ).toHaveProperty('ports', 'Must be 1-65535');
      expect(
        validateForm(
          {
            ports: '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16',
            protocol: 'TCP',
            ...rest,
          },
          baseOptions
        )
      ).toHaveProperty(
        'ports',
        'Number of ports or port range endpoints exceeded. Max allowed is 15'
      );
    });
    it('validates label', () => {
      const expectedResults = [
        {
          result: {},
          value: 'test',
        },
        {
          result: {},
          value: 'accept-inbound-HTTP',
        },
        {
          result: {
            label: 'Label must be 3-32 characters.',
          },
          value: 'ab',
        },
        {
          result: {
            label: 'Label must be 3-32 characters.',
          },
          value: 'qwertyuiopasdfghjklzxcvbnm1234567890',
        },
        {
          result: {
            label: 'Label must begin with a letter.',
          },
          value: ' test',
        },
        {
          result: {
            label:
              'Label must include only ASCII letters, numbers, underscores, periods, and dashes.',
          },
          value: 'test ',
        },
        {
          result: {
            label:
              'Label must include only ASCII letters, numbers, underscores, periods, and dashes.',
          },
          value: 'b&a$e#c@!%^*()+=[]{}?/,<>~',
        },
      ];
      expectedResults.forEach(({ result, value }) => {
        const rest = {
          addresses: 'All IPv4',
          ports: '80',
          protocol: 'TCP',
        };
        expect(validateForm({ label: value, ...rest }, baseOptions)).toEqual(
          result
        );
      });
    });

    it('handles addresses field when isFirewallRulesetsPrefixlistsFeatureEnabled is true', () => {
      // Invalid cases
      expect(
        validateForm(
          {},
          {
            ...baseOptions,
            isFirewallRulesetsPrefixlistsFeatureEnabled: true,
          }
        )
      ).toHaveProperty('addresses', 'Sources is a required field.');

      expect(
        validateForm(
          { addresses: 'ip/netmask/prefixlist' },
          {
            ...baseOptions,
            isFirewallRulesetsPrefixlistsFeatureEnabled: true,
          }
        )
      ).toHaveProperty(
        'addresses',
        'Add an IP address in IP/mask format, or reference a Prefix List name.'
      );

      // Valid cases
      expect(
        validateForm(
          { addresses: 'ip/netmask/prefixlist' },
          {
            validatedIPs: [
              { address: '192.268.0.0' },
              { address: '192.268.0.1' },
            ],
            validatedPLs: [
              { address: 'pl:system:test', inIPv4Rule: true, inIPv6Rule: true },
            ],
            isFirewallRulesetsPrefixlistsFeatureEnabled: true,
          }
        )
      ).not.toHaveProperty('addresses');
      expect(
        validateForm(
          { addresses: 'ip/netmask/prefixlist' },
          {
            validatedIPs: [{ address: '192.268.0.0' }],
            validatedPLs: [],
            isFirewallRulesetsPrefixlistsFeatureEnabled: true,
          }
        )
      ).not.toHaveProperty('addresses');
      expect(
        validateForm(
          { addresses: 'ip/netmask/prefixlist' },
          {
            validatedIPs: [],
            validatedPLs: [
              { address: 'pl:system:test', inIPv4Rule: true, inIPv6Rule: true },
            ],
            isFirewallRulesetsPrefixlistsFeatureEnabled: true,
          }
        )
      ).not.toHaveProperty('addresses');
    });

    it('handles required fields', () => {
      expect(validateForm({}, baseOptions)).toEqual({
        addresses: 'Sources is a required field.',
        label: 'Label is required.',
        ports: 'Ports is a required field.',
        protocol: 'Protocol is required.',
      });
    });

    it('does not require ports for ALL protocol', () => {
      const rest = { addresses: 'All IPv4', label: 'test-rule' };
      expect(
        validateForm({ protocol: 'ALL', ...rest }, baseOptions)
      ).not.toHaveProperty('ports');
    });

    it('does not require ports for OTHER protocol with non-port number', () => {
      const rest = {
        addresses: 'All IPv4',
        customProtocol: '47',
        label: 'test-rule',
      };
      expect(
        validateForm({ protocol: 'OTHER', ...rest }, baseOptions)
      ).not.toHaveProperty('ports');
    });

    it('requires ports for OTHER protocol with port-supporting number (6, 17, 132)', () => {
      const rest = { addresses: 'All IPv4', label: 'test-rule' };
      for (const num of ['6', '17', '132']) {
        expect(
          validateForm(
            { customProtocol: num, protocol: 'OTHER', ...rest },
            baseOptions
          )
        ).toHaveProperty('ports', 'Ports is a required field.');
      }
    });

    it('requires customProtocol when protocol is OTHER', () => {
      expect(validateForm({ protocol: 'OTHER' }, baseOptions)).toHaveProperty(
        'customProtocol',
        'Custom protocol number is required.'
      );
    });

    it('rejects customProtocol values outside 0-255', () => {
      const errorMsg =
        'Protocol must be a number between 0 and 255 with no leading zeros.';
      expect(
        validateForm({ customProtocol: '256', protocol: 'OTHER' }, baseOptions)
      ).toHaveProperty('customProtocol', errorMsg);
      expect(
        validateForm({ customProtocol: '-1', protocol: 'OTHER' }, baseOptions)
      ).toHaveProperty('customProtocol');
      expect(
        validateForm({ customProtocol: 'abc', protocol: 'OTHER' }, baseOptions)
      ).toHaveProperty('customProtocol');
    });

    it('rejects customProtocol values with leading zeros', () => {
      const errorMsg =
        'Protocol must be a number between 0 and 255 with no leading zeros.';
      expect(
        validateForm({ customProtocol: '017', protocol: 'OTHER' }, baseOptions)
      ).toHaveProperty('customProtocol', errorMsg);
      expect(
        validateForm({ customProtocol: '00', protocol: 'OTHER' }, baseOptions)
      ).toHaveProperty('customProtocol', errorMsg);
    });

    it('accepts customProtocol values within 0-255', () => {
      const rest = { addresses: 'All IPv4', label: 'test-rule' };
      expect(
        validateForm(
          { customProtocol: '47', protocol: 'OTHER', ...rest },
          baseOptions
        )
      ).not.toHaveProperty('customProtocol');
      expect(
        validateForm(
          { customProtocol: '0', protocol: 'OTHER', ...rest },
          baseOptions
        )
      ).not.toHaveProperty('customProtocol');
    });
  });

  describe('getInitialFormValues', () => {
    const baseRule: ExtendedFirewallRule = {
      action: 'ACCEPT',
      addresses: { ipv4: ['0.0.0.0/0'], ipv6: ['::/0'] },
      originalIndex: 0,
      ports: '80',
      protocol: 'TCP',
      status: 'NEW',
    };

    it('maps a named protocol directly onto the protocol field', () => {
      const values = getInitialFormValues(baseRule);
      expect(values.protocol).toBe('TCP');
      expect(values.customProtocol).toBe('');
    });

    it('maps a custom numeric protocol to protocol=OTHER and sets customProtocol', () => {
      const values = getInitialFormValues({
        ...baseRule,
        protocol: '47' as FirewallRuleProtocol,
      });
      expect(values.protocol).toBe('OTHER');
      expect(values.customProtocol).toBe('47');
    });

    it('handles ALL protocol correctly', () => {
      const values = getInitialFormValues({ ...baseRule, protocol: 'ALL' });
      expect(values.protocol).toBe('ALL');
      expect(values.customProtocol).toBe('');
    });

    it('returns empty initial values when no rule is provided', () => {
      const values = getInitialFormValues();
      expect(values.protocol).toBe('');
      expect(values.customProtocol).toBe('');
    });
  });

  describe('getInitialIPsOrPLs', () => {
    const ruleToModify: ExtendedFirewallRule = {
      action: 'ACCEPT',
      addresses: {
        ipv4: ['1.2.3.4', 'pl:system:test'],
        ipv6: ['::0'],
      },
      originalIndex: 0,
      ports: '80',
      protocol: 'TCP',
      status: 'NEW',
    };
    it('parses the IPs when no errors', () => {
      const { ips: initalIPs } = getInitialIPsOrPLs(ruleToModify);
      expect(initalIPs).toEqual([{ address: '1.2.3.4' }, { address: '::0' }]);
    });
    it('parses the IPs with no errors', () => {
      const errors: FirewallRuleError[] = [
        {
          category: 'inbound',
          formField: 'addresses',
          idx: 1,
          ip: { idx: 0, type: 'ipv4' },
          reason: 'Invalid IP',
        },
      ];
      const { ips: initalIPs } = getInitialIPsOrPLs({
        ...ruleToModify,
        errors,
      });
      expect(initalIPs).toEqual([
        { address: '1.2.3.4', error: IP_ERROR_MESSAGE },
        { address: '::0' },
      ]);
    });
    it('offsets error indices correctly', () => {
      const { ips: initialIPs } = getInitialIPsOrPLs({
        ...ruleToModify,
        addresses: {
          ipv4: ['1.2.3.4'],
          ipv6: ['INVALID_IP'],
        },
        errors: [
          {
            category: 'inbound',
            formField: 'addresses',
            idx: 1,
            ip: { idx: 0, type: 'ipv6' },
            reason: 'Invalid IP',
          },
        ],
      });
      expect(initialIPs).toEqual([
        { address: '1.2.3.4' },
        { address: 'INVALID_IP', error: IP_ERROR_MESSAGE },
      ]);
    });
    it('parses the PLs when no errors', () => {
      const { pls: initalPLs } = getInitialIPsOrPLs(ruleToModify);
      expect(initalPLs).toEqual([
        { address: 'pl:system:test', inIPv4Rule: true, inIPv6Rule: false },
      ]);
    });
  });

  describe('classifyIPs', () => {
    it('classifies v4 and v6', () => {
      expect(classifyIPs(['1.1.1.1', '0::0'].map(stringToExtendedIP))).toEqual({
        ipv4: ['1.1.1.1'],
        ipv6: ['0::0'],
      });
    });
    it('accepts ranges', () => {
      expect(classifyIPs(['1.1.0.0/16'].map(stringToExtendedIP))).toEqual({
        ipv4: ['1.1.0.0/16'],
      });
    });
  });

  describe('deriveTypeFromValuesAndIPs', () => {
    const formValues = {
      action: 'DROP' as FirewallPolicyType,
      addresses: 'all',
      description: '',
      label: '',
      ports: '443',
      protocol: 'TCP',
      type: '',
    };

    it('correctly matches values to their representative type', () => {
      const result = deriveTypeFromValuesAndIPs(formValues, [], []);
      expect(result).toBe('https');
    });
    it('returns "custom" if there is no match', () => {
      const result = deriveTypeFromValuesAndIPs(
        { ...formValues, ports: '22-23' },
        [],
        []
      );
      expect(result).toBe('custom');
    });
  });

  describe('itemsToPortString', () => {
    it('should build a string based on selected items', () => {
      expect(itemsToPortString(baseItems)).toMatch('22, 443');
    });

    it('should ignore the CUSTOM item', () => {
      expect(
        itemsToPortString([...baseItems, { label: 'Custom', value: 'CUSTOM' }])
      ).toMatch('22, 443');
    });

    it('should return a single range covering all ports if any of the items has the value ALL', () => {
      expect(
        itemsToPortString([...baseItems, { label: 'All', value: 'ALL' }])
      ).toMatch('1-65535');
    });

    it('should combine presets and custom input', () => {
      expect(itemsToPortString(baseItems, '8080-8081')).toMatch(
        '22, 443, 8080-8081'
      );
    });

    it('should return the combined list in sorted order', () => {
      expect(itemsToPortString(baseItems, '8080, 1313-1515')).toMatch(
        '22, 443, 1313-1515, 8080'
      );
    });
  });

  describe('portStringToItems', () => {
    it('should turn matching default ports into the appropriate Item[]', () => {
      const [items, portString] = portStringToItems('80');
      expect(items).toEqual([PORT_PRESETS['80']]);
      expect(portString).toEqual('');
    });

    it('should handle multiple comma-separated values', () => {
      const [items, portString] = portStringToItems('443, 22');
      expect(items).toEqual([PORT_PRESETS['443'], PORT_PRESETS['22']]);
      expect(portString).toEqual('');
    });

    it('should handle custom ports and ranges', () => {
      const [items, portString] = portStringToItems('443, 22, 1111-2222');
      expect(items).toEqual([
        PORT_PRESETS['443'],
        PORT_PRESETS['22'],
        PORT_PRESETS['CUSTOM'],
      ]);
      expect(portString).toEqual('1111-2222');
    });

    it('should recognize that 1-65535 means open all ports', () => {
      const [items, portString] = portStringToItems('1-65535');
      expect(items).toEqual([PORT_PRESETS['ALL']]);
      expect(portString).toEqual('');
    });

    it('should handle duplicates', () => {
      const [items, portString] = portStringToItems('22, 443, 22');
      expect(items).toEqual([PORT_PRESETS['22'], PORT_PRESETS['443']]);
      expect(portString).toEqual('');
    });

    it('should handle empty input', () => {
      const [items, portString] = portStringToItems('');
      expect(items).toEqual([]);
      expect(portString).toEqual('');
    });
  });
});
