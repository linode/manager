import { Tab as CDSTab } from '@akamai/cds-components/react';
import React from 'react';

interface Props {
  children: React.ReactNode;
  label: string;
}

export const Tab = ({ label, children }: Props) => {
  return (
    <CDSTab>
      <span slot="tab-header">{label}</span>

      <div
        slot="tab-body"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--token-global-spacing-s24)',
        }}
      >
        {children}
      </div>
    </CDSTab>
  );
};
