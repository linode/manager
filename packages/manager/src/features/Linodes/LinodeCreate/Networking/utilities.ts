import { omitProps } from '@linode/ui';

import type {
  APIError,
  CreateLinodeInterfacePayload,
  FirewallSettings,
  InterfacePayload,
  InterfacePurpose,
} from '@linode/api-v4';

/**
 * Extend the API's new interface type with a vpc_id so that state management is easier for us
 * The new endpoint only uses subnet_id and I guess it derives the VPC from that?
 */
interface VPC extends NonNullable<CreateLinodeInterfacePayload['vpc']> {
  vpc_id: number;
}

/**
 * RDMA plans additionally require a VPC/subnet selection for their RDMA network
 * connection, tracked separately from the primary (Public/VPC/VLAN) interface above.
 */
export interface RDMAVPCInterface {
  auto_assign_ipv4: boolean;
  /**
   * Number of RDMA interfaces required by the selected plan (mirrors the plan's `gpus` count).
   */
  gpu_count: number;
  /**
   * One entry per RDMA interface; `null` means auto-assign for that interface.
   */
  ipv4_addresses: (null | string)[];
  subnet_id: number;
  vpc_id: number;
}

/**
 * We extend the new `CreateLinodeInterfacePayload` to add extra state we need to track.
 * `rdma_vpc` is omitted from the base type and redeclared below: the API's `rdma_vpc`
 * describes a single interface's VPC connection, but the LinodeCreate form tracks the
 * aggregate RDMA VPC/subnet selection shared across every generated RDMA interface, plus
 * per-interface custom IPv4 overrides (see `RDMAVPCInterface`).
 *
 * Other features (e.g. adding a single interface to an existing Linode) reuse the helpers
 * below with the API's own `rdma_vpc` shape instead, hence the generic `TRdmaVpc`.
 */
export interface LinodeCreateInterface extends CreateLinodeInterfacePayload {
  purpose: InterfacePurpose;
  rdma_vpc?: null | RDMAVPCInterface;
  vpc: null | VPC;
}

export interface CreateRDMALinodeInterfacePayload {
  firewall_id: number;
  rdma_vpc: NonNullable<CreateLinodeInterfacePayload['rdma_vpc']>;
}

/**
 * Because the new Linode Create Networking UI only allows one interface to be configured,
 * we will use a single `CreateLinodeInterfacePayload` to hold all of our state. Then, we will use
 * this function to mutate the `CreateLinodeInterfacePayload` so that only the desired values
 * are kept for the selected interface type (Public, VPC, VLAN).
 */
export const getCleanedLinodeInterfaceValues = (
  networkInterface: LinodeCreateInterface
): LinodeCreateInterface => {
  const cleanedInterface = { ...networkInterface };

  for (const key of ['public', 'vlan', 'vpc', 'rdma_vpc'] as const) {
    if (key !== networkInterface.purpose) {
      cleanedInterface[key] = null;
    }
  }

  return cleanedInterface;
};

/**
 * Builds one RDMA VPC interface payload per RDMA interface required by the selected
 * plan (`rdma_vpc.gpu_count`), each attached to the same RDMA VPC subnet. Returns an
 * empty array when no RDMA VPC/subnet has been selected.
 *
 * Unlike a regular interface, `default_route`, `public`, and `vlan` are always
 * nulled out, and `rdma_vpc` identifies the RDMA VPC/subnet.
 */
export const getRDMAVPCInterfacePayload = (
  rdmaVpc: null | RDMAVPCInterface | undefined
): CreateLinodeInterfacePayload[] => {
  const {
    auto_assign_ipv4: autoAssignIpv4,
    gpu_count: gpuCount,
    ipv4_addresses: ipv4Addresses,
    subnet_id: subnetId,
    vpc_id: vpcId,
  } = rdmaVpc ?? {};

  if (!vpcId || !subnetId || !gpuCount) {
    return [];
  }

  return Array.from({ length: gpuCount }, (_, i) => ({
    default_route: null,
    public: null,
    purpose: null,
    firewall_id: -1,
    rdma_vpc: {
      ipv4: {
        addresses: [
          {
            // Auto-assign overrides any per-interface address entered while it was unchecked.
            // Otherwise falls back to 'auto' for both `null` (auto-assign) and `''`
            // (field cleared by the user but never given a new value).
            address:
              autoAssignIpv4 !== false ? 'auto' : ipv4Addresses?.[i] || 'auto',
          },
        ],
      },
      subnet_id: subnetId,
    },
    vpc: null,
    vlan: null,
  }));
};

