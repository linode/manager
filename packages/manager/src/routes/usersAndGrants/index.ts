import { createRoute } from '@tanstack/react-router';

import { redirectLegacyUsersToIam } from 'src/features/IAM/iamAccessGuard';

import { rootRoute } from '../root';
import { UsersAndGrantsRoute } from './UsersAndGrantsRoute';

const usersAndGrantsRoute = createRoute({
  beforeLoad: ({ context, location }) =>
    redirectLegacyUsersToIam(context, location.pathname),
  component: UsersAndGrantsRoute,
  getParentRoute: () => rootRoute,
  path: 'users',
});

const usersAndGrantsIndexRoute = createRoute({
  getParentRoute: () => usersAndGrantsRoute,
  path: '/',
}).lazy(() =>
  import('src/features/UsersAndGrants/usersAndGrantsLandingLazyRoute').then(
    (m) => m.usersAndGrantsLandingLazyRoute
  )
);

const usersAndGrantsUsernameRoute = createRoute({
  getParentRoute: () => usersAndGrantsRoute,
  path: '$username',
}).lazy(() =>
  import('src/features/UsersAndGrants/usersAndGrantsUserProfileLazyRoute').then(
    (m) => m.usersAndGrantsUserProfileLazyRoute
  )
);

const usersAndGrantsUsernameProfileRoute = createRoute({
  getParentRoute: () => usersAndGrantsUsernameRoute,
  path: 'profile',
}).lazy(() =>
  import('src/features/Users/userDetailLazyRoute').then(
    (m) => m.userDetailLazyRoute
  )
);

const usersAndGrantsUsernamePermissionsRoute = createRoute({
  getParentRoute: () => usersAndGrantsUsernameRoute,
  path: 'permissions',
}).lazy(() =>
  import('src/features/Users/userDetailLazyRoute').then(
    (m) => m.userDetailLazyRoute
  )
);

export const usersAndGrantsRouteTree = usersAndGrantsRoute.addChildren([
  usersAndGrantsIndexRoute,
  usersAndGrantsUsernameRoute.addChildren([
    usersAndGrantsUsernameProfileRoute,
    usersAndGrantsUsernamePermissionsRoute,
  ]),
]);
