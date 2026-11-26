import { Badge, FormField, FormLabel } from '@akamai/cds-components/react';
import React from 'react';

import {
  RadioCard,
  RadioCardGroup,
} from '../../shared/components/RadioCardSelect';
import classes from './StorageTypeSelector.module.css';

import type { ObjectStorageKeyClass } from '@linode/api-v4';

interface Props {
  onChange: (newValue: ObjectStorageKeyClass) => void;
  value: ObjectStorageKeyClass;
}

export const StorageTypeSelector = ({ value, onChange }: Props) => {
  return (
    <FormField
      labelPosition="top"
      style={{
        padding: 0,
        paddingTop: 'var(--token-global-spacing-s12)',
        paddingBottom: 'var(--token-global-spacing-s12)',
      }}
    >
      <FormLabel>Select Storage Type</FormLabel>
      <RadioCardGroup
        onChange={(newValue) => onChange(newValue as ObjectStorageKeyClass)}
        selected={value}
      >
        <RadioCard label="Standard" value="E">
          Standard endpoints offer the highest performance and scale. They’re
          best suited for frequently accessed content that requires high RPS and
          throughput rates.
          <div className={classes.useCasesSection}>
            Ideal use cases:
            <ul className={classes.useCases}>
              <li>AI artifacts</li>
              <li>Media Transcoding</li>
              <li>Software & VOD content delivery</li>
              <li>Analytics and log data</li>
            </ul>
          </div>
        </RadioCard>

        <RadioCard
          label="Infrequent Access"
          tag={<Badge variant="subtle">NEW</Badge>}
          value="IA"
        >
          Infrequent access endpoints provide cost-effective storage for content
          with a lifecycle over 30 days, and is accessed infrequently.
          <div className={classes.useCasesSection}>
            Ideal use cases:
            <ul className={classes.useCases}>
              <li>Backups</li>
              <li>Secondary copies of data for DR</li>
              <li>Delivery origins with high offload</li>
            </ul>
          </div>
        </RadioCard>
      </RadioCardGroup>
    </FormField>
  );
};