/**
 * Intended to be used right before sending a paylaod to the API (but after client side validation)
 * Cleans the given LinodeCreateInterface, turning it into a valid CreateLinodeInterfacePayload object via:
 * - Removes the 'purpose' field
 * - if the interface is a VPC interface, removes the 'vpc_id' field
 */
export const getLinodeInterfacePayload = (
  networkInterface: LinodeCreateInterface
): CreateLinodeInterfacePayload => {
  // ensure only one interface type is present
  const cleanedValues = getCleanedLinodeInterfaceValues(networkInterface);

  if (cleanedValues.vpc) {
    const vpcValues = omitProps(cleanedValues.vpc, ['vpc_id']);
    return {
      ...omitProps(cleanedValues, ['purpose', 'rdma_vpc']),
      vpc: vpcValues,
    };
  }

  // The API errors saying address is invalid if we pass an empty string.
  // Therefore, we will transform an empty string to `null`.
  // Ideally we should try putting this at the validation level if we can in the future.
  if (cleanedValues.vlan?.ipam_address === '') {
    cleanedValues.vlan.ipam_address = null;
  }

  if (cleanedValues.public) {
    const firstAddress = cleanedValues.public.ipv4?.addresses?.[0]?.address;
    const hasReservedIP = firstAddress && firstAddress !== 'auto';

    if (!hasReservedIP) {
      delete cleanedValues.public.ipv4;
    }

    return {
      ...omitProps(cleanedValues, ['purpose', 'rdma_vpc']),
    };
  }

  return omitProps(cleanedValues, ['purpose', 'rdma_vpc']);
};

/**
 * The UX for new Interface requires us to enable the user to toggle between Legacy and New Interfaces.
 * To make this possible, we will make our form's state be in the shape of `LinodeCreateInterface` and
 * we will convert these new interfaces to legacy interface onSubmit.
 */
export const getLegacyInterfaceFromLinodeInterface = (
  linodeInterface: LinodeCreateInterface,
  isDualStackEnabled: boolean = false
): InterfacePayload => {
  const purpose = linodeInterface.purpose;

  if (purpose === 'vlan') {
    return {
      ipam_address: linodeInterface.vlan?.ipam_address,
      label: linodeInterface.vlan?.vlan_label,
      purpose,
    };
  }

  if (purpose === 'vpc') {
    // New interfaces use "auto" to auto-assign a 1:1 NAT address, but legacy uses "any".
    const nat =
      linodeInterface.vpc?.ipv4?.addresses?.[0].nat_1_1_address === 'auto'
        ? 'any'
        : linodeInterface.vpc?.ipv4?.addresses?.[0].nat_1_1_address;

    // New interfaces use "auto" to auto-assign a VPC IPv4, but legacy will auto-assign with `null`.
    const vpcIPv4 =
      linodeInterface.vpc?.ipv4?.addresses?.[0].address === 'auto'
        ? null
        : linodeInterface.vpc?.ipv4?.addresses?.[0].address;

    const vpcIPv6 =
      linodeInterface.vpc?.ipv6?.slaac?.[0]?.range === 'auto'
        ? null
        : linodeInterface.vpc?.ipv6?.slaac?.[0]?.range;

    const allowPublicIPv6Access = linodeInterface.vpc?.ipv6?.is_public;

    return {
      ip_ranges: linodeInterface.vpc?.ipv4?.ranges?.map(({ range }) => range),
      ipv4: {
        nat_1_1: nat,
        vpc: vpcIPv4,
      },
      ipv6: isDualStackEnabled
        ? {
            is_public: allowPublicIPv6Access,
            slaac: vpcIPv6 ? [{ range: vpcIPv6 }] : [],
            ranges: linodeInterface.vpc?.ipv6?.ranges ?? [],
          }
        : undefined,
      purpose,
      subnet_id: linodeInterface.vpc?.subnet_id,
      vpc_id: linodeInterface.vpc?.vpc_id,
    };
  }

  return { purpose: 'public' };
};

