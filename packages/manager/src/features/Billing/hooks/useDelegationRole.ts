import { useProfile } from '@linode/queries';

/** User-type flags for the Billing UI, derived from the profile. */
export const useDelegationRole = () => {
  const { data: profile } = useProfile();

  return {
    isChildUserType: profile?.user_type === 'child',
    isDelegateUserType: profile?.user_type === 'delegate',
    isParentUserType: profile?.user_type === 'parent',
    profileUserType: profile?.user_type,
  };
};
