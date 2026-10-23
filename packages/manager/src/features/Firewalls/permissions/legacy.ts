import type { FirewallAccessType, FirewallPermission } from './catalog';
import type {
  LegacyPermissionsContext,
  LegacyPermittedEntityIdsContext,
} from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

interface FirewallLegacyGrants {
  firewall?: EntityGrant[];
  global?: {
    add_firewalls?: boolean | GrantLevel;
  };
  linode?: EntityGrant[];
  nodebalancer?: EntityGrant[];
}

const ENTITY_ACCESS_TYPES = ['firewall', 'linode', 'nodebalancer'] as const;

const isEntityAccess = (
  accessType: string
): accessType is (typeof ENTITY_ACCESS_TYPES)[number] =>
  (ENTITY_ACCESS_TYPES as readonly string[]).includes(accessType);

const canWrite = (grantLevel: GrantLevel | undefined, isRestricted: boolean) =>
  isRestricted === false || grantLevel === 'read_write';

const entityGrantsFor = (
  grants: FirewallLegacyGrants,
  accessType: (typeof ENTITY_ACCESS_TYPES)[number]
): EntityGrant[] => grants[accessType] ?? [];

const allowAll = (permissionsToCheck: readonly string[]) =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, true])
  );

/**
 * Grants → IAM mapping for the permissions the Firewalls UI checks.
 */
export const mapFirewallPermissionsFromLegacy = ({
  accessType,
  entityId,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<FirewallAccessType, FirewallPermission>): Record<
  string,
  boolean
> => {
  if (isRestricted === false) {
    return allowAll(permissionsToCheck);
  }

  const grants = legacyPayload as unknown as FirewallLegacyGrants;

  if (accessType === 'account') {
    const canCreateFirewall = Boolean(grants.global?.add_firewalls);
    return Object.fromEntries(
      permissionsToCheck.map((permission) => [
        permission,
        permission === 'create_firewall' ? canCreateFirewall : false,
      ])
    );
  }

  if (!isEntityAccess(accessType)) {
    return Object.fromEntries(
      permissionsToCheck.map((permission) => [permission, false])
    );
  }

  const entity = entityGrantsFor(grants, accessType).find(
    (grant) => grant.id === Number(entityId)
  );

  const allowed = canWrite(entity?.permissions, isRestricted);

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, allowed])
  );
};

/**
 * Grants-path entity lists for Linodes and NodeBalancers the user can attach.
 *
 * Every entity permission in this catalog requires read_write.
 */
export const getFirewallPermittedEntityIdsFromLegacy = ({
  entityType,
  isRestricted,
  legacyPayload,
  permission,
}: LegacyPermittedEntityIdsContext<
  FirewallAccessType,
  FirewallPermission
>): number[] => {
  if (!isEntityAccess(entityType) || entityType === 'firewall') {
    return [];
  }

  const grants = (legacyPayload as unknown as FirewallLegacyGrants)[entityType];

  if (!Array.isArray(grants)) {
    return [];
  }

  if (isRestricted === false) {
    return grants.map((grant) => grant.id);
  }

  if (
    permission !== 'apply_linode_firewalls' &&
    permission !== 'update_linode' &&
    permission !== 'update_nodebalancer'
  ) {
    return [];
  }

  return grants
    .filter((grant) => grant.permissions === 'read_write')
    .map((grant) => grant.id);
};
