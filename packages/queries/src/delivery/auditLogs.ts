import { getAuditLogs, getAuditLogsPage } from '@linode/api-v4';
import { createQueryKeys } from '@lukemorales/query-key-factory';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type {
  APIError,
  AuditLogQuery,
  AuditLogQueryPayload,
  Params,
} from '@linode/api-v4';

export const auditLogsQueries = createQueryKeys('auditLogs', {
  auditLogs: (payload: AuditLogQueryPayload) => ({
    queryFn: () => getAuditLogs(payload),
    queryKey: [payload],
  }),
  auditLogsPage: (token: string, params: Params = {}) => ({
    queryFn: () => getAuditLogsPage(token, params),
    queryKey: [token, params],
  }),
});

export const useAuditLogsQuery = (
  payload: AuditLogQueryPayload,
  enabled = true,
) =>
  useQuery<AuditLogQuery, APIError[]>({
    ...auditLogsQueries.auditLogs(payload),
    enabled,
    placeholderData: keepPreviousData,
  });

export const useAuditLogsPageQuery = (
  token: string | undefined,
  params: Params = {},
  enabled = true,
) =>
  useQuery<AuditLogQuery, APIError[]>({
    ...auditLogsQueries.auditLogsPage(token ?? '', params),
    enabled: enabled && Boolean(token),
    placeholderData: keepPreviousData,
  });
