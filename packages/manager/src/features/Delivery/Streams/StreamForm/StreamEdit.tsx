import { yupResolver } from '@hookform/resolvers/yup';
import { destinationType, streamType } from '@linode/api-v4';
import { useAllDestinationsQuery, useStreamQuery } from '@linode/queries';
import { Box, CircleProgress, ErrorState } from '@linode/ui';
import { streamAndDestinationFormSchema } from '@linode/validation';
import { useParams } from '@tanstack/react-router';
import * as React from 'react';
import { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { useACLPLogsFlags } from 'src/features/Delivery/deliveryUtils';
import { StreamForm } from 'src/features/Delivery/Streams/StreamForm/StreamForm';

import type { StreamAndDestinationFormType } from 'src/features/Delivery/Streams/StreamForm/types';

export const StreamEdit = () => {
  const { auditLogEventCategoriesEnabled } = useACLPLogsFlags();
  const { streamId } = useParams({
    from: '/logs/delivery/streams/$streamId/summary',
  });
  const {
    data: destinations,
    isLoading: isLoadingDestinations,
    error: errorDestinations,
  } = useAllDestinationsQuery();
  const { data: stream, isLoading: isLoadingStream } = useStreamQuery(
    Number(streamId)
  );

  const form = useForm<StreamAndDestinationFormType>({
    context: { auditLogEventCategoriesEnabled },
    defaultValues: {
      stream: {
        type: streamType.AuditLogs,
        details: null,
        destinations: [],
      },
      destination: {
        type: destinationType.AkamaiObjectStorage,
        details: {
          path: '',
        },
      },
    },
    mode: 'onBlur',
    resolver: yupResolver(streamAndDestinationFormSchema),
  });

  useEffect(() => {
    if (stream && destinations) {
      let details = stream.details;
      if (stream.type === streamType.AuditLogs) {
        details = auditLogEventCategoriesEnabled
          ? { sub_types: details?.sub_types ?? [] }
          : null;
      } else if (details) {
        details =
          stream.type === streamType.LKEAuditLogs
            ? {
                is_auto_add_all_clusters_enabled: false,
                cluster_ids: [],
                ...details,
              }
            : { vpn_gateway_ids: [], ...details };
      }

      const streamsDestinationIds = stream.destinations.map(({ id }) => id);
      const destination = destinations?.find(
        ({ id }) => id === streamsDestinationIds[0]
      );

      form.reset({
        stream: {
          ...stream,
          details,
          destinations: streamsDestinationIds,
        },
        destination: destination
          ? {
              ...destination,
              ...('path' in destination.details
                ? {
                    details: {
                      ...destination.details,
                      path: destination.details.path || '',
                    },
                  }
                : {}),
            }
          : undefined,
      });
    }
  }, [stream, destinations, form, auditLogEventCategoriesEnabled]);

  return (
    <>
      {(isLoadingStream || isLoadingDestinations) && (
        <Box display="flex" justifyContent="center">
          <CircleProgress size="md" />
        </Box>
      )}
      {errorDestinations && (
        <ErrorState
          compact
          errorText="There was an error retrieving destinations. Please reload and try again."
        />
      )}
      {!isLoadingStream && !isLoadingDestinations && !errorDestinations && (
        <FormProvider {...form}>
          <StreamForm mode="edit" streamId={streamId} />
        </FormProvider>
      )}
    </>
  );
};
