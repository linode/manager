import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

/**
 * Placeholder grants payload for unrestricted users.
 *
 * `/profile/grants` returns 204 with no body for unrestricted accounts, so the
 * grants path must not depend on that endpoint when `profile.restricted === false`.
 */
export const EMPTY_LEGACY_GRANTS = {
  database: [],
  domain: [],
  firewall: [],
  global: {},
  image: [],
  linode: [],
  lkecluster: [],
  longview: [],
  nodebalancer: [],
  stackscript: [],
  volume: [],
  vpc: [],
} as unknown as LegacyGrantsResponse;
