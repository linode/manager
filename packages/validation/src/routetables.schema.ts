import ipaddr from 'ipaddr.js';
import { boolean, mixed, number, object, string } from 'yup';

const LABEL_MESSAGE = 'Label must be between 1 and 64 characters.';
const LABEL_REQUIRED = 'Label is required.';
const LABEL_REQUIREMENTS =
  'Label must include only ASCII letters, numbers, and dashes.';
const LABEL_DOUBLE_DASH = 'Label must not contain two dashes in a row.';

const DESCRIPTION_MESSAGE = 'Description must be 255 characters or less.';

const DESTINATION_REQUIRED = 'Destination is required.';
const DESTINATION_INVALID =
  'Destination must be a valid IPv4 or IPv6 CIDR (e.g., 10.0.0.0/8).';
const DESTINATION_NOT_CANONICAL =
  'Destination must be a network address with no host bits set (e.g., 10.0.0.0/8).';
const DESTINATION_LOCAL_PREFIX = (prefix: string) =>
  `Destination overlaps the VPC top-level prefix (${prefix}). Custom routes must point to an address outside the VPC.`;
const DESTINATION_RESERVED_RANGE = (range: string) =>
  `Destination is within a reserved system range (${range}) and cannot be routed.`;
const DESTINATION_IPV6_NOT_ALLOWED = (ranges: string[]) =>
  `IPv6 destination must be within one of: ${ranges.join(', ')}.`;
const DESTINATION_IPV6_UNSUPPORTED =
  "IPv6 destinations aren't accepted in this VPC.";

const NEXTHOP_TYPE_REQUIRED = 'Nexthop type is required.';
const NEXTHOP_TYPE_INVALID =
  'Nexthop type must be one of interface_id, vpn_gateway_id, blackhole, or internet_gateway.';
const NEXTHOP_REQUIRED = 'Nexthop is required for this nexthop type.';
const NEXTHOP_MUST_BE_EMPTY =
  'Nexthop must be empty for blackhole and internet_gateway routes.';
const PROTECTED_BLACKHOLE = 'Blackhole routes cannot be protected.';

export const CREATABLE_NEXTHOP_TYPES = [
  'blackhole',
  'interface_id',
  'internet_gateway',
  'vpn_gateway_id',
] as const;

export const NEXTHOP_TYPES = [...CREATABLE_NEXTHOP_TYPES, 'local'] as const;

export const NEXTHOP_TYPES_REQUIRING_NEXTHOP = [
  'interface_id',
  'vpn_gateway_id',
];

export const NEXTHOP_TYPES_WITHOUT_NEXTHOP = ['blackhole', 'internet_gateway'];

/* eslint-disable sonarjs/no-hardcoded-ip */
/**
 * Custom route destinations can't equal or be a subnet of these ranges.
 */
const RESERVED_DESTINATION_RANGES = [
  // Self-identification ("this network") and broadcast
  '0.0.0.0/8',
  // IPv4 loopback
  '127.0.0.0/8',
  // IPv4 link-local, including the metadata proxy
  '169.254.0.0/16',
  // Limited IPv4 broadcast
  '255.255.255.255/32',
  // IPv6 metadata proxy, blocked even though it's inside the ULA space
  'fd00:a9fe:a9fe::1/128',
];

/**
 * IPv6 custom route destinations must be within one of these ranges.
 */
const ALLOWED_IPV6_DESTINATION_RANGES = [
  '2000::/3',
  'fc00::/7',
  '64:ff9b::/96',
  '64:ff9b:1::/48',
];
/* eslint-enable sonarjs/no-hardcoded-ip */

// ipaddr.js accepts abbreviated and unusual IPv4 addresses,
// so enforce strict decimal CIDR syntax before parsing.
const parseCIDR = (value: string) => {
  const cidr = value.trim();
  const parts = cidr.split('/');

  if (parts.length !== 2) {
    return undefined;
  }

  const [address, prefix] = parts;
  if (!/^\d+$/.test(prefix)) {
    return undefined;
  }

  if (ipaddr.IPv4.isValidFourPartDecimal(address)) {
    const prefixLength = Number(prefix);
    if (prefixLength > 32) {
      return undefined;
    }
  } else if (ipaddr.IPv6.isValid(address)) {
    const prefixLength = Number(prefix);
    if (prefixLength > 128) {
      return undefined;
    }
  } else {
    return undefined;
  }

  try {
    return ipaddr.parseCIDR(cidr);
  } catch {
    return undefined;
  }
};

const isCanonicalCIDR = (value: string) => {
  const parsed = parseCIDR(value);
  if (!parsed) {
    return false;
  }
  const [address] = parsed;
  const network =
    address.kind() === 'ipv4'
      ? ipaddr.IPv4.networkAddressFromCIDR(value.trim())
      : ipaddr.IPv6.networkAddressFromCIDR(value.trim());
  return network.toString() === address.toString();
};

/**
 * Whether `inner` is equal to or a subnet of `outer`.
 */
