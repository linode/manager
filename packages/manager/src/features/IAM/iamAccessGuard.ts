import { iamQueries, profileQueries } from '@linode/queries';
import { queryOptions } from '@tanstack/react-query';

import type { RouterContext } from 'src/routes/types';

/** Resolves whether the current user is in the IAM cohort (decided by the API probe). */
export const resolveIsIAMEnabled = async ({
  queryClient,
  profile,
}: Pick<RouterContext, 'profile' | 'queryClient'>): Promise<boolean> => {
  const resolvedProfile =
    profile ??
    (await queryClient
      .ensureQueryData(queryOptions(profileQueries.profile()))
      .catch(() => undefined));

  if (!resolvedProfile) {
    return false;
  }

  try {
    if (resolvedProfile.username) {
      const permissions = await queryClient.ensureQueryData(
        queryOptions(
          iamQueries.user(resolvedProfile.username)._ctx.accountPermissions
        )
      );
      return Boolean(permissions);
    }

    const roles = await queryClient.ensureQueryData(
      queryOptions(iamQueries.accountRoles)
    );

    return Boolean(roles);
  } catch {
    return false;
  }
};

const iamUserPath = (pathname: string, username: string) =>
  `/iam/users/${encodeURIComponent(username)}/${
    pathname.endsWith('/permissions') ? 'roles' : 'details'
  }`;

/** Full navigation so the portal app-loader re-picks the app that owns `/iam`. Never resolves. */
const redirectToIam = (path: string): Promise<never> => {
  window.location.replace(path);
  return new Promise<never>(() => {});
};

/** Guard for legacy `/users/*` — sends IAM users to the matching IAM route. */
export const redirectLegacyUsersToIam = async (
  context: RouterContext,
  pathname: string
) => {
  if (!(await resolveIsIAMEnabled(context))) {
    return;
  }

  if (pathname === '/users' || pathname === '/users/') {
    return redirectToIam('/iam/users');
  }

  const match = pathname.match(/^\/users\/([^/]+)/);

  if (match) {
    return redirectToIam(iamUserPath(pathname, match[1]));
  }
};

/** Guard for legacy `/account/users` — sends IAM users to `/iam/users`. */
export const redirectAccountUsersListToIam = async (context: RouterContext) => {
  if (await resolveIsIAMEnabled(context)) {
    return redirectToIam('/iam/users');
  }
};

/** Guard for legacy `/account/users/$username` — sends IAM users to IAM user routes. */
export const redirectAccountUsersToIam = async (
  context: RouterContext,
  pathname: string,
  username: string | undefined
) => {
  if (!username || !(await resolveIsIAMEnabled(context))) {
    return;
  }

  return redirectToIam(iamUserPath(pathname, username));
};
