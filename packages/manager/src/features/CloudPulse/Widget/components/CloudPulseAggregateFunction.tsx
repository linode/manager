import { Select } from '@akamai/cds-components/react/Select';
import { Autocomplete } from '@linode/ui';
import React from 'react';

import { useFlags } from 'src/hooks/useFlags';

import { CloudPulseTooltip } from '../../shared/CloudPulseTooltip';
import { getAutocompleteWidgetStyles } from '../../Utils/CloudPulseWidgetUtils';
import { convertStringToCamelCasesWithSpaces } from '../../Utils/utils';

export interface AggregateFunctionProperties {
  /**
   * List of aggregate functions available to display
   */
  availableAggregateFunctions: string[];

  /**
   * Default aggregate function to be selected
   */
  defaultAggregateFunction?: string | undefined;

  /**
   * Function to be triggered on aggregate function changed from dropdown
   */
  onAggregateFuncChange: (aggregatevalue: string) => void;
}

interface AggregateFunction {
  label: string;
  value: string;
}

export const CloudPulseAggregateFunction = React.memo(
  (props: AggregateFunctionProperties) => {
    const {
      availableAggregateFunctions,
      defaultAggregateFunction,
      onAggregateFuncChange,
    } = props;
    const flags = useFlags();
    const useCdsSelect = flags.aclp?.useCdsSelect === true;

    // Convert list of availableAggregateFunc into a proper response structure accepted by the Select component
    const availableAggregateFunc: AggregateFunction[] =
      availableAggregateFunctions?.map((aggrFunc) => {
        return {
          label: aggrFunc,
          value: aggrFunc,
        };
      });

    const defaultValue =
      availableAggregateFunc.find(
        (obj) => obj.label === defaultAggregateFunction
      ) || availableAggregateFunc[0];

    // Disable the dropdown if there is only one option
    const isDisabled = availableAggregateFunc.length === 1;

    const [selectedAggregateFunction, setSelectedAggregateFunction] =
      React.useState<AggregateFunction>(defaultValue);

    // In the borderless variant the visible trigger text is driven by the
    // placeholder, so mirror the selected value there (options are displayed in Caps first).
    const displayLabel = convertStringToCamelCasesWithSpaces(
      selectedAggregateFunction.label
    );

    return (
      <CloudPulseTooltip title={'Aggregation function'}>
        {useCdsSelect ? (
          <Select<AggregateFunction>
            aria-label="Select an Aggregate Function"
            borderless={true}
            data-pendo-id={`Widget aggregation select - ${displayLabel}`}
            data-qa-id="Select an Aggregate Function"
            disabled={isDisabled}
            items={availableAggregateFunc}
            itemTemplateFn={(option) => (
              <span
                data-pendo-id={convertStringToCamelCasesWithSpaces(
                  option.label
                )}
              >
                {convertStringToCamelCasesWithSpaces(option.label)}
              </span>
            )}
            onChange={(event) => {
              const selectedAggregateFunc = event.detail;
              if (!selectedAggregateFunc) {
                return;
              }
              setSelectedAggregateFunction(selectedAggregateFunc);
              onAggregateFuncChange(selectedAggregateFunc.label);
            }}
            placeholder={displayLabel}
            selected={selectedAggregateFunction}
            style={{ width: 'max-content' }}
            valueFn={(option) =>
              convertStringToCamelCasesWithSpaces(option.label)
            }
          />
        ) : (
          <Autocomplete
            autoHighlight
            data-pendo-id={`Widget aggregation select - ${displayLabel}`}
            disableClearable
            disabled={isDisabled}
            getOptionLabel={(option) =>
              convertStringToCamelCasesWithSpaces(option.label)
            }
            isOptionEqualToValue={(option, value) =>
              option.label === value.label
            }
            label="Select an Aggregate Function"
            noMarginTop={true}
            onChange={(_, selectedAggregateFunc) => {
              setSelectedAggregateFunction(selectedAggregateFunc);
              onAggregateFuncChange(selectedAggregateFunc.label);
            }}
            options={availableAggregateFunc}
            sx={getAutocompleteWidgetStyles}
            textFieldProps={{ hideLabel: true }}
            value={selectedAggregateFunction}
          />
        )}
      </CloudPulseTooltip>
    );
  }
);
