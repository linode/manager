import { Badge } from '@akamai/cds-components/react';
import React from 'react';

import {
  RadioCard,
  RadioCardGroup,
} from '../../shared/components/RadioCardSelect';

interface Props {
  onChange: (newValue: string) => void;
  value: string;
}

export const StorageTypeSelector = ({ value, onChange }: Props) => {
  return (
    <RadioCardGroup
      onChange={(newValue) => onChange(newValue)}
      selected={value}
    >
      <RadioCard label="Standard (E)" value="E">
        <b> High-throughput</b> storage ideal for:
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li>Streaming & VOD</li>
          <li>Software & content delivery</li>
          <li>Real-time analytics & logs</li>
          <li>AI artifacts </li>
        </ul>
      </RadioCard>

      <RadioCard
        label="Infrequent access (IA)"
        tag={<Badge variant="subtle">NEW</Badge>}
        value="IA"
      >
        <b> Cost-effective</b> storage ideal for:
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li>Backups & disaster recovery</li>
          <li>Inactive logs & telemetry</li>
          <li>Digital asset repositories</li>
          <li>Secondary analytics data</li>
          <li>AI artifacts</li>
        </ul>
      </RadioCard>
    </RadioCardGroup>
  );
};
