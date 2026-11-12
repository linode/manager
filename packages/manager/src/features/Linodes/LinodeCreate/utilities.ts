import { isPrivateIP } from '@akamai/compute-ui-core/api';
import {
  accountQueries,
  firewallQueries,
  imageQueries,
  linodeQueries,
  stackscriptQueries,
} from '@linode/queries';
import { omitProps } from '@linode/ui';
import { isNotNullOrUndefined, utoa } from '@linode/utilities';
import { enqueueSnackbar } from 'notistack';
import { useCallback } from 'react';
import type { FieldErrors } from 'react-hook-form';

import { sendCreateLinodeEvent } from 'src/utilities/analytics/customEventAnalytics';
import { sendLinodeCreateFormErrorEvent } from 'src/utilities/analytics/formEventAnalytics';

import {
  getDefaultInterfacePayload,
  getLegacyInterfaceFromLinodeInterface,
  getLinodeInterfacePayload,
  getRDMAVPCInterfacePayload,
  isRDMAPlan,
} from './Networking/utilities';
import { getDefaultUDFData } from './Tabs/StackScripts/UserDefinedFields/utilities';

import type { LinodeCreateInterface } from './Networking/utilities';
import type { LinodeCreateType } from '@akamai/compute-ui-core/api';
import type {
  AccountSettings,
  APIError,
  CloudPulseAlertsPayload,
  CreateLinodeRequest,
  FirewallSettings,
  InterfaceGenerationType,
  InterfacePayload,
  Linode,
  MaintenancePolicySlug,
  Profile,
  StackScript,
} from '@linode/api-v4';
import type { QueryClient } from '@tanstack/react-query';
import type { LinodeCreateSearchParams } from 'src/routes/linodes';

/**
 * This is the ID of the Image of the default OS.
 */
const DEFAULT_OS = 'linode/ubuntu24.04';

/**
 * Fallback interface generation to be used for Linode Creation when there are no defaults on Account Settings API or users can't access account settings.
 */
const FALLBACK_INTERFACE_GENERATION: InterfaceGenerationType = 'linode';

/**
 * Empty default value for the ACLP alerts form field.
 * Used when entering ACLP mode to ensure a clean slate.
 */
export const EMPTY_ACLP_ALERTS: CloudPulseAlertsPayload = {
  system_alerts: [],
  user_alerts: [],
};

interface LinodeCreatePayloadOptions {
  isAclpAlertsEnabled?: boolean;
  isAclpAlertsMode?: boolean;
  isDualStackEnabled?: boolean;
  isGpuRdmaPlanEnabled?: boolean;
  isPasswordLessLinodesEnabled?: boolean;
  isShowingNewNetworkingUI: boolean;
}

/**
 * Performs some transformations to the Linode Create form data so that the data
 * is in the correct format for the API. Intended to be used in the "onSubmit" when creating a Linode.
 *
 * @param formValues the initial raw values from the Linode Create form
 * @returns final Linode Create payload to be sent to the API
 */
