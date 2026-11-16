import * as React from 'react';

import type { PartialEventMap } from '../types';

export const tfa: PartialEventMap<'tfa'> = {
  tfa_disabled: {
    notification: () => (
      <>
        Multi-factor authentication has been <strong>disabled</strong>.
      </>
    ),
  },
  tfa_enabled: {
    notification: () => (
      <>
        Multi-factor authentication has been <strong>enabled</strong>.
      </>
    ),
  },
};
