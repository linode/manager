/** Account permissions checked by the Billing UI. */
export const BILLING_ACCOUNT_PERMISSIONS = [
  'acknowledge_account_agreement',
  'create_payment_method',
  'create_promo_code',
  'delete_payment_method',
  'list_billing_invoices',
  'list_billing_payments',
  'list_invoice_items',
  'make_billing_payment',
  'set_default_payment_method',
  'update_account',
] as const;

export type BillingPermission = (typeof BILLING_ACCOUNT_PERMISSIONS)[number];

export type BillingAccessType = 'account';
