import { Spacing } from '@akamai/cds-tokens';
import React from 'react';

import { Link } from 'src/components/Link';

import { getNexthopField } from './utilities';

import type { Route } from '@linode/api-v4';

interface Props {
  route: Route;
}

export const NexthopCell = ({ route }: Props) => {
  // TODO: verify nexthop_label prop once API will be available
  const nexthopField = getNexthopField(
    route.nexthop_type,
    route.nexthop,
    route.nexthop_label ?? 'Unknown'
  );

  if (nexthopField.url) {
    return <Link to={nexthopField.url}>{nexthopField.text}</Link>;
  }

  return <p style={{ margin: Spacing.S0 }}>{nexthopField.text}</p>;
};
