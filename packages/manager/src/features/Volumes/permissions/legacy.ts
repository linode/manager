import type { VolumeAccessType, VolumePermission } from './catalog';
import type {
  LegacyPermissionsContext,
  LegacyPermittedEntityIdsContext,
} from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

interface VolumeLegacyGrants {
  global?: {
    add_volumes?: boolean | GrantLevel;
  };
  linode?: EntityGrant[];
  volume?: EntityGrant[];
}

const ENTITY_ACCESS_TYPES = ['linode', 'volume'] as const;

const isEntityAccess = (
  accessType: string
): accessType is (typeof ENTITY_ACCESS_TYPES)[number] =>
  (ENTITY_ACCESS_TYPES as readonly string[]).includes(accessType);

const canWrite = (grantLevel: GrantLevel | undefined) =>
  grantLevel === 'read_write';

/**
 * `view_volume` is the only catalog permission a read_only grant allows.
 * Matches `volumeGrantsToPermissions`.
 */
const isPermissionAllowed = (
  permission: string,
  grantLevel: GrantLevel | undefined
) =>
  permission === 'view_volume' ? grantLevel !== null : canWrite(grantLevel);

const allowAll = (permissionsToCheck: readonly string[]) =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, true])
  );

/**
 * Grants → IAM mapping for the permissions the Volumes UI checks.
 */
export const mapVolumePermissionsFromLegacy = ({
  accessType,
  entityId,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<VolumeAccessType, VolumePermission>): Record<
  string,
  boolean
> => {
  if (!isRestricted) {
    return allowAll(permissionsToCheck);
  }

  const grants = legacyPayload as unknown as VolumeLegacyGrants;

  if (accessType === 'account') {
    const canCreateVolume = Boolean(grants.global?.add_volumes);

    return Object.fromEntries(
      permissionsToCheck.map((permission) => [
        permission,
        permission === 'create_volume' ? canCreateVolume : false,
      ])
    );
  }

  if (!isEntityAccess(accessType)) {
    return Object.fromEntries(
      permissionsToCheck.map((permission) => [permission, false])
    );
  }

  const entity = (grants[accessType] ?? []).find(
    (grant) => grant.id === Number(entityId)
  );

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      isPermissionAllowed(permission, entity?.permissions),
    ])
  );
};

/**
 * Grants-path entity lists for volumes the user can attach and Linodes they
 * can attach a volume to.
 *
 * `attach_volume` and `update_linode` both require read_write.
 */
export const getVolumePermittedEntityIdsFromLegacy = ({
  entityType,
  isRestricted,
  legacyPayload,
  permission,
}: LegacyPermittedEntityIdsContext<
  VolumeAccessType,
  VolumePermission
>): number[] => {
  if (!isEntityAccess(entityType)) {
    return [];
  }

  if (permission !== 'attach_volume' && permission !== 'update_linode') {
    return [];
  }

  const grants = (legacyPayload as unknown as VolumeLegacyGrants)[entityType];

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
