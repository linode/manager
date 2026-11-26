import { screen } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { ModelPlaygroundOutputContext } from './ModelPlaygroundContext';
import { OutputBox } from './OutputBox';

import type { Message } from './ModelPlaygroundContext';

const previousPrompt = 'Previous prompt';

vi.mock('@akamai/cds-components/react', () => ({
  NotificationBanner: ({ text }: { text: string }) => <div>{text}</div>,
  Tooltip: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));
vi.mock('@akamai/cds-components/react/Tooltip', () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));
vi.mock('../components/Markdown/Markdown', () => ({
  Markdown: ({ textOrMarkdown }: { textOrMarkdown: string }) => (
    <div>{textOrMarkdown}</div>
  ),
}));
vi.mock('./PlaygroundEmptyState', () => ({ PlaygroundEmptyState: () => null }));
vi.mock('./ClearOutputButton', () => ({
  ClearOutputButton: () => <button type="button">Clear output</button>,
}));

const renderOutput = (
  credentialStatus = '',
  messages: Message[] = [
    { id: 'previous', role: 'user', content: previousPrompt },
  ]
) =>
  renderWithTheme(
    <ModelPlaygroundOutputContext.Provider
      value={{
        credentialStatus,
        isLoading: true,
        streamingMessageId: null,
        messages,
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

it.each(['', 'Describe this image'])(
  'shows submitted user images alongside prompt text %j without removal controls',
  (content) => {
    renderOutput('', [
      {
        attachments: [
          {
            file: new File(['image'], 'photo.png', { type: 'image/png' }),
            id: 'photo',
            name: 'photo.png',
            previewUrl: 'blob:photo',
          },
        ],
        content,
        id: 'user-image',
        role: 'user',
      },
    ]);
    expect(screen.getByRole('img', { name: 'photo.png' })).toHaveAttribute(
      'src',
      'blob:photo'
    );
    if (content) expect(screen.getByText(content)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Remove photo.png' })
    ).not.toBeInTheDocument();
  }
);
