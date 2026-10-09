import React from 'react';

import { Link } from 'src/components/Link';
import { CodeSnippetBrowser } from 'src/features/InferencePlatform/components/CodeSnippetBrowser';

import { Paper, Stack, Typography } from '../../components';
import { HIGHLIGHT_QUICKSTART_EVENT } from './constants';
import styles from './QuickstartSection.module.css';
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
  curl: `curl -X POST "https://api.akamai-inference.com/v1/chat/completions" \\
  -H "Authorization: Bearer \${AKAMAI_API_KEY}" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"gemma-4-26b-a4b-it","messages":[{"role":"user","content":"Write a release note summary."}]}'`,
  python: `import os

from openai import OpenAI

client = OpenAI(
    base_url="https://api.akamai-inference.com/v1",
    api_key=os.environ["AKAMAI_API_KEY"],
)

response = client.chat.completions.create(
    model="gemma-4-26b-a4b-it",
    messages=[{"role": "user", "content": "Write a release note summary."}],
)

print(response.choices[0].message.content)`,
  typescript: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://api.akamai-inference.com/v1",
  apiKey: process.env.AKAMAI_API_KEY,
});

const response = await client.chat.completions.create({
  model: "gemma-4-26b-a4b-it",
  messages: [{ role: "user", content: "Write a release note summary." }],
});

console.log(response.choices[0].message.content);`,
};

/**
 * Event other sections (e.g. the Get Started cards) dispatch on `window` to
 * flash-highlight this section after scrolling to it. See `constants.ts`.
 */

// Wait for the smooth scroll to settle before pulsing, so it isn't missed
// while the section is still off-screen.
const SCROLL_SETTLE_MS = 50; // no scroll movement for this long => scroll ended
const SCROLL_MAX_WAIT_MS = 2000; // safety cap if the scroll never settles

// Opacity pulse: 100% -> 80% over 700ms, then 80% -> 100% over 1000ms.
const HIGHLIGHT_FADE_DOWN_MS = 50;
const HIGHLIGHT_FADE_UP_MS = 350;
const HIGHLIGHT_MIN_OPACITY = 0.5;

export const QuickstartSection = () => {
  // Everything except the "Developer Quickstart" label pulses on highlight.
  const linksRef = React.useRef<HTMLDivElement>(null);
  const browserRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const playHighlight = () => {
      const duration = HIGHLIGHT_FADE_DOWN_MS + HIGHLIGHT_FADE_UP_MS;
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

    // Fire `playHighlight` once the page stops scrolling (or after a cap).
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

      // Capture phase catches scroll from the window or any scrollable ancestor.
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
            style={{ marginBottom: '-1px' }}
            to="/inference-platform/api-key-management"
          >
            Get API Key
          </Link>

          <Link external to="https://techdocs.akamai.com">
            API Docs
          </Link>
        </div>
      </Stack>

      <div ref={browserRef}>
        <CodeSnippetBrowser
          defaultLanguage="python"
          languages={languages}
          snippets={snippets}
          syntaxHighlightingLanguageMap={syntaxHighlightingLanguageMap}
          tabRightBorderWidthByIndex={tabRightBorderWidthByIndex}
          viewMoreEnabled={false}
        />
      </div>
    </Paper>
  );
};
