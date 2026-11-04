import * as React from 'react';

import { RoutesTable } from './RoutesTable';

interface Props {
  vpcId: number;
}

export const VPCRoutingTable = ({ vpcId }: Props) => {
  return (
    <div data-testid={`vpc-routing-table-${vpcId}`}>
      <RoutesTable vpcId={vpcId} />
    </div>
  );
};
