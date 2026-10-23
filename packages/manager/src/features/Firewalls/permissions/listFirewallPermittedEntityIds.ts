import { getUserEntitiesByPermission } from '@linode/api-v4';
import { getAll } from '@linode/utilities';

import type {
  EntityByPermission,
  EntityType,
  PermissionType,
  ResourcePage,
} from '@linode/api-v4';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Reads entity ids from either shape this endpoint returns:
 * a page (`{ data: [...] }`) or a bare array.
 *
 * `createPermissionClient.getPermittedEntityIds` only accepts the page and
 * then reads `.data.map`. A bare array fails schema validation and throws
 * `Cannot read properties of undefined (reading 'map')`.
 */
export const entityIdsFromPermissionPayload = (payload: unknown): number[] => {
  const list = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.data)
      ? payload.data
      : [];

  return list.flatMap((item) => {
    if (!isRecord(item)) {
      return [];
    }

    const id = Number(item.id);
    return Number.isFinite(id) ? [id] : [];
  });
};

/**
 * `getAll` reads `page` and `pages` off the body. A bare array has neither, so
 * it returns `data: undefined` and the ids are dropped. Wrap that array as a
 * single page before pagination runs.
 */
const asEntityPage = (body: unknown): ResourcePage<EntityByPermission> => {
  if (Array.isArray(body)) {
    return {
      data: body as EntityByPermission[],
      page: 1,
      pages: 1,
      results: body.length,
    };
  }

  return body as ResourcePage<EntityByPermission>;
};

/**
 * Entity ids the user may act on for a Firewalls permission.
 *
 * Uses the same paginated request as the previous IAM hook. That request
 * tolerates a bare array body; the Compute UI permission client does not.
 */
export const listFirewallPermittedEntityIds = async (
  username: string,
  entityType: Extract<EntityType, 'linode' | 'nodebalancer'>,
  permission: PermissionType
): Promise<number[]> => {
  const page = await getAll((params, filter) =>
    getUserEntitiesByPermission({
      entityType,
      filter,
      params,
      permission,
      username,
    }).then(asEntityPage)
  )();

  return entityIdsFromPermissionPayload(page?.data);
};
