import { useGetRoutesQuery, useVPCQuery } from '@linode/queries';
import * as React from 'react';

import { CircleProgress } from 'src/features/VPCs/components/CircleProgress/CircleProgress';
import { ErrorState } from 'src/features/VPCs/components/ErrorState/ErrorState';

import { RoutesTable } from './RoutesTable';

interface Props {
  vpcId: number;
}

export const VPCRoutingTable = ({ vpcId }: Props) => {
  const {
    data: vpc,
    error: vpcError,
    isLoading: isVPCLoading,
  } = useVPCQuery(vpcId);

  // Each VPC currently has exactly one route table.
  const routeTableId = vpc?.route_tables?.[0]?.id;

  const { error: routesError } = useGetRoutesQuery(
    routeTableId ?? -1,
    {},
    {},
    routeTableId !== undefined
  );

  if (isVPCLoading) {
    return <CircleProgress />;
  }

  if (vpcError || routesError || routeTableId === undefined) {
    return <ErrorState withPaper />;
  }

  return (
    <div data-testid={`vpc-routing-table-${vpcId}`}>
      <RoutesTable routeTableId={routeTableId} vpcId={vpcId} />
    </div>
  );
};
