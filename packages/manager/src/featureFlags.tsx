import {
  FeatureFlagClient,
  launchDarklyProvider,
} from '@akamai/compute-ui-core/feature-flags';
import React from 'react';

import { LAUNCH_DARKLY_API_KEY } from './constants';

import type { OCA } from './features/OneClickApps/types';
import type { ChannelType, PriceObject, Region } from '@linode/api-v4';
import type {
  AlertStatusType,
  CloudPulseServiceType,
  TPAProvider,
} from '@linode/api-v4/lib/profile';
import type { NoticeVariant } from '@linode/ui';

// These flags should correspond with active features flags in LD

export interface TaxDetail {
  qi_registration?: string;
  tax_id: string;
  tax_ids?: Record<
    'B2B' | 'B2C',
    {
      tax_id: string;
      tax_name: string;
    }
  >;
  tax_info?: string;
  tax_name: string;
}

interface Taxes {
  country_tax?: TaxDetail;
  // If there is no date, assume the tax should be applied
  date?: string;
  provincial_tax_ids?: Record<string, TaxDetail>;
}

/**
 * @deprecated deprecated in favor of `Taxes` for Akamai Tax information
 */
interface TaxBanner {
  country_tax?: TaxDetail;
  date: string;
  provincial_tax_ids?: Record<string, TaxDetail>;
  tax_name: string;
}

interface TaxCollectionRegion {
  date?: string;
  name: string;
}

interface TaxCollectionBanner {
  action?: boolean;
  date: string;
  regions?: TaxCollectionRegion[];
}

interface BaseFeatureFlag {
  enabled: boolean;
}

interface LinodeInterfacesFlag extends BaseFeatureFlag {
  /**
   * Shows a Beta chip for UI elements related to Linode Interfaces
   */
  beta?: boolean;
  /**
   * Enables the Interface History Table
   */
  interface_history?: boolean;
  /**
   * Shows a New chip for UI elements related to Linode Interfaces
   */
  new?: boolean;
}

interface VMHostMaintenanceFlag extends BaseFeatureFlag {
  beta: boolean;
  hasQueue?: boolean;
  new: boolean;
}

interface BetaFeatureFlag extends BaseFeatureFlag {
  beta: boolean;
}

interface GeckoFeatureFlag extends BaseFeatureFlag {
  ga: boolean;
  la: boolean;
}

interface AclpFlag {
  /**
   * This property indicates whether the feature is in beta
   */
  beta: boolean;
  /**
   * This property indicates whether to bypass account capabilities check or not
   */
  bypassAccountCapabilities?: boolean;
  /**
   * This property indicates whether to show the "Download CSV" icon in the alert details page or not
   */
  enableCSVDownload?: boolean;

  /**
   * This property indicates whether to show custom tooltip in the charts or not
   */
  enableCustomTooltip?: boolean;

  /**
   * This property indicates whether the feature is enabled
   */
  enabled: boolean;

  /**
   * This property indicates whether to enable pdf download for charts
   */
  enablePDFDownload?: boolean;

  /**
   * This property indicates whether to enable zoom in charts or not
   */
  enableZoomInCharts?: boolean;

  /**
   * This property indicates for which unit, we need to humanize the values e.g., count, iops etc.,
   */
  humanizableUnits?: string[];

  /**
   * This property indicates whether to show the Inference Units cost banner in the Cost tab of the inference dashboard or not
   */
  inferenceUnitsCostBanner?: boolean;

  /**
   * This property indicates whether the feature is new or not
   */
  new?: boolean;

  /**
   * This property indicates whether to show widget dimension filters or not
   */
  showWidgetDimensionFilters?: boolean;

  /**
   * Enables CDS Select components in CloudPulse widget headers.
   */
  useCdsSelect?: boolean;
}

interface AclpFlagPerServiceType extends Pick<AclpFlag, 'beta' | 'enabled'> {
  /**
   * The optional default time duration preset for the service type, e.g., last 7 days, last 30 minutes, etc.
   */
  defaultPreset?: string;
}

interface AclpLogsFlag {
  /**
   * Enables event category selection for Audit Logs streams.
   */
  auditLogEventCategoriesEnabled?: boolean;
  /**
   * This property indicates whether Custom HTTPS destination allows bearer authorization type
   */
  bearerTokenAuthEnabled?: boolean;
  /**
   * This property indicates whether the feature is new or not
   */
  new?: boolean;
  /**
   * This property indicates whether to show Private Key Passphrase field in the Custom HTTPS destination form
   */
  privateKeyPassphraseEnabled?: boolean;
  /**
   * This property indicates whether the Traffic Peak destination type is enabled or not
   */
  trafficPeakEnabled?: boolean;
  /**
   * This property indicates whether the VPN Gateway stream type is enabled or not
   */
  vpnGatewayEnabled?: boolean;
  /**
   * This property indicates whether logs generation on/off button for vpn gateways is enabled or not
   */
  vpnGatewayLoggingSwitchEnabled?: boolean;
}

