import { FormError, FormField, FormLabel } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import * as React from 'react';

interface Props {
  annotation?: string;
  children: React.ReactNode;
  error?: string;
  id: string;
  label: string;
}

export const RouteFormField = (props: Props) => {
  const { annotation, children, error, id, label } = props;
  return (
    <FormField
      annotation={annotation}
      error={Boolean(error)}
      labelPosition="top"
      style={{ padding: Spacing.S0 }}
    >
      <FormLabel htmlFor={id} slot="label">
        {label}
      </FormLabel>
      {children}
      {error && <FormError slot="error">{error}</FormError>}
    </FormField>
  );
};
