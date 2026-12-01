import { IconButton } from '@linode/ui';
import React from 'react';

import GroupByIcon from 'src/assets/icons/group-by.svg';

import { useCloudPulseContext } from '../Context/useCloudPulseContext';
import { CloudPulseActionMenuItem } from '../shared/CloudPulseActionMenu';
import { CloudPulseTooltip } from '../shared/CloudPulseTooltip';
import { CloudPulseGroupByDrawer } from './CloudPulseGroupByDrawer';
import { GLOBAL_GROUP_BY_MESSAGE } from './constants';
import { useGlobalDimensions } from './utils';

import type { GroupByOption } from './CloudPulseGroupByDrawer';
import type { Dashboard, FilterValue } from '@linode/api-v4';

interface GlobalFilterGroupByRendererProps {
  /**
   * Callback to handle the selected values
   */
  handleChange: (selectedValue: string[], savePref?: boolean) => void;
  inMenu?: boolean;
  /**
   * User's saved group by preference
   */
  preferenceGroupBy?: FilterValue;
  /**
   * Indicates whether to save the selected group by options to user preferences
   */
  savePreferences?: boolean;
  /**
   * Currently selected dashboard
   */
  selectedDashboard?: Dashboard;
}

export const GlobalFilterGroupByRenderer = (
  props: GlobalFilterGroupByRendererProps
) => {
  const {
    selectedDashboard,
    handleChange,
    inMenu = false,
    preferenceGroupBy,
    savePreferences,
  } = props;
  const [isSelected, setIsSelected] = React.useState(false);
  const { setGlobalGroupBy } = useCloudPulseContext();

  const { options, defaultValue, isLoading } = useGlobalDimensions(
    selectedDashboard?.id,
    selectedDashboard?.service_type,
    savePreferences ? (preferenceGroupBy as string[]) : undefined
  );

  const [open, setOpen] = React.useState(false);

  const onApply = React.useCallback(
    (selectedValue: GroupByOption[], savePref?: boolean) => {
      if (selectedValue.length === 0) {
        setIsSelected(false);
      } else {
        setIsSelected(true);
      }
      handleChange(
        selectedValue.map(({ value }) => value),
        savePref ?? savePreferences
      );
      setGlobalGroupBy(selectedValue.map(({ label }) => label));
      setOpen(false);
    },
    [handleChange, savePreferences, setGlobalGroupBy]
  );

  const onCancel = React.useCallback(() => {
    setOpen(false);
  }, []);
  return (
    <>
      {inMenu ? (
        <CloudPulseActionMenuItem
          disabled={!options.length || !selectedDashboard || isLoading}
          disabledReason="No dimensions available for grouping"
          icon={<GroupByIcon height="16px" width="16px" />}
          label="Group By"
          onSelect={() => setOpen(true)}
          selected={isSelected}
          testId="group-by"
        />
      ) : (
        <CloudPulseTooltip
          placement="bottom-end"
          title={
            !options.length
              ? 'No dimensions available for grouping'
              : 'Group By'
          }
        >
          <IconButton
            aria-label="Group By Dashboard Metrics"
            color="inherit"
            data-qa-selected={isSelected}
            data-testid="group-by"
            disabled={!options.length || !selectedDashboard || isLoading}
            onClick={() => setOpen(true)}
            size="small"
            sx={(theme) => ({
              color: isSelected
                ? theme.tokens.component.Button.Primary.Hover.Background
                : 'inherit',
              marginTop: 1,
            })}
          >
            <GroupByIcon height="24px" width="24px" />
          </IconButton>
        </CloudPulseTooltip>
      )}

      {!isLoading && selectedDashboard && (
        <CloudPulseGroupByDrawer
          defaultValue={defaultValue}
          message={GLOBAL_GROUP_BY_MESSAGE}
          onApply={onApply}
          onCancel={onCancel}
          open={open}
          options={options}
          serviceType={selectedDashboard.service_type}
          subtitle={selectedDashboard.label}
          title="Global Group By"
        />
      )}
    </>
  );
};
