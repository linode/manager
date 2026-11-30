import { auditLogQuerySchema } from '@linode/validation';

import { BETA_API_ROOT } from '../constants';
import Request, { setData, setMethod, setParams, setURL } from '../request';

import type { Params } from '../types';
import type { AuditLogQuery, AuditLogQueryPayload } from './auditLogs.types';

export const getAuditLogs = (data: AuditLogQueryPayload) =>
  Request<AuditLogQuery>(
    setData(data, auditLogQuerySchema),
    setURL(`${BETA_API_ROOT}/monitor/audit-logs/queries`),
    setMethod('POST'),
  );

export const getAuditLogsPage = (token: string, params?: Params) =>
  Request<AuditLogQuery>(
    setURL(
      `${BETA_API_ROOT}/monitor/audit-logs/queries/${encodeURIComponent(token)}`,
    ),
    setMethod('GET'),
    setParams(params),
  );
