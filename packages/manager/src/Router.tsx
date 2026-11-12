import { useAccountSettings, useProfile } from '@linode/queries';
import { useQueryClient } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import * as React from 'react';

import { useFlags } from 'src/hooks/useFlags';
import { useGlobalErrors } from 'src/hooks/useGlobalErrors';

import { useIsACLPEnabled } from './features/CloudPulse/Utils/utils';
import { useIsDatabasesEnabled } from './features/Databases/utilities';
import { ErrorBoundaryFallback } from './features/ErrorBoundary/ErrorBoundaryFallback';
import { useIsIAMEnabled } from './features/IAM/hooks/useIsIAMEnabled';
import { useIsPrivateImageSharingEnabled } from './features/Images/utils';
import { useIsPlacementGroupsEnabled } from './features/PlacementGroups/utils';
import { isAuthCallbackPath, markAppShellReady } from './hooks/appShellReady';
import { useAppShellBootstrap } from './hooks/useAppShellBootstrap';
import { createManagerRouter } from './routes';

export const Router = () => {
  const [router] = React.useState(() => createManagerRouter());
  const queryClient = useQueryClient();
  const globalErrors = useGlobalErrors();

  // OAuth pushState must flip this so bootstrap runs before post-login route guards.
  const [isAuthCallback, setIsAuthCallback] = React.useState(() =>
    isAuthCallbackPath()
  );

  React.useEffect(() => {
    return router.history.subscribe(() => {
      setIsAuthCallback(isAuthCallbackPath());
    });
  }, []);

  const { isAppShellLoading } = useAppShellBootstrap(!isAuthCallback);
  const { data: profile } = useProfile();
  const { data: accountSettings } = useAccountSettings();
  const isDatabasesEnabled = useIsDatabasesEnabled();
  const { isPlacementGroupsEnabled } = useIsPlacementGroupsEnabled();
  const { isACLPEnabled } = useIsACLPEnabled();
  const { isPrivateImageSharingEnabled } = useIsPrivateImageSharingEnabled();
  const { isIAMEnabled } = useIsIAMEnabled();
  const flags = useFlags();

  // Context is complete before root beforeLoad proceeds (see waitForAppShell).
  router.update({
    context: {
      accountSettings,
      flags,
      globalErrors,
      isACLPEnabled,
      isIAMEnabled,
      isPrivateImageSharingEnabled,
      isDatabasesEnabled,
      isPlacementGroupsEnabled,
      profile,
      queryClient,
    },
  });

  React.useLayoutEffect(() => {
    // Never mark ready on the auth callback — post-login navigation must wait
    // for bootstrap before route guards run against router context.
    if (!isAuthCallback && !isAppShellLoading) {
      markAppShellReady();
    }
  }, [isAppShellLoading, isAuthCallback]);

  return (
    <ErrorBoundaryFallback>
      <RouterProvider router={router} />
    </ErrorBoundaryFallback>
  );
};
