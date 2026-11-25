import { yupResolver } from '@hookform/resolvers/yup';
import { getCreateRouteFormSchema } from '@linode/validation';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import type { Resolver } from 'react-hook-form';

import { getInitialValues, getVPCLocalPrefixes } from './utilities';

import type { EditableRoute } from '../utilities';
import type { CreateRouteFormValues } from './types';
import type { Route, VPC } from '@linode/api-v4';

interface Options {
  route?: EditableRoute;
  routes: Route[];
  vpc: VPC;
}

/**
 * Sets up the route form: the validation schema, the starting values
 * and the react-hook-form instance.
 */
export const useRouteForm = ({ route, routes, vpc }: Options) => {
  const localPrefixes = React.useMemo(
    () => getVPCLocalPrefixes(routes, vpc),
    [routes, vpc]
  );
  const supportsIPv6 = Boolean(vpc.ipv6?.length);

  const schema = React.useMemo(
    () => getCreateRouteFormSchema({ localPrefixes, supportsIPv6 }),
    [localPrefixes, supportsIPv6]
  );

  const initialValues = React.useMemo(() => getInitialValues(route), [route]);

  const form = useForm<CreateRouteFormValues>({
    defaultValues: initialValues,
    // The drawer stays mounted, so the form follows the route when it changes.
    values: initialValues,
    mode: 'onBlur',
    resolver: yupResolver(schema) as Resolver<CreateRouteFormValues>,
  });

  const values = form.watch();
  // Keep the button current without triggering errors before fields are blurred.
  const isValid = schema.isValidSync(values);

  return { form, initialValues, isValid, schema, values };
};
