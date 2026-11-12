import { Drawer as CDSDrawer } from '@akamai/cds-components/react';
import * as React from 'react';
import type { ComponentProps } from 'react';
import { createPortal } from 'react-dom';

export function Drawer(props: ComponentProps<typeof CDSDrawer>) {
  return createPortal(
    <CDSDrawer data-testid="drawer" {...props} />,
    document.body
  );
}
