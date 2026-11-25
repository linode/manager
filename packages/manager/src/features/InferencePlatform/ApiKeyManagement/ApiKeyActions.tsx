import * as React from 'react';

import { ActionMenu } from 'src/components/ActionMenu/ActionMenu';

import { useInferenceApiKeyEntityPermissions } from '../hooks/useInferenceApiKeyPermissions';

import type { ApiKey } from '@linode/api-v4';
import type { Action } from 'src/components/ActionMenu/ActionMenu';

interface Props {
  apiKey: ApiKey;
  onDetails: (apiKey: ApiKey) => void;
  onRevoke: (apiKey: ApiKey) => void;
}

export const ApiKeyActions = ({ apiKey, onDetails, onRevoke }: Props) => {
  const { can, reason } = useInferenceApiKeyEntityPermissions(apiKey.id);
  const canView = can('view_inference_api_key');
  const canRevoke = can('revoke_inference_api_key');
  const actions: Action[] = [
    {
      disabled: !canView,
      onClick: () => {
        if (canView) {
          onDetails(apiKey);
        }
      },
      pendoId: 'inference-api-keys-table-item-menu-action-details',
      title: 'Details',
      tooltip: !canView ? reason : undefined,
    },
  ];

  if (apiKey.status !== 'revoked') {
    actions.push({
      disabled: !canRevoke,
      onClick: () => {
        if (canRevoke) {
          onRevoke(apiKey);
        }
      },
      pendoId: 'inference-api-keys-table-item-menu-action-revoke',
      title: 'Revoke key',
      tooltip: !canRevoke ? reason : undefined,
    });
  }

  return <ActionMenu actionsList={actions} ariaLabel={apiKey.label} />;
};
