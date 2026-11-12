## [2026-11-16] - v0.31.0


### Upcoming Features:

- VPC Custom Route Tables queries ([#972](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/972))

## [2026-10-13] - v0.30.0


### Added:

- IAM 2FA -Invalidate the account users query cache after updating TFA-optional users  ([#857](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/857))

### Fixed:

- Broaden user mutation cache invalidation to the parent users query key so all list variants ([#858](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/858))

### Upcoming Features:

- Update getAllInferenceModles to fetch getAll<InferenceModels> instead of getAll<InferenceModelsResponse> ([#867](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/867))

## [2026-09-28] - v0.29.0

### Added:

- Stream quota queries with `useStreamsQuotasQuery` ([#744](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/744))

### Fixed:

- Fix VPC Edit Schema ([#840](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/840))

## [2026-08-24] - v0.28.0

### Tech Stories:

- Bump react and react-dom from 19.2.5 to 19.2.8 ([#705](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/705))

### Upcoming Features:

- Added new API queries for NAT Gateways ([#582](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/582))

## [2026-07-29] - v0.27.0

### Removed:

- Legacy database backups query ([#350](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/350))

### Upcoming Features:

- TFA Enforcement queries ([#522](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/522))
- Support Live Chat: add a query to check whether live chat is available ([#558](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/558))
- Support for GET NodeBalancer beta endpoint queries ([#554](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/554))

## [2026-06-29] - v0.26.0

### Upcoming Features:

- Private Image Sharing: Add useShareGroupTokenQuery(), useShareGroupFromTokenQuery(), and useShareGroupImagesFromTokenQuery() ([#221](https://github.com/linode/manager/pull/221))
- Private Image Sharing: add useDeleteTokenFromShareGroupMutation() query ([#247](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/247))
- Private Image Sharing: Add the useDeleteShareGroupImageMutation() query ([#256](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/256/overview))
- Private Image Sharing: Add the useUpdateShareGroupImageMutation() query ([#257](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/257))
- Private Image Sharing: Add useGenerateShareGroupTokenMutation() query ([#269](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/269))
- Private Image Sharing: Add the useShareGroupsAddImagesMutation() query ([#327](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/327/overview))
- Private Image Sharing: Implement the useImageShareGroupsQuery() ([#427](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/427))

## [2026-05-27] - v0.25.0

### :

### Removed:

- Removed useLegacyRestoreFromBackupMutation ([#204](https://github.com/linode/manager/pull/204))
- Removed useLegacyRestoreFromBackupMutation ([#204](https://github.com/linode/manager/pull/204))

### Tech Stories:

- Bump `@testing-library/jest-dom` from `6.4.2` to `6.9.1` ([#189](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/189/overview))

### Upcoming Features:

- Private Image Sharing: add context queries for tokens and useShareGroupTokensQuery() ([#114](https://github.com/linode/manager/pull/114))
- Reserved IP: Add infinite query support for Reserved IPs to enable pagination in global search ([#130](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/130))
- Private Image Sharing: Add the delete Share Group query ([#168](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/168/overview))
- Private Image Sharing: Add Share group update mutation ([#187](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/187/overview))
- Private Image Sharing: Add useShareGroupsAddMembersMutation() query ([#216](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/216/overview))
- Private Image Sharing: Add the useDeleteShareGroupMemberMutation() query ([#228](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/228/overview))
- Reserve IP - Fix data refresh on Linode and Node balancer details on Reserve/ Unreserve actions([#245](https://git.source.akamai.com/projects/FEE/repos/cloud-manager/pull-requests/245/overview))

## [2026-04-30] - v0.24.0

### Added:

### Upcoming Features:

- Reserved IPs: Added queries for Reserved IPs ([#13517](https://github.com/linode/manager/pull/13517))

## [2026-03-31] - v0.23.0

### Changed:

- Keep previous data in streams and destinations paginated queries ([#13489](https://github.com/linode/manager/pull/13489))

### Upcoming Features:

- Implement share groups queries ([#13506](https://github.com/linode/manager/pull/13506))

## [2026-03-16] - v0.22.0

### Fixed:

- IAM: fix useGetChildAccountsQuery ([#13419](https://github.com/linode/manager/pull/13419))

## [2026-02-25] - v0.21.0

### Tech Stories:

- Clean up unused marketplace v2 queries ([#13396](https://github.com/linode/manager/pull/13396))

## [2026-01-26] - v0.20.0

### Upcoming Features:

- Add API queries for MarketplaceV2 ([#13255](https://github.com/linode/manager/pull/13255))

## [2026-01-12] - v0.19.0

### Changed:

- IAM: Enable account_viewer to access users table ([#13189](https://github.com/linode/manager/pull/13189))

### Upcoming Features:

- Add new API queries for CRUD of locks for Resource Locking feature(RESPROT2) ([#13187](https://github.com/linode/manager/pull/13187))

## [2025-12-09] - v0.18.0

### Changed:

- Update database useRestoreFromBackupMutation data to include region ([#13097](https://github.com/linode/manager/pull/13097))

### Upcoming Features:

- Add new queries for Network Load Balancers ([#13078](https://github.com/linode/manager/pull/13078))
- Added Database Connection Pool queries ([#13148](https://github.com/linode/manager/pull/13148))

## [2025-11-18] - v0.17.0

### Upcoming Features:

- Add new queries for Firewall RS & PL ([#13061](https://github.com/linode/manager/pull/13061))
- New IAM getUserEntitiesByPermission queries ([#13070](https://github.com/linode/manager/pull/13070))

## [2025-10-21] - v0.16.0

### Added:

- `useAllGetDelegatedChildAccountsForUserQuery` for IAM User Delegation ([#12920](https://github.com/linode/manager/pull/12920))

## [2025-10-07] - v0.15.0

### Added:

- IAM RBAC: useAllAccountEntities to fetch all pages client-side via getAll, preventing missing items on large accounts ([#12888](https://github.com/linode/manager/pull/12888))
- IAM Parent/Child - Implement new delegation query hooks ([#12895](https://github.com/linode/manager/pull/12895))
- IAM Delegation: useAllListMyDelegatedChildAccountsQuery to fetch all data ([#12913](https://github.com/linode/manager/pull/12913))
- Region VPC availability queries ([#12919](https://github.com/linode/manager/pull/12919))

### Changed:

- ACLP: update metric definition queries cache time to inifinity ([#12887](https://github.com/linode/manager/pull/12887))

### Removed:

- `isUsingBetaEndpoint` logic for kubernetes queries since all kubernetes endpoints
  now use /v4beta ([#12867](https://github.com/linode/manager/pull/12867))

### Upcoming Features:

- Logs Delivery Streams/Destinations update useAll queries ([#12802](https://github.com/linode/manager/pull/12802))

## [2025-09-23] - v0.14.0

### Upcoming Features:

- Add infiniteQueries for Streams and Destinations ([#12811](https://github.com/linode/manager/pull/12811))
- Add query for Destinations' POST v4beta/monitor/streams/destinations/verify endpoint ([#12823](https://github.com/linode/manager/pull/12823))
- Rename DataStream to Delivery ([#12852](https://github.com/linode/manager/pull/12852))

## [2025-09-11] - v0.13.1

### Fixed:

- Restricted user with account access unable to access billing page on new session ([#12861](https://github.com/linode/manager/pull/12861))

## [2025-09-09] - v0.13.0

### Upcoming Features:

- Add queries for Streams DELETE, PUT API endpoints ([#12645](https://github.com/linode/manager/pull/12645))
- Add queries for Destinations DELETE, PUT API endpoints ([#12749](https://github.com/linode/manager/pull/12749))

## [2025-08-26] - v0.12.0

### Added:

- Implemented `enabled` parameters for payments & invoices queries ([#12660](https://github.com/linode/manager/pull/12660))
- Enable parameters to useAccountUsers & useUserRoles ([#12714](https://github.com/linode/manager/pull/12714))

### Changed:

- Replace deprecated queries from /account/entity-transfers to /account/service-transfers ([#12658](https://github.com/linode/manager/pull/12658))
- IAM RBAC - Increase getAccountEntities page size to 500 ([#12762](https://github.com/linode/manager/pull/12762))

### Upcoming Features:

- Add queries for destinations endpoints (paginated GET, POST) ([#12627](https://github.com/linode/manager/pull/12627))

## [2025-08-12] - v0.11.0

### Upcoming Features:

- Add GET queries for destinations endpoints ([#12559](https://github.com/linode/manager/pull/12559))

## [2025-07-29] - v0.10.0

### Changed:

- Fetch all nodebalancers query to accept Params and Filter ([#12510](https://github.com/linode/manager/pull/12510))

### Upcoming Features:

- Add queries for streams endpoints (GET, POST) ([#12524](https://github.com/linode/manager/pull/12524))

## [2025-07-15] - v0.9.0

### Added:

- `entitytransfers/` directory and migrated relevant query keys and hooks ([#12406](https://github.com/linode/manager/pull/12406))
- Added `databases/` directory and migrated relevant query keys and hooks ([#12426](https://github.com/linode/manager/pull/12426))
- `statusPage/` directory and migrated relevant query keys and hooks ([#12468](https://github.com/linode/manager/pull/12468))

## [2025-07-01] - v0.8.0

### Added:

- Created `iam/` directory and migrated relevant query keys and hooks ([#12370](https://github.com/linode/manager/pull/12370))
- Created `networktransfer/` directory and migrated relevant query keys and hooks ([#12381](https://github.com/linode/manager/pull/12381))

### Upcoming Features:

- Add `getAllMaintenancePolicies` query and `useAccountMaintenancePoliciesQuery` hook to fetch and manage VM Host Maintenance Policy data ([#12334](https://github.com/linode/manager/pull/12334))
- Add CRUD CloudNAT queries ([#12379](https://github.com/linode/manager/pull/12379))

## [2025-06-17] - v0.7.0

### Added:

- Created `types/` directory and migrated relevant query keys and hooks ([#12330](https://github.com/linode/manager/pull/12330))
- Created `betas/` directory and migrated relevant query keys and hooks ([#12358](https://github.com/linode/manager/pull/12358))

## [2025-06-03] - v0.6.0

### Added:

- Create `domains/` directory and migrate relevant query keys and hooks ([#12204](https://github.com/linode/manager/pull/12204))
- Create `images/` directory and migrate relevant query keys and hooks ([#12205](https://github.com/linode/manager/pull/12205))
- `quotas/` directory and migrated relevant query keys and hook ([#12221](https://github.com/linode/manager/pull/12221))

### Removed:

- `isUsingBetaEndpoint` parameter from `useNodeBalancerQuery` ([#12217](https://github.com/linode/manager/pull/12217))

## [2025-05-20] - v0.5.0

### Added:

- `useAddPaymentMethodMutation` for adding a payment method to your account ([#12136](https://github.com/linode/manager/pull/12136))

### Upcoming Features:

- Add queries for VPC IPs endpoints ([#12177](https://github.com/linode/manager/pull/12177))

## [2025-05-06] - v0.4.0

### Tech Stories:

- Re-export everything from `@tanstack/react-query` ([#12106](https://github.com/linode/manager/pull/12106))

## [2025-04-22] - v0.3.0

### Added:

- Linode Config related queries to get a single Config and a single Config Profile Interface ([#11953](https://github.com/linode/manager/pull/11953))

### Tech Stories:

- Eslint Overhaul ([#11941](https://github.com/linode/manager/pull/11941))

## [2025-04-08] - v0.2.0

### Added:

- `tags/` directory and migrated relevant query keys and hooks ([#11897](https://github.com/linode/manager/pull/11897))
- `support/` directory and migrated relevant query keys and hooks ([#11904](https://github.com/linode/manager/pull/11904))
- `stackscripts/` directory and migrated relevant query keys and hooks ([#11949](https://github.com/linode/manager/pull/11949))

### Upcoming Features:

- Add Firewall Settings query ([#11828](https://github.com/linode/manager/pull/11828))

## [2025-03-25] - v0.1.0

### Added:

- Create queries package with `linodes/` queries and dependencies ([#11774](https://github.com/linode/manager/pull/11774))
- Create `volumes/` directory and relevant query keys and hooks ([#11843](https://github.com/linode/manager/pull/11843))

### Upcoming Features:

- Add query to upgrade legacy config interfaces to Linode interfaces ([#11808](https://github.com/linode/manager/pull/11808))