interface LkeEnterpriseFlag extends BaseFeatureFlag {
  ga: boolean;
  la: boolean;
  phase2Mtc: { byoVPC: boolean; dualStack: boolean };
  postLa: boolean;
}

interface CloudNatFlag extends BetaFeatureFlag {
  ga: boolean;
  la: boolean;
}

export interface CloudPulseResourceTypeMapFlag {
  dimensionKey: string;
  maxModelSelections?: number;
  maxResourceSelections?: number;
  serviceType: CloudPulseServiceType;
}

interface GpuV2 {
  egressBanner: boolean;
  transferBanner: boolean;
}

interface AcceleratedPlansFlag {
  linodePlans: boolean;
  lkePlans: boolean;
}

interface DesignUpdatesBannerFlag extends BaseFeatureFlag {
  key: string;
  link: string;
}

interface AclpAlerting {
  accountAlertLimit: number;
  accountMetricLimit: number;
  alertDefinitions: boolean;
  beta: boolean;
  cloneAlertDefinition?: boolean;
  editDisabledStatuses?: AlertStatusType[];
  enableGroupBy?: boolean;
  maxDimensionFiltersValues?: number;
  maxEmailChannelRecipients?: number;
  new?: boolean;
  notificationChannels: boolean;
  notificationChannelTypes?: ChannelType[];
  recentActivity: boolean;
  systemAlertCustomChannels?: boolean;
  systemChannelSupportedServices?: CloudPulseServiceType[]; // linode, dbaas, etc.
}

interface LimitsEvolution {
  enabled: boolean;
  requestForIncreaseDisabledForAll: boolean;
  requestForIncreaseDisabledForInternalAccountsOnly: boolean;
}

interface PATTokenExpiryChanges {
  enabled: boolean;
  message: string;
  showNotification: boolean;
}

interface MTC {
  /**
   * Whether the MTC feature is enabled.
   */
  enabled: boolean;
  /**
   * Region IDs where MTC is supported (Only used for Linode Migration region dropdown).
   */
  supportedRegions: Region['id'][];
}

interface FirewallRulesetsAndPrefixLists extends BetaFeatureFlag {
  ga: boolean;
  la: boolean;
}

interface ResourceLockFlag {
  linodes: boolean;
}

interface ComputePricing {
  /**
   * Restricts the active `billing` mode to plans whose type ID contains one of these
   * substrings (case-insensitive). Plans that don't match fall back to `'monthly'`.
   * Has no effect when `billing` is already `'monthly'`.
   * Use an empty array `[]` to apply `billing` to all plans.
   *
   * Must be explicitly set in every LD variation to keep variations structurally
   * consistent and avoid ambiguity between "missing" and "intentionally empty".
   *
   * @example ['g8', 'gpu']
   */
  activeBillingPlanMatchers: string[];
  /**
   * Global banner configuration displayed only to users
   * who have at least one plan matching any of the patterns provided in `TARGET_PLAN_MATCHERS`.
   */
  banner: { learnMoreLink: string; text: string };
  // keyof PriceObject - ensures the LD billing value is always a valid API field name.
  // This represents active billing mode for the Compute product (e.g. 'monthly', 'hourly', etc.)
  billing: keyof PriceObject;
}

