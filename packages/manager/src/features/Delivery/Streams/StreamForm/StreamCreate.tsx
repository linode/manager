import { yupResolver } from '@hookform/resolvers/yup';
import { destinationType, streamType } from '@linode/api-v4';
import { streamAndDestinationFormSchema } from '@linode/validation';
import * as React from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import {
  LandingHeader,
  type LandingHeaderProps,
} from 'src/components/LandingHeader';
import { useACLPLogsFlags } from 'src/features/Delivery/deliveryUtils';
import { DEFAULT_AUDIT_LOG_EVENT_CATEGORIES } from 'src/features/Delivery/Streams/constants';
import { StreamForm } from 'src/features/Delivery/Streams/StreamForm/StreamForm';

import type { StreamAndDestinationFormType } from 'src/features/Delivery/Streams/StreamForm/types';

export const StreamCreate = () => {
  const { auditLogEventCategoriesEnabled } = useACLPLogsFlags();
  const landingHeaderProps: LandingHeaderProps = {
    breadcrumbProps: {
      pathname: '/logs/delivery/streams/create',
      crumbOverrides: [
        {
          label: 'Delivery',
          linkTo: '/logs/delivery/streams',
          position: 1,
        },
      ],
    },
    docsLink: 'https://techdocs.akamai.com/cloud-computing/docs/log-delivery',
    removeCrumbX: [1, 2],
    title: 'Create Stream',
  };

  const form = useForm<StreamAndDestinationFormType>({
    context: { auditLogEventCategoriesEnabled },
    defaultValues: {
      stream: {
        type: streamType.AuditLogs,
        details: auditLogEventCategoriesEnabled
          ? { sub_types: [...DEFAULT_AUDIT_LOG_EVENT_CATEGORIES] }
          : null,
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

  return (
    <>
      <DocumentTitleSegment segment="Create Stream" />
      <LandingHeader {...landingHeaderProps} />
      <FormProvider {...form}>
        <StreamForm mode="create" />
      </FormProvider>
    </>
  );
};
