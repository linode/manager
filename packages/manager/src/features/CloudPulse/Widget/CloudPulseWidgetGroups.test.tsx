import { within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateTime } from 'luxon';
import React from 'react';

import {
  dashboardFactory,
  logsMetricCriteria,
  widgetFactory,
} from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { INFERENCE_UNITS_BANNER_TEXT } from '../Utils/constants';
import { CloudPulseWidgetGroups } from './CloudPulseWidgetGroups';

import type { WidgetProps } from './CloudPulseWidgetRenderer';
import type {
  CloudPulseServiceType,
  WidgetGroup,
  Widgets,
} from '@linode/api-v4';

const { mockUpdateGlobalFilterPreference } = vi.hoisted(() => ({
  mockUpdateGlobalFilterPreference: vi.fn(),
}));

const GROUP_A = 'Group A';
const GROUP_A_WIDGET = 'Group A widget';
const GROUP_A_WIDGETS_LABEL = `widgets-${GROUP_A}`;
const GROUP_B = 'Group B';
const GROUP_B_WIDGET = 'Group B widget';
const GROUP_B_WIDGETS_LABEL = `widgets-${GROUP_B}`;

const props: WidgetProps = {
  additionalFilters: [],
  dashboard: dashboardFactory.build(),
  duration: {
    end: DateTime.now().toISO(),
    preset: '30minutes',
    start: DateTime.now().minus({ minutes: 30 }).toISO(),
  },
  isJweTokenFetching: false,
  resources: ['1', '2'],
  savePref: true,
  groupBy: [],
  resourceList: [],
  metricDefinitions: {
    data: logsMetricCriteria,
    page: 1,
    pages: 1,
    results: 1,
  },
};

vi.mock('@akamai/cds-components/react', () => ({
  ...(() => {
    const SegmentedButtonGroupContext = React.createContext<
      (value: string) => void
    >(() => undefined);

    return {
      Tab: ({
        children,
        label,
      }: {
        children: React.ReactNode;
        label: string;
      }) => (
        <section aria-label={`tab-${label}`}>
          <h2>{label}</h2>
          {children}
        </section>
      ),
      SegmentedButton: ({
        children,
        value,
      }: {
        children: React.ReactNode;
        value: string;
      }) => {
        const handleChange = React.useContext(SegmentedButtonGroupContext);

        return (
          <button
            onClick={() => handleChange(value)}
            type="button"
            value={value}
          >
            {children}
          </button>
        );
      },
      SegmentedButtonGroup: ({
        children,
        onChange,
      }: {
        children: React.ReactNode;
        onChange: (event: CustomEvent<{ value: string }>) => void;
      }) => (
        <SegmentedButtonGroupContext.Provider
          value={(value) =>
            onChange(new CustomEvent('change', { detail: { value } }))
          }
        >
          <div>{children}</div>
        </SegmentedButtonGroupContext.Provider>
      ),
    };
  })(),
  Tabs: ({
    children,
    onTabsChange,
  }: {
    children: React.ReactNode;
    onTabsChange: (event: CustomEvent<{ index: number }>) => void;
  }) => (
    <div aria-label="tabs">
      {React.Children.map(children, (child, index) => {
        if (!React.isValidElement<{ label: string }>(child)) {
          return child;
        }

        return (
          <React.Fragment key={child.props.label}>
            <button
              onClick={() =>
                onTabsChange(
                  new CustomEvent('tabs-change', { detail: { index } })
                )
              }
              role="tab"
              type="button"
            >
              {child.props.label}
            </button>
            {child}
          </React.Fragment>
        );
      })}
    </div>
  ),
}));

vi.mock('../Utils/UserPreference', () => ({
  useAclpPreference: () => ({
    updateGlobalFilterPreference: mockUpdateGlobalFilterPreference,
  }),
}));

vi.mock('./CloudPulseWidgetRenderer', () => ({
  RenderWidgets: ({
    dashboard,
    groupBy,
    widgetGroup,
    widgetGroups,
  }: WidgetProps) => {
    const widgets =
      widgetGroup && widgetGroups
        ? (widgetGroups.get(widgetGroup) ?? [])
        : dashboard.widgets;

    return (
      <div aria-label={widgetGroup ? `widgets-${widgetGroup}` : 'widgets'}>
        <span>Group by: {groupBy.join(',')}</span>
        {widgets.map((widget) => (
          <span key={widget.label}>{widget.label}</span>
        ))}
      </div>
    );
  },
}));

const createWidget = (
  label: string,
  widgetOrder: number,
  widgetGrouping?: string
): Widgets =>
  widgetFactory.build({
    label,
    widget_order: widgetOrder,
    widget_grouping: widgetGrouping,
  });