export const getLinodeCreatePayload = (
  formValues: LinodeCreateFormValues,
  options: LinodeCreatePayloadOptions
): CreateLinodeRequest => {
  const {
    isShowingNewNetworkingUI,
    isAclpAlertsEnabled,
    isAclpAlertsMode,
    isDualStackEnabled,
    isGpuRdmaPlanEnabled,
    isPasswordLessLinodesEnabled,
  } = options;

  const values: CreateLinodeRequest = omitProps(formValues, [
    'linode',
    'hasSignedEUAgreement',
    'firewallOverride',
    'linodeInterfaces',
  ]);

  const isLegacyAlerts = !isAclpAlertsEnabled || !isAclpAlertsMode;

  if (isLegacyAlerts) {
    values.alerts = undefined;
  }

  if (values.metadata?.user_data) {
    values.metadata.user_data = utoa(values.metadata.user_data);
  }

  if (!values.metadata?.user_data) {
    values.metadata = undefined;
  }

  if (!values.placement_group?.id) {
    values.placement_group = undefined;
  }

  if (isShowingNewNetworkingUI) {
    const shouldUseNewInterfaces = values.interface_generation === 'linode';

    if (shouldUseNewInterfaces) {
      values.interfaces = (formValues.linodeInterfaces ?? []).flatMap(
        (linodeInterface) => [
          getLinodeInterfacePayload(linodeInterface),
          // RDMA VPC interfaces are only supported with Linode Interfaces; Legacy
          // Config Interfaces must never attach a VPC interface to a RDMA VPC.
          // Ignore any stale `rdma_vpc` state left over from a previously-selected
          // RDMA plan if the currently selected plan is no longer RDMA-capable, and
          // skip entirely when the feature flag is off.
          ...(isGpuRdmaPlanEnabled && isRDMAPlan(formValues.type)
            ? getRDMAVPCInterfacePayload(linodeInterface.rdma_vpc)
            : []),
        ]
      );
      values.firewall_id = undefined;
      values.private_ip = undefined;
    } else {
      // Preserve private_ip when using legacy interfaces in the new networking UI.
      values.private_ip = Boolean(formValues.private_ip);

      values.interfaces = formValues.backup_id
        ? undefined
        : (formValues.linodeInterfaces ?? []).map((linodeInterface) =>
            getLegacyInterfaceFromLinodeInterface(
              linodeInterface,
              isDualStackEnabled
            )
          );

      // For legacy mode with reserved IP: add root-level ipv4 field
      const publicInterfaceWithReservedIP = (
        formValues.linodeInterfaces ?? []
      ).find(
        (iface) =>
          iface.purpose === 'public' &&
          iface.public?.ipv4?.addresses?.[0]?.address &&
          iface.public.ipv4.addresses[0].address !== 'auto'
      );

      const reservedIPAddress =
        publicInterfaceWithReservedIP?.public?.ipv4?.addresses?.[0]?.address;

      if (reservedIPAddress) {
        values.ipv4 = [reservedIPAddress];
      }
    }
  } else {
    values.interfaces = getInterfacesPayload(
      formValues.interfaces,
      Boolean(values.private_ip)
    );
  }

  if (isPasswordLessLinodesEnabled) {
    if (!values.root_pass) {
      values.root_pass = undefined;
    }
    if (values.authorized_keys?.length === 0) {
      values.authorized_users = undefined;
    }
  }

  return values;
};

const missingAuthenticationMethodErrorReason =
  'Must provide valid root_pass, authorized_keys, or authorized_users';
const missingAuthenticationMethodMessage =
  'Provide at least one authentication method. This can be a Root Password or an SSH Key, for added security.';

/*
 * Transforms the error message about invalid/missing authentication methods into a more user-friendly message.
 */

export const transformPasswordLessCreateErrors = (errors: APIError[]) => {
  for (const error of errors) {
    if (error.reason.includes(missingAuthenticationMethodErrorReason)) {
      error.reason = missingAuthenticationMethodMessage;
    }
  }

  return errors;
};

/**
 * Transforms and orders the Linode Create "interfaces" form data.
 *
 * We need this so we can put interfaces in the correct order and omit unused interfaces.
 *
 * @param interfaces raw interfaces from the Linode create flow form
 * @returns a transformed interfaces array in the correct order and with the expected values for the API
 */
