/* eslint-disable react-hooks/rules-of-hooks */
import React, { useState } from 'react';

import { HideShowMultilineText } from './HideShowMultilineText';

import type { Meta, StoryObj } from '@storybook/react-vite';

const meta: Meta<typeof HideShowMultilineText> = {
  component: HideShowMultilineText,
  title: 'Components/Input/Hide Show Multiline Text',
};

type Story = StoryObj<typeof HideShowMultilineText>;

export const Default: Story = {
  render: (args) => {
    const [value, setValue] = useState('line 1\nline 2\nline 3');
    return (
      <HideShowMultilineText
        {...args}
        onChange={(e) => {
          if (args.onChange) {
            args.onChange(e);
          }
          setValue(e.target.value);
        }}
        rows={6}
        value={args.value ?? value}
      />
    );
  },
};

export default meta;