const createProps = (
  widgets: Widgets[],
  widgetGroups?: WidgetGroup[]
): WidgetProps => ({
  ...props,
  dashboard: { ...props.dashboard, widget_groups: widgetGroups, widgets },
});

describe('CloudPulseWidgetGroups', () => {
  beforeEach(() => {
    mockUpdateGlobalFilterPreference.mockClear();
  });

  it('renders ungrouped widgets in widget order', () => {
    const { getByLabelText, queryByLabelText } = renderWithTheme(
      <CloudPulseWidgetGroups
        {...createProps([
          createWidget('Third', 3),
          createWidget('First', 1),
          createWidget('Second', 2),
        ])}
      />
    );

    expect(getByLabelText('widgets')).toHaveTextContent('FirstSecondThird');
    expect(queryByLabelText('tabs')).not.toBeInTheDocument();
  });

  it('renders only the active group widgets in widget order', async () => {
    const groupBWidgetsLabel = GROUP_B_WIDGETS_LABEL;
    const user = userEvent.setup();
    const { getByLabelText, getAllByRole, getByRole, queryByLabelText } =
      renderWithTheme(
        <CloudPulseWidgetGroups
          {...createProps([
            createWidget('Group B later', 4, GROUP_B),
            createWidget('Group A later', 3, GROUP_A),
            createWidget('Group B first', 1, GROUP_B),
            createWidget('Group A first', 2, GROUP_A),
          ])}
        />
      );

    const groupTabs = getAllByRole('heading');
    expect(groupTabs[0]).toHaveTextContent('Group B');
    expect(groupTabs[1]).toHaveTextContent('Group A');
    expect(
      within(getByLabelText(groupBWidgetsLabel)).getByText('Group B first')
    ).toBeInTheDocument();
    expect(getByLabelText(groupBWidgetsLabel)).toBeVisible();
    expect(queryByLabelText(GROUP_A_WIDGETS_LABEL)).not.toBeInTheDocument();

    await user.click(getByRole('tab', { name: GROUP_A }));

    expect(getByLabelText(groupBWidgetsLabel)).not.toBeVisible();
    expect(getByLabelText(GROUP_A_WIDGETS_LABEL)).toBeVisible();
    expect(getByLabelText(GROUP_A_WIDGETS_LABEL)).toHaveTextContent(
      'Group A firstGroup A later'
    );
  });

  it('uses the first toggle dimension for each group', async () => {
    const user = userEvent.setup();
    const { getByLabelText, getByRole } = renderWithTheme(
      <CloudPulseWidgetGroups
        {...createProps(
          [
            createWidget(GROUP_A_WIDGET, 1, GROUP_A),
            createWidget(GROUP_B_WIDGET, 2, GROUP_B),
          ],
          [
            {
              group_by_type: 'toggles',
              name: GROUP_A,
              options: {
                toggles: [
                  { dimension: 'region', is_checked: true, name: 'Region' },
                ],
              },
            },
            {
              group_by_type: 'toggles',
              name: GROUP_B,
              options: {
                toggles: [
                  { dimension: 'status', is_checked: true, name: 'Status' },
                ],
              },
            },
          ]
        )}
      />
    );

    expect(getByLabelText(GROUP_A_WIDGETS_LABEL)).toHaveTextContent(
      'Group by: region'
    );

    await user.click(getByRole('tab', { name: GROUP_B }));

    expect(getByLabelText(GROUP_B_WIDGETS_LABEL)).toHaveTextContent(
      'Group by: status'
    );
    expect(mockUpdateGlobalFilterPreference).toHaveBeenCalledWith({
      widgetGroup: { name: GROUP_B },
    });
  });

  it('restores the selected widget group by name', () => {
    const { getByLabelText, queryByLabelText } = renderWithTheme(
      <CloudPulseWidgetGroups
        {...createProps([
          createWidget(GROUP_A_WIDGET, 1, GROUP_A),
          createWidget(GROUP_B_WIDGET, 2, GROUP_B),
        ])}
        preferences={{ widgetGroup: { name: GROUP_B } }}
      />
    );

    expect(getByLabelText(GROUP_B_WIDGETS_LABEL)).toBeVisible();
    expect(queryByLabelText(GROUP_A_WIDGETS_LABEL)).not.toBeInTheDocument();
  });

  it('uses the matching toggle dimension from preferences', () => {
    const { getByLabelText } = renderWithTheme(
      <CloudPulseWidgetGroups
        {...createProps(
          [createWidget(GROUP_A_WIDGET, 1, GROUP_A)],
          [
            {
              group_by_type: 'toggles',
              name: GROUP_A,
              options: {
                toggles: [
                  { dimension: 'region', is_checked: true, name: 'Region' },
                  { dimension: 'status', is_checked: false, name: 'Status' },
                ],
              },
            },
          ]
        )}
        preferences={{ widgetGroup: { name: GROUP_A, toggle: 'status' } }}
      />
    );

    expect(getByLabelText(GROUP_A_WIDGETS_LABEL)).toHaveTextContent(
      'Group by: status'
    );
  });

  it('stores the current group with the selected toggle dimension', async () => {
    const user = userEvent.setup();
    const { getByRole } = renderWithTheme(
      <CloudPulseWidgetGroups
        {...createProps(
          [createWidget(GROUP_A_WIDGET, 1, GROUP_A)],
          [
            {
              group_by_type: 'toggles',
              name: GROUP_A,
              options: {
                toggles: [
                  { dimension: 'region', is_checked: true, name: 'Region' },
                  { dimension: 'status', is_checked: false, name: 'Status' },
                ],
              },
            },
          ]
        )}
      />
    );

    await user.click(getByRole('button', { name: 'Status' }));

    expect(mockUpdateGlobalFilterPreference).toHaveBeenCalledWith({
      widgetGroup: { name: GROUP_A, toggle: 'status' },
    });
  });

  it('uses the first checked toggle when the preference does not match', () => {
    const { getByLabelText } = renderWithTheme(
      <CloudPulseWidgetGroups
        {...createProps(
          [createWidget(GROUP_A_WIDGET, 1, GROUP_A)],
          [
            {
              group_by_type: 'toggles',
              name: GROUP_A,
              options: {
                toggles: [
                  { dimension: 'region', is_checked: true, name: 'Region' },
                  { dimension: 'status', is_checked: false, name: 'Status' },
                ],
              },
            },
          ]
        )}
        preferences={{ widgetGroup: { name: GROUP_B, toggle: 'status' } }}
      />
    );

    expect(getByLabelText(GROUP_A_WIDGETS_LABEL)).toHaveTextContent(
      'Group by: region'
    );
  });

  describe('Inference Units cost banner', () => {
    const INFERENCE_UNITS_GROUP = 'Inference Units';

    const createCostProps = (serviceType: CloudPulseServiceType) => {
      const costProps = createProps([
        createWidget(GROUP_A_WIDGET, 1, GROUP_A),
        createWidget('Inference Units widget', 2, INFERENCE_UNITS_GROUP),
      ]);

      return {
        ...costProps,
        dashboard: { ...costProps.dashboard, service_type: serviceType },
      };
    };

    it('shows the banner only in the Inference Units tab of the inference dashboard', async () => {
      const user = userEvent.setup();
      const { getByLabelText, getByRole, queryByText } = renderWithTheme(
        <CloudPulseWidgetGroups {...createCostProps('inference')} />,
        {
          flags: {
            aclp: {
              beta: true,
              enabled: true,
              inferenceUnitsCostBanner: true,
            },
          },
        }
      );

      expect(getByLabelText(GROUP_A_WIDGETS_LABEL)).toBeVisible();
      expect(queryByText(INFERENCE_UNITS_BANNER_TEXT)).not.toBeInTheDocument();

      await user.click(getByRole('tab', { name: INFERENCE_UNITS_GROUP }));

      expect(
        within(getByLabelText(`tab-${INFERENCE_UNITS_GROUP}`)).getByText(
          INFERENCE_UNITS_BANNER_TEXT
        )
      ).toBeVisible();
      expect(
        within(getByLabelText(`tab-${GROUP_A}`)).queryByText(
          INFERENCE_UNITS_BANNER_TEXT
        )
      ).not.toBeInTheDocument();
    });

    it.each<[string, boolean, CloudPulseServiceType]>([
      ['the feature flag is disabled', false, 'inference'],
      ['the dashboard is not an inference dashboard', true, 'linode'],
    ])(
      'does not show the banner in the Inference Units tab when %s',
      (_, isFlagEnabled, serviceType) => {
        const { getByLabelText, queryByText } = renderWithTheme(
          <CloudPulseWidgetGroups
            {...createCostProps(serviceType)}
            preferences={{ widgetGroup: { name: INFERENCE_UNITS_GROUP } }}
          />,
          {
            flags: {
              aclp: {
                beta: true,
                enabled: true,
                inferenceUnitsCostBanner: isFlagEnabled,
              },
            },
          }
        );

        expect(
          getByLabelText(`widgets-${INFERENCE_UNITS_GROUP}`)
        ).toBeVisible();
        expect(
          queryByText(INFERENCE_UNITS_BANNER_TEXT)
        ).not.toBeInTheDocument();
      }
    );
  });
});