export const getInterfacesPayload = (
  interfaces: InterfacePayload[] | undefined,
  hasPrivateIP: LinodeCreateFormValues['backups_enabled']
): InterfacePayload[] | undefined => {
  if (!interfaces) {
    return undefined;
  }

  const vpcInterface = interfaces[0];
  const vlanInterface = interfaces[1];
  const publicInterface = interfaces[2];

  const hasVPC = Boolean(vpcInterface.vpc_id);
  const hasVLAN = Boolean(vlanInterface.label);

  if (hasVPC && hasVLAN && hasPrivateIP) {
    return [vpcInterface, vlanInterface, publicInterface];
  }

  if (hasVLAN && hasVPC) {
    return [vpcInterface, vlanInterface];
  }

  if (hasVPC && hasPrivateIP) {
    return [vpcInterface, publicInterface];
  }

  if (hasVLAN) {
    return [publicInterface, vlanInterface];
  }

  if (hasVPC) {
    return [vpcInterface];
  }

  // If no special case is met, don't send `interfaces` in the Linode
  // create payload. This will cause the API to default to giving the Linode
  // public communication.
  return undefined;
};

const defaultInterfaces: InterfacePayload[] = [
  {
    ipam_address: '',
    label: '',
    primary: true,
    purpose: 'vpc',
  },
  {
    ipam_address: '',
    label: '',
    purpose: 'vlan',
  },
  {
    ipam_address: '',
    label: '',
    purpose: 'public',
  },
];

/**
 * We extend the API's payload type so that we can hold some extra state
 * in the react-hook-form form.
 *
 * For example, we add `linode` so we can store the currently selected Linode
 * for the Backups and Clone tab.
 *
 * For any extra values added to the form, we should make sure `getLinodeCreatePayload`
 * removes them from the payload before it is sent to the API.
 */
export interface LinodeCreateFormValues extends CreateLinodeRequest {
  /**
   * Manually override firewall policy for sensitive users
   */
  firewallOverride?: boolean;
  /**
   * Whether or not the user has signed the EU agreement
   */
  hasSignedEUAgreement?: boolean;
  /**
   * Override the interfaces type of the Linode Create flow so it only has Legacy Interfaces.
   */
  interfaces: InterfacePayload[];
  /**
   * The currently selected Linode (used for the Backups and Clone tabs)
   */
  linode?: null | {
    id: number;
    label: string;
    region: string;
    type: null | string;
  };
  /**
   * Form state for the new Linode interface
   */
  linodeInterfaces: LinodeCreateInterface[];
  /**
   * Maintenance policy for the Linode. Can be undefined if the selected region doesn't support it.
   */
  maintenance_policy?: MaintenancePolicySlug;
}

export interface LinodeCreateFormContext {
  /**
   * Is the GPU RDMA plan feature enabled? When false, RDMA plans are treated
   * as regular plans (no RDMA VPC panel, no manual RDMA validation).
   */
  isGpuRdmaPlanEnabled: boolean;
  /**
   * Is passwordLess Linode creation enabled?
   * When true, root_pass is optional if authorized_users are provided.
   * When false, root_pass is required.
   */
  isPasswordLessLinodesEnabled: boolean;
  /**
   * Is the Reserved IP feature enabled?
   * When true, users can select a reserved IP address for their Linode.
   */
  isReserveIpEnabled: boolean;
  /**
   * Profile data is used in the Linode Create resolver because
   * restricted users are subject to different validation.
   */
  profile: Profile | undefined;
  /**
   * Used for displaying warnings to internal Akamai employees.
   */
  secureVMNoticesEnabled: boolean;
}

/**
 * This function initializes the Linode Create flow form
 * when the form mounts.
 *
 * The default values are dependent on the query params present.
 */