/**
 * RDMA plan ids contain a `-rdma-` segment (e.g. `g3-gpu-rtxpro6000-blackwell-rdma-8`).
 */
export const isRDMAPlan = (planId: null | string | undefined): boolean =>
  Boolean(planId?.includes('-rdma-'));

const legacyFieldToNewFieldMap = {
  '].ip_ranges': '].vpc.ipv4.ranges',
  '].ipv4.nat_1_1': '].vpc.ipv4.addresses.0.nat_1_1_address',
  '].ipv4.vpc': '].vpc.ipv4.addresses.0.address',
  '].label': '].vlan.vlan_lanel',
  '].subnet_id': '].vpc.subnet_id',
  '].ipam_address': '].vlan.ipam_address',
};

/**
 * Our form's state stores interfaces in the new "Linode Interfaces" shape.
 * If the user selects legacy interfaces, we tranform the new interface into legacy interfaces.
 *
 * If the user selects legacy interfaces and the API returns API errors in the shape of legacy interface,
 * we need to map the errors to the new Linode Interfaces shape so they surface correctly in the UI.
 */
export const transformLegacyInterfaceErrorsToLinodeInterfaceErrors = (
  errors: APIError[]
) => {
  for (const error of errors) {
    for (const key in legacyFieldToNewFieldMap) {
      if (error.field && error.field.match(/ip_ranges\[(\d+)\]/)) {
        // Handle the more complex case where:
        // `interfaces[0].ip_ranges[1]` should map to `linodeInterfaces.0.vpc.ipv4.ranges.1.range`
        error.field = error.field.replace(
          /ip_ranges\[(\d+)\]/,
          'vpc.ipv4.ranges.$1.range'
        );
      }
      if (error.field && error.field.includes(key)) {
        error.field = error.field.replace(
          key,
          legacyFieldToNewFieldMap[key as keyof typeof legacyFieldToNewFieldMap]
        );
      }
      if (error.field && error.field.startsWith('interfaces')) {
        error.field = error.field.replace('interfaces', 'linodeInterfaces');
      }
    }
  }
  return errors;
};

export const getDefaultInterfacePayload = (
  purpose: InterfacePurpose,
  firewallSettings: FirewallSettings | null | undefined
): LinodeCreateInterface => {
  return {
    default_route: null,
    firewall_id: getDefaultFirewallForInterfacePurpose(
      purpose,
      firewallSettings
    ),
    public: {},
    purpose: 'public',
    rdma_vpc: {
      ipv4: { addresses: [{ address: 'auto' }] },
      // @ts-expect-error the user must select this (I can't find a way to make these types partial)
      subnet_id: null,
      // @ts-expect-error the user must select this (I can't find a way to make these types partial)
      vpc_id: null,
    },
    vlan: null,
    vpc: {
      ipv4: { addresses: [{ address: 'auto', nat_1_1_address: null }] },
      // @ts-expect-error the user must select this (I can't find a way to make these types partial)
      subnet_id: null,
      // @ts-expect-error the user must select this (I can't find a way to make these types partial)
      vpc_id: null,
    },
  };
};

export const getDefaultFirewallForInterfacePurpose = (
  purpose: InterfacePurpose,
  firewallSettings: FirewallSettings | null | undefined
) => {
  if (!firewallSettings) {
    return null;
  }

  if (purpose === 'public') {
    return firewallSettings.default_firewall_ids?.public_interface;
  }

  if (purpose === 'vpc') {
    return firewallSettings.default_firewall_ids?.vpc_interface;
  }

  return null;
};
