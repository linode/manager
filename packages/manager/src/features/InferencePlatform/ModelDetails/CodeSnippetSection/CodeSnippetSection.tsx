import React from 'react';

import { Link } from 'src/components/Link';
import {
  CodeSnippetBrowser,
  INFERENCE_BASE_URL_PLACEHOLDER,
} from 'src/features/InferencePlatform/components/CodeSnippetBrowser';

import { Box, Paper, Typography } from '../../components';
import styles from './CodeSnippetSection.module.css';

interface CodeSnippetSectionProps {
  modelId: string;
}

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

const buildSnippets = (modelId: string): Record<string, string> => ({
  curl: `curl -X POST "${INFERENCE_BASE_URL_PLACEHOLDER}/chat/completions" \\
    -H "Authorization: Bearer \${AKAMAI_API_KEY}" \\
    -H "Content-Type: application/json" \\
    -d '{"model": "${modelId}", "messages": [{"role": "user", "content": "Write a release note summary."}]}'`,
  python: `import os
from openai import OpenAI

client = OpenAI(
    base_url="${INFERENCE_BASE_URL_PLACEHOLDER}",
    api_key=os.environ["AKAMAI_API_KEY"],
)

response = client.chat.completions.create(
    model="${modelId}",
    messages=[{"role": "user", "content": "Write a release note summary."}]
)

print(response.choices[0].message.content)`,
  typescript: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${INFERENCE_BASE_URL_PLACEHOLDER}",
  apiKey: process.env.AKAMAI_API_KEY,
});

const response = await client.chat.completions.create({
  model: "${modelId}",
  messages: [{ role: "user", content: "Write a release note summary." }],
});

console.log(response.choices[0].message.content);`,
});

export const CodeSnippetSection = ({ modelId }: CodeSnippetSectionProps) => {
  const snippets = React.useMemo(
    () => buildSnippets(modelId || 'model-id'),
    [modelId]
  );

  return (
    <Paper className={styles.paper}>
      <Box className={styles.headerRow}>
        <Typography className={styles.title} component="h3">
          Serverless API
        </Typography>

        <Box className={styles.linksRow}>
          <Link
            pendoId={`inference-model-details-code-snippet-browser-get-api-key-${modelId}`}
            to="/inference-platform/api-key-management"
          >
            Get API Key
          </Link>
          <Link
            className={styles.docsLink}
            external
            pendoId={`inference-model-details-code-snippet-browser-api-docs-${modelId}`}
            to="https://techdocs.akamai.com"
          >
            API Docs
          </Link>
        </Box>
      </Box>

      <CodeSnippetBrowser
        defaultLanguage="typescript"
        languages={languages}
        modelId={modelId}
        pendoIdPrefix="inference-model-details-code-snippet-browser"
        snippets={snippets}
        syntaxHighlightingLanguageMap={syntaxHighlightingLanguageMap}
        tabRightBorderWidthByIndex={tabRightBorderWidthByIndex}
        textAreaHeight={90}
        viewMoreEnabled
      />
    </Paper>
  );
};
