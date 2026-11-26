import { capitalize } from '@akamai/compute-ui-core/formatting';
import {
  type Destination,
  type DestinationDetailsPayload,
  destinationType,
  isEmpty,
  type Stream,
  type StreamDetailsType,
  type StreamType,
  streamType,
} from '@linode/api-v4';
import { useAccount } from '@linode/queries';
import { Box, omitProps, SelectedIcon } from '@linode/ui';
import React from 'react';

import {
  authenticationTypeOptions,
  contentTypeOptions,
  destinationTypeOptions,
  streamTypeOptions,
} from 'src/features/Delivery/Shared/types';
import { useFlags } from 'src/hooks/useFlags';

import type {
  CustomHTTPSDetailsExtended,
  DestinationType,
  StreamsQuota,
} from '@linode/api-v4';
import type { AutocompleteRenderOptionState } from '@mui/material';
import type {
  AutocompleteBooleanOption,
  AutocompleteOption,
  DestinationDetailsForm,
  FormMode,
} from 'src/features/Delivery/Shared/types';

/**
 * Hook to determine if the features in ACLP Logs feature are enabled for the current user.
 */
export const useACLPLogsFlags = (): {
  auditLogEventCategoriesEnabled: boolean;
  isACLPLogsBearerTokenAuthEnabled: boolean;
  isACLPLogsNew: boolean;
  isPrivateKeyPassphraseEnabled: boolean;
  isTrafficPeakEnabled: boolean;
  isVPNGatewayEnabled: boolean;
  isVPNGatewayLoggingSwitchEnabled: boolean;
} => {
  const flags = useFlags();

  return {
    auditLogEventCategoriesEnabled:
      !!flags.aclpLogs?.auditLogEventCategoriesEnabled,
    isACLPLogsBearerTokenAuthEnabled: !!flags.aclpLogs?.bearerTokenAuthEnabled,
    isACLPLogsNew: !!flags.aclpLogs?.new,
    isPrivateKeyPassphraseEnabled:
      !!flags.aclpLogs?.privateKeyPassphraseEnabled,
    isTrafficPeakEnabled: !!flags.aclpLogs?.trafficPeakEnabled,
    isVPNGatewayEnabled: !!flags.aclpLogs?.vpnGatewayEnabled,
    isVPNGatewayLoggingSwitchEnabled:
      !!flags.aclpLogs?.vpnGatewayLoggingSwitchEnabled,
  };
};

export const getDestinationTypeOption = (
  destinationTypeValue: string
): AutocompleteOption | undefined =>
  destinationTypeOptions.find(({ value }) => value === destinationTypeValue);

export const getStreamTypeOption = (
  streamTypeValue: string
): AutocompleteOption | undefined =>
  streamTypeOptions.find(({ value }) => value === streamTypeValue);

export const getAuthenticationTypeOption = (
  authenticationTypeValue: string
): AutocompleteOption | undefined =>
  authenticationTypeOptions.find(
    ({ value }) => value === authenticationTypeValue
  );

export const getContentTypeOption = (
  contentTypeValue: string
): AutocompleteOption | undefined =>
  contentTypeOptions.find(({ value }) => value === contentTypeValue);

export const isFormInEditMode = (mode: FormMode) => mode === 'edit';

export const getStreamPayloadDetails = (
  type: StreamType,
  details: StreamDetailsType,
  auditLogEventCategoriesEnabled = false
): StreamDetailsType => {
  if (!details) {
    return null;
  }

  if (!isEmpty(details)) {
    switch (type) {
      case streamType.AuditLogs:
        return auditLogEventCategoriesEnabled && details.sub_types
          ? { sub_types: details.sub_types }
          : null;
      case streamType.LKEAuditLogs:
        if (details.is_auto_add_all_clusters_enabled) {
          return omitProps(details, ['cluster_ids']);
        } else {
          return omitProps(details, ['is_auto_add_all_clusters_enabled']);
        }
      case streamType.VPNGW_BGP:
      case streamType.VPNGW_IPSec:
        return details;
    }
  }

  return null;
};