export const defaultValues = async (
  createType: LinodeCreateType,
  params: LinodeCreateSearchParams,
  queryClient: QueryClient,
  flags: {
    isVMHostMaintenanceEnabled: boolean;
  }
): Promise<LinodeCreateFormValues> => {
  const stackscriptId = params.stackScriptID ?? params.appID;

  let stackscript: null | StackScript = null;

  if (stackscriptId) {
    try {
      stackscript = await queryClient.ensureQueryData(
        stackscriptQueries.stackscript(Number(stackscriptId))
      );
    } catch (error) {
      enqueueSnackbar('Unable to initialize StackScript user defined field.', {
        variant: 'error',
      });
    }
  }

  let linode: Linode | null = null;

  if (params.linodeID) {
    try {
      linode = await queryClient.ensureQueryData(
        linodeQueries.linode(Number(params.linodeID))
      );
    } catch (error) {
      enqueueSnackbar('Unable to initialize pre-selected Linode.', {
        variant: 'error',
      });
    }
  }

  let interfaceGeneration: LinodeCreateFormValues['interface_generation'] =
    undefined;
  let defaultMaintenancePolicy: MaintenancePolicySlug | undefined = undefined;

  // Fetch account settings for interface generation and maintenance policy
  try {
    const accountSettings = await queryClient.ensureQueryData(
      accountQueries.settings
    );

    // Don't set the interface generation when cloning. The API can figure that out
    if (createType !== 'Clone Linode') {
      interfaceGeneration =
        getDefaultInterfaceGenerationFromAccountSetting(
          accountSettings.interfaces_for_new_linodes
        ) ?? FALLBACK_INTERFACE_GENERATION;
    }

    // If the Maintenance Policy feature is enabled, use the user's account setting
    if (flags.isVMHostMaintenanceEnabled) {
      defaultMaintenancePolicy = accountSettings.maintenance_policy;
    }
  } catch (error) {
    // silently fail because the user may be a restricted user that can't access this endpoint
    if (createType !== 'Clone Linode') {
      interfaceGeneration = FALLBACK_INTERFACE_GENERATION;
    }
  }

  let firewallSettings: FirewallSettings | null = null;

  // Fetch firewall settings separately since it's a different endpoint
  try {
    firewallSettings = await queryClient.ensureQueryData(
      firewallQueries.settings
    );
  } catch {
    // We can silently fail. Worst case, a user's default firewall won't be pre-populated.
  }

  const privateIp =
    linode?.interface_generation !== 'linode' &&
    (linode?.ipv4.some(isPrivateIP) ?? false);

  const values: LinodeCreateFormValues = {
    backup_id: params.backupID ? Number(params.backupID) : undefined,
    backups_enabled: linode?.backups.enabled ?? true,
    firewall_id:
      firewallSettings && firewallSettings.default_firewall_ids.linode
        ? firewallSettings.default_firewall_ids.linode
        : undefined,
    image: getDefaultImageId(createType, params),
    interface_generation: interfaceGeneration,
    interfaces: defaultInterfaces,
    linode,
    linodeInterfaces: [getDefaultInterfacePayload('public', firewallSettings)],
    maintenance_policy: defaultMaintenancePolicy,
    private_ip: privateIp,
    region: linode ? linode.region : '',
    stackscript_data: stackscript?.user_defined_fields
      ? getDefaultUDFData(stackscript.user_defined_fields)
      : undefined,
    stackscript_id: stackscriptId ? Number(stackscriptId) : undefined,
    type: linode?.type ? linode.type : '',
  };

  try {
    values.label = await getGeneratedLinodeLabel({
      queryClient,
      tab: createType,
      values,
    });
  } catch (error) {
    enqueueSnackbar('Unable to generate a Linode label.', { variant: 'error' });
  }

  return values;
};

const getDefaultImageId = (
  createType: LinodeCreateType,
  params: LinodeCreateSearchParams
) => {
  // You can't have an Image selected when deploying from a backup.
  if (createType === 'Backups') {
    return null;
  }

  // Always default debian for the OS tab.
  if (!createType || createType === 'OS') {
    return DEFAULT_OS;
  }

  // If the user is deep linked to the Images tab with a preselected image,
  // default to it.
  if (createType === 'Images' && params.imageID) {
    return params.imageID;
  }

  return null;
};

interface GeneratedLinodeLabelOptions {
  queryClient: QueryClient;
  tab: LinodeCreateType | undefined;
  values: LinodeCreateFormValues;
}

