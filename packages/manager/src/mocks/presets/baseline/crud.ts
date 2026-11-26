import { deliveryCrudPreset } from 'src/mocks/presets/crud/delivery';
import {
  getEvents,
  updateEvents,
} from 'src/mocks/presets/crud/handlers/events';
import { linodeCrudPreset } from 'src/mocks/presets/crud/linodes';
import { objectStorageCrudPreset } from 'src/mocks/presets/crud/objectStorage';
import { vpnGatewayCrudPreset } from 'src/mocks/presets/crud/vpngateways';

import { accountCrudPreset } from '../crud/account';
import { cloudNATCrudPreset } from '../crud/cloudnats';
import { childAccountsCrudPreset } from '../crud/delegation';
import { domainCrudPreset } from '../crud/domains';
import { entityCrudPreset } from '../crud/entities';
import { firewallCrudPreset } from '../crud/firewalls';
import { imagesCrudPreset } from '../crud/images';
import { kubernetesCrudPreset } from '../crud/kubernetes';
import { locksCrudPreset } from '../crud/locks';
import {
  networkingCrudPreset,
  reservedIPsCrudPreset,
} from '../crud/networking';
import { nodeBalancerCrudPreset } from '../crud/nodebalancers';
import { permissionsCrudPreset } from '../crud/permissions';
import { placementGroupsCrudPreset } from '../crud/placementGroups';
import { quotasCrudPreset } from '../crud/quotas';
import { supportTicketCrudPreset } from '../crud/supportTickets';
import { usersCrudPreset } from '../crud/users';
import { volumeCrudPreset } from '../crud/volumes';
import { vpcCrudPreset } from '../crud/vpcs';

import type { MockPresetBaseline } from 'src/mocks/types';

export const baselineCrudPreset: MockPresetBaseline = {
  group: { id: 'General' },
  handlers: [
    ...accountCrudPreset.handlers,
    ...childAccountsCrudPreset.handlers,
    ...cloudNATCrudPreset.handlers,
    ...domainCrudPreset.handlers,
    ...deliveryCrudPreset.handlers,
    ...entityCrudPreset.handlers,
    ...firewallCrudPreset.handlers,
    ...imagesCrudPreset.handlers,
    ...kubernetesCrudPreset.handlers,
    ...linodeCrudPreset.handlers,
    ...locksCrudPreset.handlers,
    ...permissionsCrudPreset.handlers,
    ...placementGroupsCrudPreset.handlers,
    ...quotasCrudPreset.handlers,
    ...supportTicketCrudPreset.handlers,
    ...volumeCrudPreset.handlers,
    ...usersCrudPreset.handlers,
    ...vpcCrudPreset.handlers,
    ...networkingCrudPreset.handlers,
    ...nodeBalancerCrudPreset.handlers,
    ...networkingCrudPreset.handlers,
    ...objectStorageCrudPreset.handlers,
    ...reservedIPsCrudPreset.handlers,
    ...vpnGatewayCrudPreset.handlers,

    // Events.
    getEvents,
    updateEvents,
  ],
  id: 'baseline:crud',
  label: 'CRUD',
};
