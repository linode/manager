import { TagInput, Tooltip } from '@akamai/cds-components/react';
import { InfoOutline } from '@akamai/cds-icons/react';
import { useTheme } from '@linode/ui';
import React from 'react';

import { Box, Typography } from '../components';

interface StopSequencesControlProps {
  label?: string;
  onChange: (value: string[] | undefined) => void;
  pendoId?: string;
  tooltip?: string;
  value: string[] | undefined;
}

const EMPTY_SEQUENCES: string[] = [];

export const StopSequencesControl = ({
  label = 'Stop Sequences',
  onChange,
  pendoId,
  tooltip = 'Text strings that immediately halt generation when produced. Useful for ending a response at a known marker.',
  value,
}: StopSequencesControlProps) => {
  const sequences = value ?? EMPTY_SEQUENCES;
  const theme = useTheme();

  const handleChange = (e: CustomEvent<unknown[]>) => {
    const strings = e.detail as string[];
    onChange(strings.length > 0 ? strings : undefined);
  };

  return (
    <Box style={{ padding: '8px 0' }}>
      <Box
        style={{
          alignItems: 'center',
          display: 'flex',
          gap: '8px',
          marginBottom: '8px',
        }}
      >
        <Typography style={{ fontSize: '0.875rem' }}>{label}</Typography>
        <Tooltip tooltipText={tooltip}>
          <span
            style={{
              alignItems: 'center',
              display: 'flex',
              marginRight: 4,
            }}
          >
            <InfoOutline height={16} width={16} />
          </span>
        </Tooltip>
      </Box>
      <TagInput
        data-pendo-id={pendoId}
        onChange={handleChange}
        placeholder="Type and press Enter to add…"
        style={{
          borderRadius: theme.palette.mode === 'dark' ? 0 : '4px',
        }}
        value={sequences}
      />
    </Box>
  );
};
