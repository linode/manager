import { Paper, Typography } from '@linode/ui';
import * as React from 'react';

interface Props {
  vpcId: number;
}

// Placeholder until the route tables UI is built.
export const VPCRoutingTable = ({ vpcId }: Props) => {
  return (
    <Paper data-testid={`vpc-routing-table-${vpcId}`}>
      <Typography variant="h2">Routing Table</Typography>
    </Paper>
  );
};
