import { usePreferences } from '@linode/queries';

export const useHasTableStripingEnabled = (): boolean => {
  const { data } = usePreferences();
  const tableStrippingPreference = data?.isTableStripingEnabled;

  if (tableStrippingPreference === undefined) {
    return true;
  }

  return tableStrippingPreference === true;
};
