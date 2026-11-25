import type { BaseType, RegionPriceObject } from '@linode/api-v4';
import type { ExtendedType } from 'src/utilities/extendType';

export interface PlanSelectionType extends BaseType {
  class: ExtendedType['class'];
  engines?: ExtendedType['engines'];
  formattedLabel: ExtendedType['formattedLabel'];
  heading: ExtendedType['heading'];
  network_out?: ExtendedType['network_out'];
  price: ExtendedType['price'];
  region_prices?: RegionPriceObject[];
  subHeadings: ExtendedType['subHeadings'];
  transfer?: ExtendedType['transfer'];
}

interface ExtendedPlanWithAvailability
  extends ExtendedType,
    PlanSelectionAvailabilityTypes {}

interface PlanSelectionPlanWithAvailability
  extends PlanSelectionType,
    PlanSelectionAvailabilityTypes {}

export type PlanWithAvailability =
  | ExtendedPlanWithAvailability
  | PlanSelectionPlanWithAvailability;

export interface PlanSelectionAvailabilityTypes {
  planBelongsToDisabledClass: boolean;
  planHasLimitedAvailability: boolean;
  planIsDisabled512Gb: boolean;
  planIsSmallerThanUsage?: boolean;
  planIsTooSmallForAPL?: boolean;
  planResizeNotSupported?: boolean;
}

export interface DisabledTooltipReasons extends PlanSelectionAvailabilityTypes {
  wholePanelIsDisabled?: boolean;
}

export type {
  FilterDropdownConfig,
  FilterOption,
  FilterPlansByGenerationFn,
  FilterPlansByTypeFn,
  PlanFilterGeneration,
  PlanFilterResult,
  PlanFilterState,
  PlanFilterType,
} from './types/planFilters';
