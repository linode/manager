import { isOSMac } from '@linode/utilities';
import React from 'react';

export const useGlobalKeyboardListener = () => {
  const [goToOpen, setGoToOpen] = React.useState(false);

  const keyboardListener = React.useCallback(
    (event: KeyboardEvent) => {
      const letterForGoToOpen = 'K';
      const modifierKey = isOSMac ? 'ctrlKey' : 'altKey';
      if (event[modifierKey] && event.shiftKey) {
        switch (event.key) {
          case letterForGoToOpen:
            setGoToOpen(!goToOpen);
            break;
        }
      }
    },

    [goToOpen]
  );

  React.useEffect(() => {
    document.addEventListener('keydown', keyboardListener);
    return () => {
      document.removeEventListener('keydown', keyboardListener);
    };
  }, [keyboardListener]);

  return { goToOpen, setGoToOpen };
};
