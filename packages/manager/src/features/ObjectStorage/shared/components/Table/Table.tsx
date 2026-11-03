import { Table as CDSTable } from '@akamai/cds-components/react';
import React from 'react';

interface Props {
  children: React.ReactNode;
}

export const Table = ({ children }: Props) => {
  return (
    <div style={{ overflowX: 'auto', width: '100%', margin: 0 }}>
      <CDSTable
        style={
          {
            border: '1px solid var(--token-alias-border-normal)',
            marginTop: '10px',
            minWidth: '800px',
            '--token-component-table-header-outlined-border':
              'var(--token-component-table-row-border)',
          } as React.CSSProperties
        }
      >
        {children}
      </CDSTable>
    </div>
  );
};
