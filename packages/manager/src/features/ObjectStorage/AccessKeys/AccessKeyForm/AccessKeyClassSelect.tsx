import { FormField, FormLabel } from '@akamai/cds-components/react';
import React from 'react';

import {
  RadioCard,
  RadioCardGroup,
} from '../../shared/components/RadioCardSelect';

interface Props {
  onChange: (newValue: string) => void;
  value: string;
}

export const AccessKeyClassSelect = ({ value, onChange }: Props) => {
  return (
    <FormField labelPosition="top">
      <FormLabel>Select key class</FormLabel>
      <RadioCardGroup
        onChange={(newValue) => onChange(newValue)}
        selected={value}
      >
        <RadioCard label="Standard" value="E">
          Standard keys can be used with E0-E3 endpoint types.
        </RadioCard>
        <RadioCard label="Infrequent access" value="IA">
          Infrequent access keys can be used with IA0 endpoint types.
        </RadioCard>
      </RadioCardGroup>
    </FormField>
  );
};
