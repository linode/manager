import { getRegionCountryGroup, isEURegion } from '@akamai/compute-ui-core/api';
import { yupResolver } from '@hookform/resolvers/yup';
import { accountQueries, regionQueries } from '@linode/queries';
import ipaddr from 'ipaddr.js';
import type { FieldErrors, Resolver } from 'react-hook-form';

import {
  getCleanedLinodeInterfaceValues,
  isRDMAPlan,
} from './Networking/utilities';
import {
  CreateLinodeFromBackupSchema,
  CreateLinodeFromMarketplaceAppSchema,
  CreateLinodeFromStackScriptSchema,
  CreateLinodeSchema,
  withRootPassOptional,
  withRootPassRequired,
} from './schemas';
import { getDoesEmployeeNeedToAssignFirewall } from './utilities';

import type {
  LinodeCreateFormContext,
  LinodeCreateFormValues,
} from './utilities';
import type { LinodeCreateType } from '@akamai/compute-ui-core/api';
import type { QueryClient } from '@tanstack/react-query';

export const getLinodeCreateResolver = (
  tab: LinodeCreateType | undefined,
  queryClient: QueryClient
): Resolver<LinodeCreateFormValues, LinodeCreateFormContext> => {
  return async (rawValues, context, options) => {
    const linodeCreateSchemas = linodeCreateResolvers(
      context?.isPasswordLessLinodesEnabled ?? false
    );
    const schema = linodeCreateSchemas[tab ?? 'OS'];
    const values = structuredClone(rawValues);

    // Because `interfaces` are so complex, we need to perform some transformations before
    // we even try to validate them with our vaidation schema.
    values.interfaces = [];
    values.linodeInterfaces = values.linodeInterfaces
      .map(getCleanedLinodeInterfaceValues)
      .map((linodeInterface) => ({
        ...linodeInterface,
        // `rdma_vpc` here is our aggregate UI-only state (gpu_count, ipv4_addresses, etc.),
        // not the API's per-interface shape the validation schema expects, so it must be
        // excluded from schema validation. The actual RDMA interfaces are built separately
        // by `getRDMAVPCInterfacePayload` when constructing the submit payload.
        rdma_vpc: null,
      }));
    if (
      values.interface_generation === 'legacy_config' ||
      tab === 'Clone Linode'
    ) {
      // firewall_id is required in the form under interfaces object when using linode interfaces, but not when using legacy interfaces.
      // If the user selects legacy interfaces, we set firewall_id to -1 to bypass the firewall requirement in the validation schema.
      values.linodeInterfaces.forEach((linodeInterface) => {
        linodeInterface.firewall_id = -1;
      });
    } else {
      values.firewall_id = -1;
    }

    if (!values.placement_group?.id) {
      values.placement_group = undefined;
    }

    if (!values.metadata?.user_data) {
      values.metadata = undefined;
    }

    // For the Clone Linode flow, we need not send firewall_id in the payload as API will take care of assigning the firewall_id based on the source Linode's configuration.
    if (tab === 'Clone Linode' && !values.firewall_id) {
      // The Clone Linode flow does not have the firewall_id field under interfaces object, so we set firewall_id to -1 to bypass the firewall requirement in the validation schema.
      values.firewall_id = -1;
    }

    const { errors } = await yupResolver(
      schema,
      {},
      { mode: 'async', raw: true }
    )(values, context, options);

    if (tab === 'Clone Linode' && !values.linode) {
      (errors as FieldErrors<LinodeCreateFormValues>)['linode'] = {
        message: 'You must select a Linode to clone from.',
        type: 'validate',
      };
    }

    const regions = await queryClient.ensureQueryData(regionQueries.regions);
    const selectedRegion = regions.find((r) => r.id === values.region);

    const hasSelectedAnEURegion = isEURegion(
      getRegionCountryGroup(selectedRegion)
    );

    if (hasSelectedAnEURegion && !context?.profile?.restricted) {
      const agreements = await queryClient.ensureQueryData(
        accountQueries.agreements
      );

      const hasSignedEUAgreement = agreements.eu_model;

      if (!hasSignedEUAgreement && !values.hasSignedEUAgreement) {
        (errors as FieldErrors<LinodeCreateFormValues>)[
          'hasSignedEUAgreement'
        ] = {
          message:
            'You must agree to the EU agreement to deploy to this region.',
          type: 'validate',
        };
      }
    }

    // If
    // - we're dealing with an employee account
    // - and the employee did not bypass/override the Firewall warning
    // - and their networking configuration "requires" a firewall
    if (
      context?.secureVMNoticesEnabled &&
      !values.firewallOverride &&
      getDoesEmployeeNeedToAssignFirewall(
        values.firewall_id,
        values.linodeInterfaces,
        values.interface_generation
      )
    ) {
      (errors as FieldErrors<LinodeCreateFormValues>)['firewallOverride'] = {
        // This message does not get surfaced, but triggers an error so that FirewallAuthorization.tsx renders
        message: 'You must select a Firewall or bypass the Firewall policy.',
        type: 'validate',
      };
    }

    // Validate reserved IP selection:
    // An empty addresses array means the user chose "Reserved" mode but didn't select an IP.
    // (Auto mode uses the sentinel value [{ address: 'auto' }], so it won't be empty.)
    if (context?.isReserveIpEnabled && values.linodeInterfaces) {
      for (let i = 0; i < values.linodeInterfaces.length; i++) {
        const linodeInterface = values.linodeInterfaces[i];
        const addresses = linodeInterface.public?.ipv4?.addresses;

        if (
          linodeInterface.purpose === 'public' &&
          Array.isArray(addresses) &&
          addresses.length === 0
        ) {
          const typedErrors = errors as FieldErrors<LinodeCreateFormValues>;

          typedErrors.linodeInterfaces = {
            ...typedErrors.linodeInterfaces,
            [i]: {
              public: {
                ipv4: {
                  addresses: {
                    message: 'Please select a reserved IP address.',
                    type: 'validate',
                  },
                },
              },
            },
          };
        }
      }
    }

    // The RDMA VPC panel (see `RDMAVPC.tsx`) is only rendered for RDMA plans when the
    // Networking UI is shown (i.e. not the Clone Linode flow, which hides `<Networking />`
    // entirely) and the GPU RDMA plan feature flag is enabled. Its `rdma_vpc` state is
    // excluded from schema validation above (it's nulled out for schema purposes), so it
    // must be validated manually here, and only when the panel is actually rendered.
    if (
      context?.isGpuRdmaPlanEnabled &&
      tab !== 'Clone Linode' &&
      isRDMAPlan(rawValues.type) &&
      rawValues.linodeInterfaces
    ) {
      for (let i = 0; i < rawValues.linodeInterfaces.length; i++) {
        const rdmaVpc = rawValues.linodeInterfaces[i].rdma_vpc;

        // The per-interface IPv4 fields only render, and are only required, when
        // auto-assign is unchecked.
        const ipv4AddressErrors: Record<
          number,
          { message: string; type: string }
        > = {};

        if (rdmaVpc?.auto_assign_ipv4 === false) {
          for (let j = 0; j < (rdmaVpc.gpu_count ?? 0); j++) {
            const address = rdmaVpc.ipv4_addresses?.[j];

            if (address === '') {
              ipv4AddressErrors[j] = {
                message: 'Select Auto-assign or enter a custom IPv4 address.',
                type: 'validate',
              };
            } else if (address && !ipaddr.IPv4.isValid(address)) {
              ipv4AddressErrors[j] = {
                message: 'Must be a valid IPv4 address, e.g. 192.168.2.0',
                type: 'validate',
              };
            }
          }
        }

        const hasIpv4Errors = Object.keys(ipv4AddressErrors).length > 0;

        if (!rdmaVpc?.vpc_id || !rdmaVpc?.subnet_id || hasIpv4Errors) {
          const typedErrors = errors as FieldErrors<LinodeCreateFormValues>;

          typedErrors.linodeInterfaces = {
            ...typedErrors.linodeInterfaces,
            [i]: {
              ...typedErrors.linodeInterfaces?.[i],
              rdma_vpc: {
                ...(!rdmaVpc?.vpc_id && {
                  vpc_id: {
                    message: 'RDMA VPC is required.',
                    type: 'validate',
                  },
                }),
                ...(!rdmaVpc?.subnet_id && {
                  subnet_id: {
                    message: 'Subnet is required.',
                    type: 'validate',
                  },
                }),
                ...(hasIpv4Errors && { ipv4_addresses: ipv4AddressErrors }),
              },
            },
          };
        }
      }
    }

    if (errors) {
      return { errors, values: rawValues };
    }

    return { errors: {}, values: rawValues };
  };
};

