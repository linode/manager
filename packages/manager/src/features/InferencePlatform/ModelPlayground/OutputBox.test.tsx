import { screen } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { ModelPlaygroundOutputContext } from './ModelPlaygroundContext';
import { OutputBox } from './OutputBox';

const previousPrompt = 'Previous prompt';

vi.mock('@akamai/cds-components/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@akamai/cds-components/react')>()),
  NotificationBanner: ({ text }: { text: string }) => <div>{text}</div>,
}));
vi.mock('./PlaygroundEmptyState', () => ({ PlaygroundEmptyState: () => null }));
vi.mock('./ClearOutputButton', () => ({
  ClearOutputButton: () => <button type="button">Clear output</button>,
}));

const renderOutput = (credentialStatus = '') =>
  renderWithTheme(
    <ModelPlaygroundOutputContext.Provider
      value={{
        credentialStatus,
        isLoading: true,
        streamingMessageId: null,
        messages: [{ id: 'previous', role: 'user', content: previousPrompt }],
      }}
    >
      <OutputBox />
    </ModelPlaygroundOutputContext.Provider>
  );

it('shows a credential status banner alongside the conversation', () => {
  const message = 'Preparing your Playground API key...';
  renderOutput(message);
  expect(screen.getByRole('status')).toHaveTextContent(message);
  expect(screen.getByRole('status')).toHaveTextContent(
    'Your prompt will be sent to the model once the key is ready.'
  );
  expect(screen.getByText(previousPrompt)).toBeVisible();
});

it('does not show the key banner while only the model request is pending', () => {
  renderOutput();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
