import { Box, Paper } from '@linode/ui';
import React from 'react';

import { CodeBlock } from 'src/components/CodeBlock/CodeBlock';
import { SegmentedToggle } from 'src/features/InferencePlatform/components/SegmentedToggle/SegmentedToggle';
import {
  getInferenceBaseUrl,
  INFERENCE_BASE_URL_PLACEHOLDER,
} from 'src/features/InferencePlatform/inferenceService';

import styles from './CodeSnippetBrowser.module.css';

import type { SupportedLanguage } from 'src/utilities/syntax-highlighter';

export interface CodeSnippetBrowserProps {
  defaultLanguage?: string;
  languages: string[];
  modelId: string;
  pendoIdPrefix: string;
  snippets: Record<string, string>;
  syntaxHighlightingLanguageMap: Record<string, SupportedLanguage>;
  textAreaHeight?: number;
  viewMoreEnabled?: boolean;
}

interface ViewSizeToggleButtonProps {
  label: string;
  onClick: () => void;
  pendoId?: string;
}

const ViewSizeToggleButton = ({
  label,
  onClick,
  pendoId,
}: ViewSizeToggleButtonProps) => {
  return (
    <button
      className={styles.toggleButton}
      data-pendo-id={pendoId}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
};

const capitalize = (value: string) =>
  value === 'curl' ? value : value.charAt(0).toUpperCase() + value.slice(1);

export const CodeSnippetBrowser = ({
  languages,
  modelId,
  pendoIdPrefix,
  snippets,
  syntaxHighlightingLanguageMap,
  defaultLanguage,
  textAreaHeight = 158,
  viewMoreEnabled = true,
}: CodeSnippetBrowserProps) => {
  const firstLanguage = languages[0];
  const [language, setLanguage] = React.useState<string>(
    defaultLanguage || firstLanguage || ''
  );
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [shortSnippets, setShortSnippets] = React.useState<
    Record<string, boolean>
  >({});
  const contentBoxRef = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    if (!contentBoxRef.current) {
      return;
    }
    const fits = contentBoxRef.current.scrollHeight <= textAreaHeight;
    setShortSnippets((previous) => {
      if (previous[language] === fits) {
        return previous;
      }
      return { ...previous, [language]: fits };
    });
  }, [language, textAreaHeight]);

  const baseUrl = getInferenceBaseUrl();
  const code = snippets[language]?.replace(
    new RegExp(INFERENCE_BASE_URL_PLACEHOLDER, 'g'),
    baseUrl
  );

  const alwaysExpanded = shortSnippets[language] ?? false;
  const effectivelyExpanded = !viewMoreEnabled || isExpanded || alwaysExpanded;

  return (
    <Paper sx={{ borderRadius: 1 }}>
      <div className={styles.tabStrip}>
        <SegmentedToggle
          onSelect={setLanguage}
          options={languages.map((tab) => ({
            label: capitalize(tab),
            pendoId: `${pendoIdPrefix}-${modelId}-${tab}`,
            value: tab,
          }))}
          selectedValue={language}
        />
      </div>

      <Paper className={styles.innerPaper}>
        <Box
          className={styles.contentBox}
          ref={contentBoxRef}
          sx={{
            height: effectivelyExpanded ? 'auto' : textAreaHeight,
            overflowY: effectivelyExpanded ? 'visible' : 'hidden',
          }}
        >
          <Box
            data-pendo-snippet-copy={`${pendoIdPrefix}-copy-code-${modelId}`}
          >
            <CodeBlock
              code={code}
              language={syntaxHighlightingLanguageMap[language]}
              showLineNumbers={false}
            />
          </Box>

          {viewMoreEnabled && !effectivelyExpanded && (
            <div
              className={styles.fadeOverlay}
              style={{ height: textAreaHeight / 1.25 }}
            >
              <ViewSizeToggleButton
                label="VIEW MORE"
                onClick={() => setIsExpanded(true)}
                pendoId={`${pendoIdPrefix}-view-more-${modelId}`}
              />
            </div>
          )}
        </Box>

        {viewMoreEnabled && isExpanded && !alwaysExpanded && (
          <div className={styles.viewLessContainer}>
            <ViewSizeToggleButton
              label="VIEW LESS"
              onClick={() => setIsExpanded(false)}
            />
          </div>
        )}
      </Paper>
    </Paper>
  );
};