export const getGeneratedLinodeLabel = async (
  options: GeneratedLinodeLabelOptions
) => {
  const { queryClient, tab, values } = options;

  if (tab === 'OS') {
    const generatedLabelParts: string[] = [];
    if (values.image) {
      const image = await queryClient.ensureQueryData(
        imageQueries.image(values.image)
      );
      if (image.vendor) {
        generatedLabelParts.push(image.vendor.toLowerCase());
      }
    }
    if (values.region) {
      generatedLabelParts.push(values.region);
    }
    return getLinodeLabelFromLabelParts(generatedLabelParts);
  }

  if (tab === 'Images') {
    const generatedLabelParts: string[] = [];
    if (values.image) {
      const image = await queryClient.ensureQueryData(
        imageQueries.image(values.image)
      );
      generatedLabelParts.push(image.label);
    }
    if (values.region) {
      generatedLabelParts.push(values.region);
    }
    return getLinodeLabelFromLabelParts(generatedLabelParts);
  }

  if (tab === 'StackScripts' || tab === 'One-Click') {
    const generatedLabelParts: string[] = [];
    if (values.stackscript_id) {
      const stackscript = await queryClient.ensureQueryData(
        stackscriptQueries.stackscript(values.stackscript_id)
      );
      generatedLabelParts.push(stackscript.label.toLowerCase());
    }
    if (values.region) {
      generatedLabelParts.push(values.region);
    }
    return getLinodeLabelFromLabelParts(generatedLabelParts);
  }

  if (tab === 'Backups') {
    const generatedLabelParts: string[] = [];
    if (values.linode) {
      generatedLabelParts.push(values.linode.label);
    }
    generatedLabelParts.push('backup');
    return getLinodeLabelFromLabelParts(generatedLabelParts);
  }

  if (tab === 'Clone Linode') {
    const generatedLabelParts: string[] = [];
    if (values.linode) {
      generatedLabelParts.push(values.linode.label);
    }
    generatedLabelParts.push('clone');
    return getLinodeLabelFromLabelParts(generatedLabelParts);
  }

  return '';
};

export const getIsValidLinodeLabelCharacter = (char: string) => {
  return /^[0-9a-zA-Z]$/.test(char);
};

/**
 * Given an array of strings, this function joins them together by
 * "-" and ensures that the generated label is <= 64 characters.
 *
 * @param parts an array of strings that will be joined together by a "-"
 * @returns a generated Linode label that is <= 64 characters
 */
export const getLinodeLabelFromLabelParts = (parts: string[]) => {
  const numberOfSeperaterDashes = parts.length - 1;
  const maxSizeOfEachPart = Math.floor(
    (64 - numberOfSeperaterDashes) / parts.length
  );
  let label = '';

  for (const part of parts) {
    for (let i = 0; i < Math.min(part.length, maxSizeOfEachPart); i++) {
      if (
        getIsValidLinodeLabelCharacter(part[i]) ||
        (part[i] === '-' && label[label.length - 1] !== '-') ||
        (part[i] === '.' && label[label.length - 1] !== '.') ||
        (part[i] === '_' && label[label.length - 1] !== '_')
      ) {
        label += part[i];
      } else if (part[i] === ' ' && label[label.length - 1] !== '-') {
        label += '-';
      }
    }
    if (part !== parts[parts.length - 1]) {
      label += '-';
    }
  }

  return label;
};

interface LinodeCreateAnalyticsEventOptions {
  queryClient: QueryClient;
  secureVMNoticesEnabled: boolean;
  type: LinodeCreateType;
  values: LinodeCreateFormValues;
}

/**
 * Captures a custom analytics event when a Linode is created.
 */