export const getDestinationPayloadDetails = (
  details: DestinationDetailsForm,
  type: DestinationType
): DestinationDetailsPayload => {
  details =
    'host' in details
      ? { ...details, host: details.host.trim() }
      : { ...details, endpoint_url: details.endpoint_url.trim() };

  if (type === destinationType.CustomHttps) {
    const propsToRemove: any[] = [];
    const customHTTPSDetails = details as CustomHTTPSDetailsExtended;
    let finalCustomHTTPSDetails = customHTTPSDetails;

    if (!customHTTPSDetails.content_type) {
      propsToRemove.push('content_type');
    }

    if (customHTTPSDetails.client_certificate_details) {
      const certDetails = customHTTPSDetails.client_certificate_details;
      const shouldRemoveCertDetails = [
        certDetails.client_ca_certificate,
        certDetails.client_certificate,
        certDetails.client_private_key,
      ].some((val) => !val);

      if (shouldRemoveCertDetails) {
        propsToRemove.push('client_certificate_details');
      } else {
        const clientCertDetailsPropsToRemove: any[] = [];
        const tlsHostname = certDetails.tls_hostname?.trim();
        if (!tlsHostname) {
          clientCertDetailsPropsToRemove.push('tls_hostname');
        }
        if (!certDetails.client_private_key_passphrase?.trim()) {
          clientCertDetailsPropsToRemove.push('client_private_key_passphrase');
        }

        finalCustomHTTPSDetails = {
          ...customHTTPSDetails,
          client_certificate_details: omitProps(
            { ...certDetails, tls_hostname: tlsHostname },
            clientCertDetailsPropsToRemove
          ),
        };
      }
    }

    if (propsToRemove.length > 0) {
      return omitProps(
        finalCustomHTTPSDetails,
        propsToRemove
      ) as CustomHTTPSDetailsExtended;
    }

    return finalCustomHTTPSDetails;
  } else if ('path' in details && details.path === '') {
    return omitProps(details, ['path']);
  }

  return details as DestinationDetailsPayload;
};

export const getStreamDescription = (stream: Stream) => {
  return `${getStreamTypeOption(stream.type)?.label}`;
};

export const getDestinationDescription = (destination: Destination) => {
  return `${getDestinationTypeOption(destination.type)?.label}`;
};

export const isStreamCreationLimitReached = (
  streamsQuotas: StreamsQuota[] | undefined,
  allStreams: Stream[] | undefined
) => {
  if (!streamsQuotas?.length) {
    return false;
  }

  return streamsQuotas.every(({ quota_limit, quota_type }) => {
    const streamType = quota_type.replace('logs-streams-', '');
    const streamsOfType = (allStreams ?? []).filter(
      ({ type }) => type === streamType
    );
    return streamsOfType.length >= quota_limit;
  });
};

export const useIsLkeEAuditLogsTypeSelectionEnabled = (): boolean => {
  const { data: account } = useAccount();
  return !!account?.capabilities?.includes(
    'Akamai Cloud Pulse Logs LKE-E Audit'
  );
};

export const getPendoPageId = (entity: string, mode: FormMode) =>
  `Logs Delivery ${capitalize(entity)}s ${capitalize(mode === 'edit' ? 'summary' : mode)}`;

export const getDestinationFormPendoId = (entity: string, mode: FormMode) =>
  `${getPendoPageId(entity, mode)}${entity === 'destination' ? '' : ' New Destination'}`;

export const mapAutocompleteOptionsWithPendo = (
  options: AutocompleteOption[],
  pendoIds: { [x: string]: any }
) => {
  return options.map((option) => ({
    ...option,
    pendoId: pendoIds[option.value],
  }));
};

export const renderOptionsWithPendo = (
  props: React.JSX.IntrinsicAttributes &
    React.ClassAttributes<HTMLLIElement> &
    React.LiHTMLAttributes<HTMLLIElement>,
  option: AutocompleteBooleanOption | AutocompleteOption,
  { selected }: AutocompleteRenderOptionState
): React.JSX.Element => {
  return (
    <li
      {...props}
      data-pendo-id={option.pendoId}
      data-qa-option
      key={props.key}
    >
      <Box
        sx={{
          flexGrow: 1,
        }}
      >
        {option.label}
      </Box>
      <SelectedIcon visible={selected} />
    </li>
  );
};

export const areArraysDifferent = (a: number[], b: number[]) => {
  if (a.length !== b.length) {
    return true;
  }

  const setB = new Set(b);

  return !a.every((element) => setB.has(element));
};
