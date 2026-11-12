import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import {
  ModelPlaygroundAccessContext,
  ModelPlaygroundModelContext,
  ModelPlaygroundOutputContext,
} from './ModelPlaygroundContext';
import { PlaygroundEmptyState } from './PlaygroundEmptyState';

vi.mock('@akamai/cds-components/react', () => ({
  Button: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick: () => void;
  }) => <button onClick={onClick}>{children}</button>,
}));

vi.mock('../InferencePlatformContext', () => ({
  useInferencePlatform: () => ({ models: [] }),
}));

const renderNotice = (
  access: Partial<React.ContextType<typeof ModelPlaygroundAccessContext>> = {},
  withMessages = false
) =>
  renderWithTheme(
    <ModelPlaygroundAccessContext.Provider
      value={{
        canUsePlayground: false,
        credentialError: '',
        isChecking: false,
        isError: false,
        retry: vi.fn(),
        ...access,
      }}
    >
      <ModelPlaygroundModelContext.Provider
        value={{
          isModelDetailsError: false,
          isModelDetailsLoading: false,
          onModelChange: vi.fn(),
          selectedModel: '',
        }}
      >
        <ModelPlaygroundOutputContext.Provider
          value={{
            isLoading: false,
            messages: withMessages
              ? [{ content: 'Previous response', id: '1', role: 'assistant' }]
              : [],
            streamingMessageId: null,
          }}
        >
          <PlaygroundEmptyState />
        </ModelPlaygroundOutputContext.Provider>
      </ModelPlaygroundModelContext.Provider>
    </ModelPlaygroundAccessContext.Provider>
  );

it('shows checking status without a selected model', () => {
  renderNotice({ isChecking: true });
  expect(screen.getByRole('status')).toHaveTextContent(
    'Checking Playground permissions'
  );
  expect(screen.getByRole('status')).toBeVisible();
});

it('shows denial without a selected model', () => {
  renderNotice();
  expect(screen.getByRole('status')).toHaveTextContent(
    'You do not have permission'
  );
  expect(screen.getByRole('status')).toBeVisible();
});

it('retries a failed permission lookup', async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  renderNotice({ isError: true, retry });
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Unable to check Playground permissions'
  );
  await user.click(screen.getByRole('button', { name: 'Retry permissions' }));
  expect(retry).toHaveBeenCalledOnce();
});

it('keeps the explanation visible with an existing conversation', () => {
  renderNotice({}, true);
  expect(screen.getByRole('status')).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent(
    'You do not have permission'
  );
});
