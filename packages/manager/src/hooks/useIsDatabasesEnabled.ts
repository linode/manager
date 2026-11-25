import { useAccount, useDatabaseTypesQuery } from '@linode/queries';
import { isFeatureEnabledV2 } from '@linode/utilities';

export const useIsDatabasesEnabled = () => {
  const { data: account } = useAccount();
  const checkRestrictedUser = !account;

  const { data: types } = useDatabaseTypesQuery(
    { platform: 'rdbms-default' },
    checkRestrictedUser
  );

  if (account) {
    return isFeatureEnabledV2(
      'Managed Databases',
      true,
      account.capabilities ?? []
    );
  }

  return !!types;
};
