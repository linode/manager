import { InputAdornment } from '@linode/ui';
import { TextField } from '@linode/ui';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { styled } from '@mui/material/styles';
import * as React from 'react';

import type { TextFieldProps } from '@linode/ui';
export const HideShowMultilineText = (props: TextFieldProps) => {
  const [hidden, setHidden] = React.useState(true);

  const toggle = () => setHidden((prev) => !prev);

  return (
    <StyledTextField
      {...props}
      autoComplete="off"
      dataAttrs={{
        'data-qa-hide': hidden,
      }}
      hidden={hidden}
      multiline
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment
              position="start"
              sx={{ alignSelf: 'flex-start', mt: 1 }}
            >
              {hidden ? (
                <Visibility onClick={toggle} />
              ) : (
                <VisibilityOff onClick={toggle} />
              )}
            </InputAdornment>
          ),
        },
      }}
    />
  );
};

const StyledTextField = styled(TextField, {
  shouldForwardProp: (prop) => prop !== 'hidden',
})<{ hidden: boolean }>(({ hidden }) => ({
  '& textarea': {
    WebkitTextSecurity: hidden ? 'disc' : 'none',
    overflowWrap: 'anywhere',
    whiteSpace: 'pre-wrap',
  },
}));
