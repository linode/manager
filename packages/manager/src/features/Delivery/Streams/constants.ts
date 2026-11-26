import { subType } from '@linode/api-v4';

import type { SubType } from '@linode/api-v4';

export const DEFAULT_AUDIT_LOG_EVENT_CATEGORIES: readonly SubType[] = [
  subType.ManagementEvents,
  subType.LoginEvents,
];

export const STREAMS_TABLE_DEFAULT_ORDER = 'desc';
export const STREAMS_TABLE_DEFAULT_ORDER_BY = 'updated';
export const STREAMS_TABLE_PREFERENCE_KEY = 'streams';
