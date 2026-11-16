import type { VPCAccessType, VPCPermission } from './catalog';
import type {
  LegacyPermissionsContext,
  LegacyPermittedEntityIdsContext,
} from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

interface VPCLegacyGrants {
  global?: {
    add_vpcs?: boolean | GrantLevel;
  };
  linode?: EntityGrant[];
  vpc?: EntityGrant[];
}

const ENTITY_ACCESS_TYPES = ['linode', 'vpc'] as const;

const isEntityAccess = (
  accessType: string
): accessType is (typeof ENTITY_ACCESS_TYPES)[number] =>
  (ENTITY_ACCESS_TYPES as readonly string[]).includes(accessType);

const canWrite = (grantLevel: GrantLevel | undefined, isRestricted: boolean) =>
  isRestricted === false || grantLevel === 'read_write';

const entityGrantsFor = (
  grants: VPCLegacyGrants,
  accessType: (typeof ENTITY_ACCESS_TYPES)[number]
): EntityGrant[] => grants[accessType] ?? [];

const allowAll = (permissionsToCheck: readonly string[]) =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, true])
  );

/**
 * Grants → IAM mapping for the permissions the VPC UI checks.
 *
 * Account `create_vpc` follows `global.add_vpcs`. VPC and Linode permissions in
 * this catalog all require read_write.
 */
export const mapVPCPermissionsFromLegacy = ({
  accessType,
  entityId,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<VPCAccessType, VPCPermission>): Record<
  string,
  boolean
> => {
  if (isRestricted === false) {
    return allowAll(permissionsToCheck);
  }

  const grants = legacyPayload as unknown as VPCLegacyGrants;

  if (accessType === 'account') {
    const canCreateVPC = Boolean(grants.global?.add_vpcs);
    return Object.fromEntries(
      permissionsToCheck.map((permission) => [
        permission,
        permission === 'create_vpc' ? canCreateVPC : false,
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
 * Grants-path Linode ids for assign (`update_linode`) and unassign (`delete_linode`).
 *
 * Both require read_write.
 */
export const getVPCPermittedEntityIdsFromLegacy = ({
  entityType,
  isRestricted,
  legacyPayload,
  permission,
}: LegacyPermittedEntityIdsContext<VPCAccessType, VPCPermission>): number[] => {
  if (entityType !== 'linode') {
    return [];
  }

  const grants = (legacyPayload as unknown as VPCLegacyGrants).linode;

  if (!Array.isArray(grants)) {
    return [];
  }

  if (isRestricted === false) {
    return grants.map((grant) => grant.id);
  }

  if (permission !== 'update_linode' && permission !== 'delete_linode') {
    return [];
  }

  return grants
    .filter((grant) => grant.permissions === 'read_write')
    .map((grant) => grant.id);
};