export const captureLinodeCreateAnalyticsEvent = async (
  options: LinodeCreateAnalyticsEventOptions
) => {
  const { queryClient, secureVMNoticesEnabled, type, values } = options;

  const secureVMCompliant = secureVMNoticesEnabled
    ? isNotNullOrUndefined(values.firewall_id)
    : undefined;

  if (type === 'Backups' && values.backup_id) {
    sendCreateLinodeEvent('backup', String(values.backup_id), {
      secureVMCompliant,
    });
  }

  if (type === 'Clone Linode' && values.linode) {
    const linodeId = values.linode.id;

    const linode = await queryClient.ensureQueryData(
      linodeQueries.linode(linodeId)
    );

    sendCreateLinodeEvent('clone', values.type, {
      isLinodePoweredOff: linode.status === 'offline',
      secureVMCompliant,
    });
  }

  if (type === 'OS' || type === 'Images') {
    sendCreateLinodeEvent('image', values.image ?? undefined, {
      secureVMCompliant,
    });
  }

  if (type === 'StackScripts' && values.stackscript_id) {
    const stackscript = await queryClient.ensureQueryData(
      stackscriptQueries.stackscript(values.stackscript_id)
    );
    sendCreateLinodeEvent('stackscript', stackscript.label, {
      secureVMCompliant,
    });
  }

  if (type === 'One-Click' && values.stackscript_id) {
    const stackscript = await queryClient.ensureQueryData(
      stackscriptQueries.stackscript(values.stackscript_id)
    );
    sendCreateLinodeEvent('one-click', stackscript.label, {
      secureVMCompliant,
    });
  }
};

/**
 * Custom hook to send a Adobe Analytics form error event with error messages in the Linode Create flow.
 */
export const useHandleLinodeCreateAnalyticsFormError = (
  createType: LinodeCreateType
) => {
  const handleLinodeCreateAnalyticsFormError = useCallback(
    (errors: FieldErrors<LinodeCreateFormValues>) => {
      let errorString = '';

      if (!errors) {
        return;
      }

      if (errors.region) {
        errorString += errors.region.message;
      }
      if (errors.type) {
        errorString += `${errorString.length > 0 ? `|` : ''}${
          errors.type.message
        }`;
      }
      if (errors.root_pass) {
        errorString += `${errorString.length > 0 ? `|` : ''}${
          errors.root_pass.message
        }`;
      }
      if (errors.root) {
        errorString += `${errorString.length > 0 ? `|` : ''}${
          errors.root.message
        }`;
      }

      sendLinodeCreateFormErrorEvent(errorString, createType);
    },
    [createType]
  );

  return { handleLinodeCreateAnalyticsFormError };
};

export const getDefaultInterfaceGenerationFromAccountSetting = (
  accountSetting: AccountSettings['interfaces_for_new_linodes']
): InterfaceGenerationType | undefined => {
  if (
    accountSetting === 'linode_only' ||
    accountSetting === 'linode_default_but_legacy_config_allowed' ||
    accountSetting === 'legacy_config_default_but_linode_allowed'
  ) {
    // Default selection is to the Linode interface to encourage new customer accounts to adopt it safely when using Cloud Manager.
    return 'linode';
  }
  if (accountSetting === 'legacy_config_only') {
    return 'legacy_config';
  }
  return undefined;
};

/**
 * getDoesEmployeeNeedToAssignFirewall
 *
 * @returns
 * `true` if an internal Akamai employee should be creating their Linode
 * with a Firewall given the current network Configuration.
 *
 * `false` if the user has satisified the Firewall requirment or
 * their network configuration does not require a Firewall.
 */
export const getDoesEmployeeNeedToAssignFirewall = (
  legacyFirewallId: LinodeCreateFormValues['firewall_id'],
  linodeInterfaces: LinodeCreateFormValues['linodeInterfaces'],
  interfaceGeneration: LinodeCreateFormValues['interface_generation']
) => {
  if (interfaceGeneration === 'linode') {
    // VLAN Linode interfaces do not support Firewalls, so we don't consider them.
    const interfacesThatMayHaveInternetConnectivity = linodeInterfaces.filter(
      (i) => i.purpose !== 'vlan'
    );

    return !interfacesThatMayHaveInternetConnectivity.every(
      (i) => i.firewall_id
    );
  }

  return !legacyFirewallId;
};
