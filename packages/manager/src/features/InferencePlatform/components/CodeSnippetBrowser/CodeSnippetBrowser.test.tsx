import '@testing-library/jest-dom';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { CodeSnippetBrowser } from './CodeSnippetBrowser';

describe('CodeSnippetBrowser Pendo selectors', () => {
  it.each([
    ['inference-serverless-code-snippet-browser', 'gemma-4-26b-a4b-it'],
    ['inference-model-details-code-snippet-browser', 'test-model'],
  ])('scopes the %s copy selector to the button', (pendoIdPrefix, modelId) => {
    const { container, queryByText } = renderWithTheme(
      <CodeSnippetBrowser
        languages={['curl']}
        modelId={modelId}
        pendoIdPrefix={pendoIdPrefix}
        snippets={{ curl: 'curl https://example.com' }}
        syntaxHighlightingLanguageMap={{ curl: 'bash' }}
        viewMoreEnabled={false}
      />
    );

    const scope = container.querySelector(
      `[data-pendo-snippet-copy="${pendoIdPrefix}-copy-code-${modelId}"]`
    );
    const copyButton = scope?.querySelector('[data-qa-copy-btn]');

    expect(scope).toBeInTheDocument();
    expect(scope).not.toHaveAttribute('data-pendo-id');
    expect(copyButton).toBeInTheDocument();
    expect(copyButton).toHaveAttribute('type', 'button');
    expect(
      container.querySelector(
        `[data-pendo-id="${pendoIdPrefix}-${modelId}-curl"]`
      )
    ).toBeInTheDocument();
    expect(queryByText('VIEW MORE')).not.toBeInTheDocument();
  });
});
