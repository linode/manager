import React from 'react';

import { Link } from 'src/components/Link';
import {
  CodeSnippetBrowser,
  INFERENCE_BASE_URL_PLACEHOLDER,
} from 'src/features/InferencePlatform/components/CodeSnippetBrowser';

import { Paper, Stack, Typography } from '../../components';
import { HIGHLIGHT_QUICKSTART_EVENT } from './constants';
import styles from './QuickstartSection.module.css';
const QUICKSTART_MODEL_ID = 'gemma-4-26b-a4b-it';
const languages = ['python', 'typescript', 'curl'];

const syntaxHighlightingLanguageMap = {
  curl: 'bash' as const,
  python: 'python' as const,
  typescript: 'typescript' as const,
};

const tabRightBorderWidthByIndex = {
  0: 0,
  1: 0,
  2: 2,
};

const snippets: Record<string, string> = {
  curl: `curl -X POST "${INFERENCE_BASE_URL_PLACEHOLDER}/chat/completions" \\
  -H "Authorization: Bearer \${AKAMAI_API_KEY}" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"${QUICKSTART_MODEL_ID}","messages":[{"role":"user","content":"Write a release note summary."}]}'`,
  python: `import os
from openai import OpenAI

client = OpenAI(
    base_url="${INFERENCE_BASE_URL_PLACEHOLDER}",
    api_key=os.environ["AKAMAI_API_KEY"],
)

response = client.chat.completions.create(
    model="${QUICKSTART_MODEL_ID}",
    messages=[{"role": "user", "content": "Write a release note summary."}],
)

print(response.choices[0].message.content)`,
  typescript: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${INFERENCE_BASE_URL_PLACEHOLDER}",
  apiKey: process.env.AKAMAI_API_KEY,
});

const response = await client.chat.completions.create({
  model: "${QUICKSTART_MODEL_ID}",
  messages: [{ role: "user", content: "Write a release note summary." }],
});

console.log(response.choices[0].message.content);`,
};

const SCROLL_SETTLE_MS = 50;

const SCROLL_MAX_WAIT_MS = 2000;

const HIGHLIGHT_FADE_DOWN_MS = 50;
const HIGHLIGHT_FADE_UP_MS = 350;
const HIGHLIGHT_MIN_OPACITY = 0.5;

export const QuickstartSection = () => {
  const linksRef = React.useRef<HTMLDivElement>(null);
  const browserRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const playHighlight = () => {
      const duration = HIGHLIGHT_FADE_UP_MS + HIGHLIGHT_FADE_DOWN_MS;
      const keyframes: Keyframe[] = [
        { easing: 'ease-in-out', offset: 0, opacity: 1 },
        {
          easing: 'ease-in-out',
          offset: HIGHLIGHT_FADE_DOWN_MS / duration,
          opacity: HIGHLIGHT_MIN_OPACITY,
        },
        { offset: 1, opacity: 1 },
      ];

      for (const el of [linksRef.current, browserRef.current]) {
        el?.animate(keyframes, { duration });
      }
    };

    const handleHighlight = () => {
      let settleTimer: number;

      const finish = () => {
        window.removeEventListener('scroll', onScroll, true);
        window.clearTimeout(settleTimer);
        window.clearTimeout(maxTimer);
        playHighlight();
      };

      const onScroll = () => {
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(finish, SCROLL_SETTLE_MS);
      };

      window.addEventListener('scroll', onScroll, true);
      settleTimer = window.setTimeout(finish, SCROLL_SETTLE_MS);
      const maxTimer = window.setTimeout(finish, SCROLL_MAX_WAIT_MS);
    };

    window.addEventListener(HIGHLIGHT_QUICKSTART_EVENT, handleHighlight);
    return () =>
      window.removeEventListener(HIGHLIGHT_QUICKSTART_EVENT, handleHighlight);
  }, []);

  return (
    <Paper className={styles.quickstartSection} id="developer-quickstart">
      <Stack className={styles.sectionContent} direction="row">
        <Typography className={styles.quickstartSectionHeader3}>
          Developer Quickstart
        </Typography>

        <div className={styles.quickstartSectionLinks} ref={linksRef}>
          <Link
            pendoId={`inference-serverless-code-snippet-browser-get-api-key-${QUICKSTART_MODEL_ID}`}
            style={{ marginBottom: '-1px' }}
            to="/inference-platform/api-key-management"
          >
            Get API Key
          </Link>

          <Link
            external
            pendoId={`inference-serverless-code-snippet-browser-api-docs-${QUICKSTART_MODEL_ID}`}
            to="https://techdocs.akamai.com"
          >
            API Docs
          </Link>
        </div>
      </Stack>

      <div ref={browserRef}>
        <CodeSnippetBrowser
          defaultLanguage="python"
          languages={languages}
          modelId={QUICKSTART_MODEL_ID}
          pendoIdPrefix="inference-serverless-code-snippet-browser"
          snippets={snippets}
          syntaxHighlightingLanguageMap={syntaxHighlightingLanguageMap}
          tabRightBorderWidthByIndex={tabRightBorderWidthByIndex}
          viewMoreEnabled={false}
        />
      </div>
    </Paper>
  );
};