// This function returns the appropriate validation schema based on whether or not passwordLess Linodes are enabled. If passwordLess Linodes are enabled, then the root_pass field is optional. If passwordLess Linodes are not enabled, then the root_pass field is required.
// Creating Linodes from Backups and Cloning Linodes do not require a root password, so they are unaffected by the passwordLess Linodes feature and their schemas remain the same regardless of whether or not passwordLess Linodes are enabled.
export const linodeCreateResolvers = (
  isPasswordLessLinodesEnabled: boolean
) => {
  if (!isPasswordLessLinodesEnabled) {
    return {
      Backups: CreateLinodeFromBackupSchema,
      'Clone Linode': CreateLinodeSchema,
      Images: withRootPassRequired(CreateLinodeSchema),
      OS: withRootPassRequired(CreateLinodeSchema),
      'One-Click': withRootPassRequired(CreateLinodeFromMarketplaceAppSchema),
      StackScripts: withRootPassRequired(CreateLinodeFromStackScriptSchema),
    };
  }

  return {
    Backups: CreateLinodeFromBackupSchema,
    'Clone Linode': CreateLinodeSchema,
    Images: withRootPassOptional(CreateLinodeSchema),
    OS: withRootPassOptional(CreateLinodeSchema),
    'One-Click': withRootPassOptional(CreateLinodeFromMarketplaceAppSchema),
    StackScripts: withRootPassOptional(CreateLinodeFromStackScriptSchema),
  };
};
