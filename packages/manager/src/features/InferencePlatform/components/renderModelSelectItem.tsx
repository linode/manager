import React from 'react';

import { InferenceLogo } from '../InferenceLogo';
import { getBodyColorMode } from '../utils';

import type { Theme } from '@mui/material/styles';

export interface ModelSelectItem {
  label: string;
  logo?: string;
  value: string;
}

/**
 * Shared CDS Select item template for model dropdowns (Model Playground and
 * the IU example dialog): model logo then name. CDS renders these templates
 * outside the app's theme context, so the colour mode is read from the
 * `data-theme` attribute on `<body>` and passed to InferenceLogo; otherwise
 * logos would always use light-theme colours.
 */
export const renderModelSelectItem = (
  item: ModelSelectItem,
  {
    bold = false,
    theme,
    truncate = false,
  }: { bold?: boolean; theme: Theme; truncate?: boolean }
) => (
  <span
    style={{
      alignItems: 'center',
      display: 'flex',
      gap: '8px',
      ...(truncate && { overflow: 'hidden', width: '220px' }),
    }}
  >
    {item.logo && (
      <InferenceLogo
        alt=""
        kind="model"
        mode={getBodyColorMode()}
        style={{ flexShrink: 0, height: '16px', width: '16px' }}
        value={item.logo}
      />
    )}
    <span
      style={{
        ...(bold && { font: theme.font.bold }),
        ...(truncate && {
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }),
      }}
    >
      {item.label}
    </span>
  </span>
);
