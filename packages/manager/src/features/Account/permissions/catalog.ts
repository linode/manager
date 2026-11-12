/** Account permissions checked by the Account UI. */
export const ACCOUNT_PERMISSIONS = [
  'cancel_account',
  'enable_managed',
  'list_account_logins',
  'list_volume_quotas',
  'make_billing_payment',
  'update_account_settings',
  'view_account_settings',
  'view_volume_quota_usage',
] as const;

export type AccountPermission = (typeof ACCOUNT_PERMISSIONS)[number];

export type AccountAccessType = 'account';