export interface Flags {
  acceleratedPlans: AcceleratedPlansFlag;
  aclp: AclpFlag;
  aclpAlerting: AclpAlerting;
  aclpAlertServiceTypeConfig: AclpAlertServiceTypeConfig[];
  aclpLogs: AclpLogsFlag;
  aclpNbMetricsIntegration: boolean;
  aclpReadEndpoint: string;
  aclpResourceTypeMap: CloudPulseResourceTypeMapFlag[];
  aclpServices: Partial<AclpServices>;
  apicliButtonCopy: string;
  apiMaintenance: APIMaintenance;
  apl: boolean;
  aplGeneralAvailability: boolean;
  aplLkeE: boolean;
  blockStorageContextualMetrics: boolean;
  blockStorageEncryption: boolean;
  blockStorageQuotas: boolean;
  blockStorageVolumeLimit: boolean;
  cloudManagerDesignUpdatesBanner: DesignUpdatesBannerFlag;
  cloudNat: CloudNatFlag;
  'compute-ui-applications': ComputeUIApplicationsFlag;
  computePricing: ComputePricing;
  databaseBeta: boolean;
  databasePremium: boolean;
  databaseResizeGenerationalPlans: boolean;
  databaseRestrictPlanResize: boolean;
  databases: boolean;
  databaseValkey: ValkeyFlag;
  disableLargestGbPlans: boolean;
  /**
   * Gates the emergency vs. scheduled maintenance distinction (Type column) and the
   * "Applied Policy" column on the account maintenance page (Fleet Ops Unified
   * Maintenance Notification Framework, Milestone 1).
   *
   * This flag only takes effect when `vmHostMaintenance.enabled` is also true. When
   * either flag is off, the Type column keeps taking its value from the raw
   * maintenance `type` field (current production behavior) and the Applied Policy
   * column is hidden. When both are true, the Type column shows `description`
   * (Scheduled/Emergency) instead, and the Applied Policy column appears.
   */
  emergencyMaintenanceNotifications: boolean;
  fwRulesetsPrefixLists: FirewallRulesetsAndPrefixLists;
  gecko2: GeckoFeatureFlag;
  generationalPlansv2: GenerationalPlansFlag;
  gpuv2: GpuV2;
  iam: BaseFeatureFlag;
  iamFederation: boolean;
  iamLKE: boolean;
  iamNewBadge: boolean;
  iamQuotas: boolean;
  iamTfaEnforcement: boolean;
  inference2026LA: boolean;
  inferenceApiKeyEntityPermissions: boolean;
  inferencePlatform: boolean;
  inferencePlatform2026Beta: boolean;
  inferenceQuota: boolean;
  inferenceUsageCostLA: boolean;
  ipv6Sharing: boolean;
  kubernetesBlackwellPlans: boolean;
  limitsEvolution: LimitsEvolution;
  linodeCloneFirewall: boolean;
  linodeCreateBanner: LinodeCreateBanner;
  linodeDiskEncryption: boolean;
  linodeInterfaces: LinodeInterfacesFlag;
  liveChat: boolean;
  lkeEnterprise2: LkeEnterpriseFlag;
  mainContentBanner: MainContentBanner;
  marketplaceAppOverrides: MarketplaceAppOverride[];
  marketplaceV2: boolean;
  marketplaceV2GlobalBanner: boolean;
  metadata: boolean;
  mtc: MTC;
  natgateway: NATGatewaysFlag;
  networkLoadBalancer: boolean;
  nitro: BaseFeatureFlag;
  nodebalancerIpv6: boolean;
  nodebalancerVpc: boolean;
  objectStorageBucketTypeSelector: boolean;
  objectStorageContextualMetrics: boolean;
  objectStorageCorsForGen2: boolean;
  objectStorageInfrequentAccess: boolean;
  objectStorageRegionsApiEndpoint: boolean;
  objectStorageSummaryPageLinks: boolean;
  passwordlessLinodes: boolean;
  patTokenExpiryChanges: PATTokenExpiryChanges;
  placementGroupPolicyUpdate: boolean;
  premiumNodebalancer: boolean;
  privateImageSharing: boolean;
  productInformationBanners: ProductInformationBannerFlag[];
  promos: boolean;
  promotionalOffers: PromotionalOffer[];
  referralBannerText: BannerContent;
  reserveIp: boolean;
  reserveIpNewBadge: boolean;
  resourceLock: ResourceLockFlag;
  secureVmCopy: SecureVMCopy;
  selfServeBetas: boolean;
  soldOutChips: boolean;
  supportTicketSeverity: boolean;
  taxBanner: TaxBanner;
  taxCollectionBanner: TaxCollectionBanner;
  taxes: Taxes;
  taxId: BaseFeatureFlag;
  tpaProviders: Provider[];
  udp: boolean;
  vmHostMaintenance: VMHostMaintenanceFlag;
  vpcCustomRouting: boolean;
  vpcIpv6: boolean;
}

interface ComputeUIApplicationsFlag {
  'compute-ui-databases'?: BaseFeatureFlag;
  'compute-ui-iam'?: BaseFeatureFlag;
  'compute-ui-natgateways'?: BaseFeatureFlag;
  'compute-ui-nfs'?: BaseFeatureFlag;
  default?: {
    app: string;
    enabled: boolean;
  };
  enabled?: boolean;
}

interface MarketplaceAppOverride {
  /**
   * Define app details that should be overwritten
   *
   * If you are adding an app that is not already defined in "oneClickApps.ts",
   * you *must* include all required OCA properties or Cloud Manager could crash.
   *
   * Pass `null` to hide the marketplace app
   */
  details: null | Partial<OCA>;
  /**
   * The ID of the StackScript that powers this Marketplace app
   */
  stackscriptId: number;
}

