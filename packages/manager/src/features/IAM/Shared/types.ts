import type {
  AccessType,
  AccountRoleType,
  EntityRoleType,
  IamAccessType,
  PermissionType,
} from '@linode/api-v4';

export interface EntitiesOption {
  label: string;
  value: number;
}

export type SelectOption<T = number | string> = { label: string; value: T };

export interface RoleView {
  access: 'account_access' | 'entity_access';
  description: string;
  entity_ids: null | number[];
  entity_type: AccessType;
  id: AccountRoleType | EntityRoleType;
  name: AccountRoleType | EntityRoleType;
  permissions: PermissionType[];
}
export interface ExtendedRoleView extends RoleView {
  entity_names?: string[];
}

export interface EntitiesRole {
  access: IamAccessType;
  entity_id: number;
  entity_name: string;
  entity_type: AccessType;
  id: string;
  role_name: EntityRoleType;
}

export interface CombinedEntity {
  id: number;
  name: string;
}

export interface FilteredRolesOptions {
  entityType?: 'all' | AccessType;
  getSearchableFields: (role: EntitiesRole | ExtendedRoleView) => string[];
  query: string;
  roles: EntitiesRole[] | RoleView[];
}
