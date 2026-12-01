import { IconButton } from '@linode/ui';
import React from 'react';

import GroupByIcon from 'src/assets/icons/group-by.svg';

import { CloudPulseActionMenuItem } from '../shared/CloudPulseActionMenu';
import { CloudPulseTooltip } from '../shared/CloudPulseTooltip';
import { CloudPulseGroupByDrawer } from './CloudPulseGroupByDrawer';
import { WIDGET_GROUP_BY_MESSAGE } from './constants';
import { useGlobalDimensions, useWidgetDimension } from './utils';

import type { GroupByOption } from './CloudPulseGroupByDrawer';
import type { CloudPulseServiceType } from '@linode/api-v4';

interface WidgetFilterGroupByRendererProps {
  /**
   * Id of the selected dashboard
   */
  dashboardId: number;
  /**
   * Callback function to handle the selected values
   */
  handleChange: (
    selectedValue: string[],
    selectedLabels: string[],
    savePreferences?: boolean
  ) => void;
  inMenu?: boolean;
  /**
   * Label for the widget metric
   */
  label: string;
  /**
   * Name of the metric
   */
  metric: string;
  /**
   * User's saved group by preference
   */
  preferenceGroupBy?: string[];
  /**
   * Indicates whether to save the selected group by options to user preferences
   */
  savePreferences?: boolean;
  /**
   * Service type of the selected dashboard
   */
  serviceType: CloudPulseServiceType;
}

export const WidgetFilterGroupByRenderer = (
  props: WidgetFilterGroupByRendererProps
) => {
  const {
    metric,
    dashboardId,
    serviceType,
    label,
    handleChange,
    inMenu = false,
    savePreferences,
    preferenceGroupBy,
  } = props;
  const [isSelected, setIsSelected] = React.useState(false);

  const { isLoading: globalDimensionLoading, options: globalDimensions } =
    useGlobalDimensions(dashboardId, serviceType);
  const {
    isLoading: widgetDimensionLoading,
    options: widgetDimensions,
    defaultValue,
  } = useWidgetDimension(
    dashboardId,
    serviceType,
    globalDimensions,
    metric,
    preferenceGroupBy
  );
  const [open, setOpen] = React.useState(false);
  const onCancel = React.useCallback(() => {
    setOpen(false);
  }, []);
  const onApply = React.useCallback(
    (selectedValue: GroupByOption[], savePref?: boolean) => {
      if (selectedValue.length === 0) {
        setIsSelected(false);
      } else {
        setIsSelected(true);
      }
      handleChange(
        selectedValue.map(({ value }) => value),
        selectedValue.map(({ label }) => label),
        savePref ?? savePreferences
      );
      setOpen(false);
    },
    [handleChange, savePreferences]
  );

  const isDisabled =
    globalDimensionLoading ||
    widgetDimensionLoading ||
    widgetDimensions.length === 0;

  return (
    <>
      {inMenu ? (
        <CloudPulseActionMenuItem
          disabled={isDisabled}
          disabledReason="No dimensions available for grouping"
          icon={<GroupByIcon height="16px" width="16px" />}
          label="Group By"
          onSelect={() => setOpen(true)}
          selected={isSelected}
          testId="widget-group-by"
        />
      ) : (
        <CloudPulseTooltip
          placement="bottom-end"
          title={
            isDisabled ? 'No dimensions available for grouping' : 'Group By'
          }
        >
          <IconButton
            aria-label="Group By Dashboard Metrics"
            color="inherit"
            data-qa-selected={isSelected}
            data-testid="widget-group-by"
            disabled={isDisabled}
            onClick={() => setOpen(true)}
            size="small"
            sx={(theme) => ({
              alignSelf: 'center',
              color: isSelected
                ? theme.tokens.component.Button.Primary.Hover.Background
                : 'inherit',
              padding: 0,
            })}
          >
            <GroupByIcon height="20px" width="20px" />
          </IconButton>
        </CloudPulseTooltip>
      )}

      {!isDisabled && (
        <CloudPulseGroupByDrawer
          defaultValue={defaultValue}
          message={WIDGET_GROUP_BY_MESSAGE}
          onApply={onApply}
          onCancel={onCancel}
          open={open}
          options={widgetDimensions}
          serviceType={serviceType}
          subtitle={label}
          title="Group By"
        />
      )}
    </>
  );
};
