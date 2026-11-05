import type { CSSProperties } from 'react';

import { useBreakpoint } from 'src/features/IAM/hooks/useBreakpoint';

export interface RoutesTableColumnWidths {
  actions: string;
  destination: string;
  label: string;
  nexthop: string;
  nexthopType: string;
}

const ROUTES_TABLE_CELL_BASE_STYLE = {
  boxSizing: 'border-box' as const,
};

export const getRoutesTableCellStyle = (width: string): CSSProperties => ({
  ...ROUTES_TABLE_CELL_BASE_STYLE,
  flex: `0 0 ${width}`,
  minWidth: width,
});

export const getRoutesTableColumnWidths = ({
  isMDUp,
  isSMUp,
}: {
  isMDUp: boolean;
  isSMUp: boolean;
}): RoutesTableColumnWidths => {
  if (!isSMUp) {
    return {
      actions: '15%',
      destination: '0%',
      label: '85%',
      nexthop: '0%',
      nexthopType: '0%',
    };
  }

  if (!isMDUp) {
    return {
      actions: '10%',
      destination: '30%',
      label: '30%',
      nexthop: '0%',
      nexthopType: '30%',
    };
  }

  return {
    actions: '10%',
    destination: '20%',
    label: '25%',
    nexthop: '25%',
    nexthopType: '20%',
  };
};

export const useRoutesTableColumns = () => {
  // TODO: Add this hook to VPC from IAM
  const isSMUp = useBreakpoint('up', 'sm');
  const isMDUp = useBreakpoint('up', 'md');

  const columnWidths = getRoutesTableColumnWidths({ isMDUp, isSMUp });

  return {
    columnWidths,
    showDestination: isSMUp,
    showNexthop: isMDUp,
    showNexthopType: isSMUp,
  };
};
