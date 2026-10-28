import type { NodeBalancerAccessType, NodeBalancerPermission } from './catalog';
import type {
  LegacyPermissionsContext,
  LegacyPermittedEntityIdsContext,
} from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

interface NodeBalancerLegacyGrants {
  firewall?: EntityGrant[];
  global?: {
    add_firewalls?: boolean | GrantLevel;
    add_nodebalancers?: boolean | GrantLevel;
  };
  nodebalancer?: EntityGrant[];
}

const ACCOUNT_GRANT_BY_PERMISSION: Record<
  string,
  'add_firewalls' | 'add_nodebalancers'
> = {
  create_firewall: 'add_firewalls',
  create_nodebalancer: 'add_nodebalancers',
};

const deny = (permissionsToCheck: readonly string[]) =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  );

/**
 * Grants → IAM mapping for the permissions the NodeBalancers UI checks.
 *
 * Every entity permission in this catalog requires read_write.
 */
export const mapNodeBalancerPermissionsFromLegacy = ({
  accessType,
  entityId,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<
  NodeBalancerAccessType,
  NodeBalancerPermission
>): Record<string, boolean> => {
  if (isRestricted === false) {
    return Object.fromEntries(
      permissionsToCheck.map((permission) => [permission, true])
    );
  }

  const grants = legacyPayload as unknown as NodeBalancerLegacyGrants;

  if (accessType === 'account') {
    return Object.fromEntries(
      permissionsToCheck.map((permission) => {
        const grantKey = ACCOUNT_GRANT_BY_PERMISSION[permission];
        return [
          permission,
          grantKey ? Boolean(grants.global?.[grantKey]) : false,
        ];
      })
    );
  }

  if (accessType !== 'firewall' && accessType !== 'nodebalancer') {
    return deny(permissionsToCheck);
  }

  const entity = (grants[accessType] ?? []).find(
    (grant) => grant.id === Number(entityId)
  );
  const allowed = entity?.permissions === 'read_write';

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, allowed])
  );
};

/**
 * Grants-path list of NodeBalancer ids the user can act on.
 *
 * Every entity permission in this catalog requires read_write.
 */
export const getNodeBalancerPermittedEntityIdsFromLegacy = ({
  entityType,
  isRestricted,
  legacyPayload,
}: LegacyPermittedEntityIdsContext<
  NodeBalancerAccessType,
  NodeBalancerPermission
>): number[] => {
  if (entityType !== 'nodebalancer') {
    return [];
  }

  const grants = (legacyPayload as unknown as NodeBalancerLegacyGrants)
    .nodebalancer;

  if (!Array.isArray(grants)) {
    return [];
  }

  if (isRestricted === false) {
    return grants.map((grant) => grant.id);
  }

  return grants
    .filter((grant) => grant.permissions === 'read_write')
    .map((grant) => grant.id);
};
