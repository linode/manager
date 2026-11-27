import React from 'react';

import { useFlags } from 'src/hooks/useFlags';

import { Stack, Typography } from '../components';
import { useHasInferenceEngagement } from '../hooks/useHasInferenceEngagement';
import { useInferencePlatform } from '../InferencePlatformContext';
import { mergeInferenceModel } from '../ModelLibrary/modelLibraryUtils';
import { BenchmarkBannerSection } from './BenchmarkBannerSection';
import styles from './Dashboard.module.css';
import { FeaturedModelsSection } from './FeaturedModelsSection';
import { LearnSection } from './LearnSection';
import { ModelExploreCardsSection } from './ModelExploreCardsSection';
import { PromoCardsSection } from './PromoCardsSection';
import { QuickstartSection } from './QuickstartSection';
import { QuotaSpendSection } from './QuotaSpendSection';
import { SpeedrunSection } from './SpeedrunSection';
import { UsageSection } from './UsageSection';
import { UsageSectionSkeleton } from './UsageSection/UsageSectionSkeleton';

/**
 * Model ids to feature on the Serverless dashboard, in display order. Any id
 * the API doesn't currently return is skipped and its slot is filled with the
 * next available model from the list.
 */
const FEATURED_MODEL_IDS = ['kimi-k3', 'glm-5.3', 'deepseek-v4.1-flash'];

/** Number of model cards to feature on the Serverless dashboard. */
const FEATURED_MODEL_COUNT = 3;

export const Dashboard = () => {
  const flags = useFlags();
  const { isModelsLoading, models: rawModels } = useInferencePlatform();

  // Hide the Token Usage chart until the account has an API key or any usage,
  // so brand-new customers don't see an empty "no data" chart. While resolving,
  // a height-matched skeleton reserves the space to avoid a layout jump.
  const { hasEngagement, isLoading: isEngagementLoading } =
    useHasInferenceEngagement();

  const featuredModels = React.useMemo(() => {
    const merged = rawModels.map(mergeInferenceModel);
    // Start with the curated models (in order), skipping ids the API doesn't
    // return. Then top up to FEATURED_MODEL_COUNT with the next models from
    // the list that aren't already featured, so the row is always full.
    const byId = new Map(merged.map((model) => [model.id, model]));
    const featured = FEATURED_MODEL_IDS.map((id) => byId.get(id)).filter(
      (model): model is (typeof merged)[number] => Boolean(model)
    );
    const featuredIds = new Set(featured.map((model) => model.id));
    for (const model of merged) {
      if (featured.length >= FEATURED_MODEL_COUNT) {
        break;
      }
      if (!featuredIds.has(model.id)) {
        featured.push(model);
        featuredIds.add(model.id);
      }
    }
    return featured.slice(0, FEATURED_MODEL_COUNT);
  }, [rawModels]);

  return (
    <Stack className={styles.dashboard}>
      <ModelExploreCardsSection />
      <SpeedrunSection />
      {(isEngagementLoading || hasEngagement) && (
        <div className={styles.usageGroup}>
          {flags.inference2026LA && (
            <Typography className={styles.usageGroupTitle} component="h2">
              Metrics
            </Typography>
          )}
          {isEngagementLoading ? (
            <UsageSectionSkeleton />
          ) : (
            <>
              <UsageSection />
              {flags.inference2026LA && <QuotaSpendSection />}
            </>
          )}
        </div>
      )}
      <FeaturedModelsSection
        isLoading={isModelsLoading}
        models={featuredModels}
      />
      <QuickstartSection />
      <PromoCardsSection />
      <LearnSection />
      <BenchmarkBannerSection />
    </Stack>
  );
};
