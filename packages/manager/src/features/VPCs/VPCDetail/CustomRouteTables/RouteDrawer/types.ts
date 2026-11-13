import type { CreatableNexthopType } from '@linode/api-v4';

export interface CreateRouteFormValues {
  description: string;
  destination: string;
  label: string;
  nexthop: null | number;
  nexthop_type: CreatableNexthopType | null;
}