type PromotionalOfferFeature =
  | 'Kubernetes'
  | 'Linodes'
  | 'NodeBalancers'
  | 'Object Storage'
  | 'Volumes';

interface PromotionalOfferButton {
  href: string;
  text: string;
  type: 'primary' | 'secondary';
}

export interface PromotionalOffer {
  alt: string;
  body: string;
  buttons: PromotionalOfferButton[];
  displayOnDashboard: boolean;
  features: PromotionalOfferFeature[];
  footnote: string;
  logo: string;
  name: string;
}

/**
 * If the LD client hasn't been initialized, `flags`
 * (from withFeatureFlagConsumer or useFlags) will be an empty object.
 */
export type FlagSet = Partial<Flags>;

export interface MainContentBanner {
  key: string;
  link: {
    text: string;
    url: string;
  };
  text: string;
}

export interface Provider {
  displayName: string;
  href: string;
  icon: any;
  name: TPAProvider;
}

interface BannerContent {
  link?: {
    text: string;
    url: string;
  };
  text: string;
}

interface SecureVMCopy {
  bannerLabel?: string;
  firewallAuthorizationLabel?: string;
  firewallAuthorizationWarning?: string;
  firewallDetails?: BannerContent;
  generateActionText?: string;
  generateDocsLink: string;
  generatePrompt?: BannerContent;
  generateSuccess?: BannerContent;
  linodeCreate?: BannerContent;
}

interface NATGatewaysFlag {
  beta: boolean;
  enabled: boolean;
  ga: boolean;
}

export type ProductInformationBannerLocation =
  | 'Account'
  | 'Betas'
  | 'Databases'
  | 'Delivery'
  | 'Domains'
  | 'Firewalls'
  | 'Identity and Access'
  | 'Images'
  | 'Kubernetes'
  | 'Linodes'
  | 'LoadBalancers'
  | 'Logs'
  | 'Longview'
  | 'Managed'
  | 'Marketplace'
  | 'NAT Gateways'
  | 'Network LoadBalancers'
  | 'NodeBalancers'
  | 'Object Storage'
  | 'Placement Groups'
  | 'Reserved IPs'
  | 'StackScripts'
  | 'Volumes'
  | 'VPC';

interface ProductInformationBannerDecoration {
  important: 'false' | 'true' | boolean;
  variant: NoticeVariant;
}
export interface ProductInformationBannerFlag {
  // `bannerLocation` is the location where the banner will be rendered
  bannerLocation: ProductInformationBannerLocation;
  // `decoration` is applies styling to the banner; 'important' with a 'warning' variant is standard
  decoration: ProductInformationBannerDecoration;
  // The date where the banner should no longer be displayed.
  expirationDate: string;
  // `key` should be unique across product information banners
  key: string;
  // `message` is rendered as Markdown (to support links)
  message: string;
}

export interface SuppliedMaintenanceData {
  body?: string;
  id: string;
  title?: string;
}
export interface APIMaintenance {
  maintenances: SuppliedMaintenanceData[];
}

export interface AclpAlertServiceTypeConfig {
  maxResourceSelectionCount: number;
  serviceType: CloudPulseServiceType;
  // This can be extended to have supportedRegions, supportedFilters and other tags
}

export type AclpServices = {
  [serviceType in CloudPulseServiceType]: {
    alerts?: AclpFlagPerServiceType;
    metrics?: AclpFlagPerServiceType;
  };
};

export interface ValkeyFlag extends BetaFeatureFlag {
  ca_cert?: {
    disabled: boolean;
    tooltip: string;
  };
}

interface GenerationalPlansFlag extends BaseFeatureFlag {
  allowedPlans: string[];
}

interface LinodeCreateBanner extends BaseFeatureFlag {
  message?: string;
  pendo_id?: string;
}

interface Context {
  anonymous: boolean;
  country: string;
  isInternalUser: boolean;
  kind: string;
  privateAttributes: string[];
  taxID: string;
}

export const featureFlagClient = new FeatureFlagClient<FlagSet, Context>({
  provider: launchDarklyProvider({
    clientId: LAUNCH_DARKLY_API_KEY,
  }),
});

export const FeatureFlagContext =
  React.createContext<FeatureFlagClient<FlagSet, Context>>(featureFlagClient);

interface Props {
  children: React.ReactNode;
  client?: FeatureFlagClient<FlagSet, Context>;
}

export function FeatureFlagProvider({ children, client }: Props) {
  return (
    <FeatureFlagContext.Provider value={client ?? featureFlagClient}>
      {children}
    </FeatureFlagContext.Provider>
  );
}