export const isCIDRContainedIn = (inner: string, outer: string) => {
  const parsedInner = parseCIDR(inner);
  const parsedOuter = parseCIDR(outer);
  if (
    !parsedInner ||
    !parsedOuter ||
    parsedInner[0].kind() !== parsedOuter[0].kind()
  ) {
    return false;
  }
  // Mixed IPv4/IPv6 typing is ruled out by the kind() check above.
  const [innerAddress, innerLength] = parsedInner as [ipaddr.IPv4, number];
  const [outerAddress, outerLength] = parsedOuter as [ipaddr.IPv4, number];
  return (
    innerLength >= outerLength && innerAddress.match(outerAddress, outerLength)
  );
};

const routeLabelValidation = string()
  .min(1, LABEL_MESSAGE)
  .max(64, LABEL_MESSAGE)
  .matches(/^[a-zA-Z0-9-]*$/, LABEL_REQUIREMENTS)
  .test('no-double-dash', LABEL_DOUBLE_DASH, (value) => !value?.includes('--'));

// Optional fields are only validated when provided, so the same rules work for POST and PUT.
const destinationValidation = string()
  .test('valid-cidr', DESTINATION_INVALID, (value) =>
    value === undefined ? true : Boolean(parseCIDR(value)),
  )
  .test('canonical-cidr', DESTINATION_NOT_CANONICAL, (value) =>
    value === undefined || !parseCIDR(value) ? true : isCanonicalCIDR(value),
  );

const nexthopValidation = number()
  .integer()
  .nullable()
  .when('nexthop_type', {
    is: (type: string | undefined) =>
      NEXTHOP_TYPES_REQUIRING_NEXTHOP.includes(type ?? ''),
    then: (schema) => schema.required(NEXTHOP_REQUIRED),
  })
  .when('nexthop_type', {
    is: (type: string | undefined) =>
      NEXTHOP_TYPES_WITHOUT_NEXTHOP.includes(type ?? ''),
    then: (schema) =>
      schema.test(
        'nexthop-empty',
        NEXTHOP_MUST_BE_EMPTY,
        (value) => value === null || value === undefined,
      ),
  });

const protectedValidation = boolean().when('nexthop_type', {
  is: 'blackhole',
  then: (schema) =>
    schema.test(
      'not-protected',
      PROTECTED_BLACKHOLE,
      (value) => value !== true,
    ),
});

export const createRouteSchema = object({
  description: string().max(255, DESCRIPTION_MESSAGE),
  destination: destinationValidation.required(DESTINATION_REQUIRED),
  label: routeLabelValidation.required(LABEL_REQUIRED),
  nexthop: nexthopValidation,
  nexthop_type: mixed<(typeof CREATABLE_NEXTHOP_TYPES)[number]>()
    .oneOf([...CREATABLE_NEXTHOP_TYPES], NEXTHOP_TYPE_INVALID)
    .required(NEXTHOP_TYPE_REQUIRED),
  protected: protectedValidation,
});

export const updateRouteSchema = object({
  description: string().max(255, DESCRIPTION_MESSAGE),
  destination: destinationValidation,
  label: routeLabelValidation,
  nexthop: nexthopValidation,
  // `local` is accepted only so unchanged values of platform-managed routes can be echoed back.
  nexthop_type: mixed<(typeof NEXTHOP_TYPES)[number]>().oneOf(
    [...NEXTHOP_TYPES],
    NEXTHOP_TYPE_INVALID,
  ),
  protected: protectedValidation,
});

interface CreateRouteFormSchemaOptions {
  /**
   * The VPC's top-level prefixes, which custom routes can't target.
   */
  localPrefixes: string[];
  supportsIPv6: boolean;
}

/**
 * Returns a validation error for destinations within VPC prefixes,
 * reserved ranges, or unsupported IPv6 destinations.
 */
const getDestinationRangeError = (
  destination: string,
  localPrefixes: string[],
  supportsIPv6: boolean,
) => {
  const isIPv6 = parseCIDR(destination)?.[0].kind() === 'ipv6';

  if (isIPv6 && !supportsIPv6) {
    return DESTINATION_IPV6_UNSUPPORTED;
  }

  const isWithin = (range: string) => isCIDRContainedIn(destination, range);

  const localPrefix = localPrefixes.find(isWithin);
  if (localPrefix) {
    return DESTINATION_LOCAL_PREFIX(localPrefix);
  }

  const reservedRange = RESERVED_DESTINATION_RANGES.find(isWithin);
  if (reservedRange) {
    return DESTINATION_RESERVED_RANGE(reservedRange);
  }

  if (isIPv6 && !ALLOWED_IPV6_DESTINATION_RANGES.some(isWithin)) {
    return DESTINATION_IPV6_NOT_ALLOWED(ALLOWED_IPV6_DESTINATION_RANGES);
  }

  return undefined;
};

/**
 * Extends createRouteSchema with VPC-specific destination validation.
 */
export const getCreateRouteFormSchema = ({
  localPrefixes,
  supportsIPv6,
}: CreateRouteFormSchemaOptions) =>
  createRouteSchema.shape({
    destination: destinationValidation
      // An empty field should report "required" rather than an invalid CIDR.
      .transform((value) => (value === '' ? undefined : value))
      .required(DESTINATION_REQUIRED)
      .test('destination-range', function (value) {
        const message =
          value && getDestinationRangeError(value, localPrefixes, supportsIPv6);

        return message ? this.createError({ message }) : true;
      }),
  });
