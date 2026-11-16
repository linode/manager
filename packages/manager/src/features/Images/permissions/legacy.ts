import type { ImageAccessType, ImagePermission } from './catalog';
import type {
  LegacyPermissionsContext,
  LegacyPermittedEntityIdsContext,
} from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

interface ImageLegacyGrants {
  global?: {
    add_images?: boolean | GrantLevel;
    add_linodes?: boolean | GrantLevel;
  };
  image?: EntityGrant[];
  linode?: EntityGrant[];
}

const ENTITY_ACCESS_TYPES = ['image', 'linode'] as const;

const isEntityAccess = (
  accessType: string
): accessType is (typeof ENTITY_ACCESS_TYPES)[number] =>
  (ENTITY_ACCESS_TYPES as readonly string[]).includes(accessType);

const allowAll = (permissionsToCheck: readonly string[]) =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, true])
  );

const denyAll = (permissionsToCheck: readonly string[]) =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  );

// Image ids are prefixed (`private/123`) while grants use the bare numeric id.
const toGrantId = (entityId: number | string | undefined) => {
  const id =
    typeof entityId === 'string' && entityId.includes('/')
      ? entityId.split('/')[1]
      : entityId;

  return Number(id);
};

/**
 * Grants → IAM mapping for the permissions the Images UI checks.
 */
export const mapImagePermissionsFromLegacy = ({
  accessType,
  entityId,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<ImageAccessType, ImagePermission>): Record<
  string,
  boolean
> => {
  if (isRestricted === false) {
    return allowAll(permissionsToCheck);
  }

  const grants = legacyPayload as unknown as ImageLegacyGrants;

  if (accessType === 'account') {
    const accountGrants: Partial<Record<ImagePermission, boolean>> = {
      create_image: Boolean(grants.global?.add_images),
      create_linode: Boolean(grants.global?.add_linodes),
      upload_image: Boolean(grants.global?.add_images),
    };

    return Object.fromEntries(
      permissionsToCheck.map((permission) => [
        permission,
        accountGrants[permission] ?? false,
      ])
    );
  }

  if (!isEntityAccess(accessType)) {
    return denyAll(permissionsToCheck);
  }

  const id = accessType === 'image' ? toGrantId(entityId) : Number(entityId);
  const entity = (grants[accessType] ?? []).find((grant) => grant.id === id);
  const allowed = entity?.permissions === 'read_write';

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, allowed])
  );
};

/**
 * Grants-path Linode list for the Images UI.
 *
 * Every Linode permission in this catalog requires read_write.
 */
export const getImagePermittedEntityIdsFromLegacy = ({
  entityType,
  isRestricted,
  legacyPayload,
}: LegacyPermittedEntityIdsContext<
  ImageAccessType,
  ImagePermission
>): number[] => {
  if (entityType !== 'linode') {
    return [];
  }

  const grants = (legacyPayload as unknown as ImageLegacyGrants).linode;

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
