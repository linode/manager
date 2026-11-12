import { Box, List, omittedProps } from '@linode/ui';
import { styled } from '@mui/material/styles';
import React, { useRef } from 'react';

import { CopyableTextField } from 'src/components/CopyableTextField/CopyableTextField';

const maxHeight = 200;

interface Props {
  values: string[];
}

export const CopyableList = ({ values }: Props) => {
  const listRef = useRef<HTMLUListElement>(null);
  const currentListHeight = listRef?.current?.clientHeight || 0;

  return (
    <Box>
      <StyledBoxShadowWrapper
        displayShadow={currentListHeight > maxHeight}
        sx={(theme) => ({
          backgroundColor: theme.bg.main,
          border: `1px solid ${
            theme.name === 'light'
              ? theme.tokens.color.Neutrals[40]
              : theme.tokens.color.Neutrals.Black
          }`,
          minHeight: '34px',
        })}
      >
        <StyledScrollBox maxHeight={`${maxHeight}px`}>
          <StyledCopyableList ref={listRef}>
            {values?.map((value, index) => (
              <CopyableTextField
                hideLabel
                key={index}
                label="copyable-list-row"
                sx={{ border: 'none', maxWidth: '100%' }}
                value={value}
              />
            ))}
          </StyledCopyableList>
        </StyledScrollBox>
      </StyledBoxShadowWrapper>
    </Box>
  );
};

export const StyledScrollBox = styled(Box, {
  label: 'scroll-box',
})<{ maxHeight: string }>(({ maxHeight }) => ({
  maxHeight: `${maxHeight}px`,
  overflow: 'auto',
}));

export const StyledBoxShadowWrapper = styled(Box, {
  label: 'box-shadow-wrapper',
  shouldForwardProp: omittedProps(['displayShadow']),
})<{ displayShadow: boolean }>(({ displayShadow, theme }) => ({
  '&:after': {
    bottom: 0,
    content: '""',
    height: '15px',
    position: 'absolute',
    width: '100%',
    ...(displayShadow && {
      boxShadow: `${theme.color.boxShadow} 0px -15px 10px -10px inset`,
    }),
  },
  position: 'relative',
}));

export const StyledCopyableList = styled(List, {
  label: 'copyable-list',
})(({ theme }) => ({
  background: theme.name === 'light' ? theme.bg.main : theme.bg.app,
}));
