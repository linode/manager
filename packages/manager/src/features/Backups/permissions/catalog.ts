/** Account permissions checked by the Backups UI. */
export const BACKUPS_ACCOUNT_PERMISSIONS = ['update_account_settings'] as const;

export type BackupsPermission = (typeof BACKUPS_ACCOUNT_PERMISSIONS)[number];

export type BackupsAccessType = 'account';
