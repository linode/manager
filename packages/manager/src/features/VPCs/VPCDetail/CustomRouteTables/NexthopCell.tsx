import { Spacing } from '@akamai/cds-tokens';
import { useLinodeQuery } from '@linode/queries';
import React from 'react';

import { Link } from 'src/components/Link';

import { getNexthopField } from './utilities';

import type { Route } from '@linode/api-v4';

interface Props {
  route: Route;
}

export const NexthopCell = ({ route }: Props) => {
  const isLinodeInterface =
    route.nexthop_type === 'interface_id' && route.nexthop !== null;

  const { data: linode } = useLinodeQuery(
    route.nexthop ?? -1,
    isLinodeInterface
  );

  // TODO: Replace 'VPN Gateway Label' with the actual label once available from the API
  const nexthopField = getNexthopField(
    route.nexthop_type,
    route.nexthop,
    isLinodeInterface ? (linode?.label ?? '') : 'VPN Gateway Label'
  );

  if (nexthopField.url) {
    return <Link to={nexthopField.url}>{nexthopField.text}</Link>;
  }

  return <p style={{ margin: Spacing.S0 }}>{nexthopField.text}</p>;
};
