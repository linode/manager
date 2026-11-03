import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import {
  NETWORK_QUOTA_USAGE_BANNER_TEXT,
  NETWORK_QUOTA_USAGE_METRIC,
} from '../../constants';
import { convertSecondsToOptions } from '../../Utils/utils';
import { TriggerConditions } from './TriggerConditions';

import type { CreateAlertDefinitionForm, MetricCriteriaForm } from '../types';
import type { CloudPulseServiceType, ServiceAlert } from '@linode/api-v4';

const NetworkQuotaBannerTestId = 'network-quota-usage-banner';

const EvaluationPeriodTestId = 'evaluation-period';

const PollingIntervalTestId = 'polling-interval';

const mockServiceAlertMetadata: ServiceAlert = {
  evaluation_period_seconds: [60, 120, 300],
  polling_interval_seconds: [30, 60, 180],
  scope: ['region'],
};

const evaluationPeriodOptions =
  mockServiceAlertMetadata.evaluation_period_seconds.map((value) => ({
    label: convertSecondsToOptions(value),
    value,
  }));

const pollingIntervalOptions =
  mockServiceAlertMetadata.polling_interval_seconds.map((value) => ({
    label: convertSecondsToOptions(value),
    value,
  }));

describe('Trigger Conditions', () => {
  it('should render all the components and names', () => {
    renderWithThemeAndHookFormContext({
      component: (
        <TriggerConditions
          maxScrapingInterval={0}
          name="trigger_conditions"
          serviceMetadata={mockServiceAlertMetadata}
          serviceMetadataError={null}
          serviceMetadataLoading={false}
        />
      ),
    });
    expect(screen.getByLabelText('Evaluation Period')).toBeVisible();
    expect(screen.getByLabelText('Polling Interval')).toBeVisible();
    expect(
      screen.getByText('Trigger alert when all criteria are met for')
    ).toBeVisible();
    expect(screen.getByText('consecutive occurrence(s).')).toBeVisible();
  });

  it('should render the tooltips for the Autocomplete components', () => {
    renderWithThemeAndHookFormContext({
      component: (
        <TriggerConditions
          maxScrapingInterval={0}
          name="trigger_conditions"
          serviceMetadata={mockServiceAlertMetadata}
          serviceMetadataError={null}
          serviceMetadataLoading={false}
        />
      ),
      useFormOptions: {
        defaultValues: {
          serviceType: 'linode',
        },
      },
    });

    const evaluationPeriodContainer = screen.getByTestId(
      EvaluationPeriodTestId
    );
    const evaluationPeriodToolTip = within(evaluationPeriodContainer).getByRole(
      'button',
      {
        name: 'Defines the timeframe for collecting data in polling intervals to understand the service performance. Choose the data lookback period where the thresholds are applied to gather the information impactful for your business.',
      }
    );
    const pollingIntervalContainer = screen.getByTestId(PollingIntervalTestId);
    const pollingIntervalToolTip = within(pollingIntervalContainer).getByRole(
      'button',
      {
        name: 'Choose how often you intend to evaluate the alert condition.',
      }
    );
    expect(evaluationPeriodToolTip).toBeInTheDocument();
    expect(pollingIntervalToolTip).toBeInTheDocument();
  });

  it('should render the Evaluation Period component with options happy path and select an option', async () => {
    renderWithThemeAndHookFormContext<CreateAlertDefinitionForm>({
      component: (
        <TriggerConditions
          maxScrapingInterval={0}
          name="trigger_conditions"
          serviceMetadata={mockServiceAlertMetadata}
          serviceMetadataError={null}
          serviceMetadataLoading={false}
        />
      ),
      useFormOptions: {
        defaultValues: {
          serviceType: 'linode',
        },
      },
    });
    const evaluationPeriodContainer = screen.getByTestId(
      EvaluationPeriodTestId
    );
    const evaluationPeriodInput = within(evaluationPeriodContainer).getByRole(
      'button',
      { name: 'Open' }
    );

    await userEvent.click(evaluationPeriodInput);

    expect(
      await screen.findByRole('option', {
        name: evaluationPeriodOptions[1].label,
      })
    ).toBeVisible();
    expect(
      await screen.findByRole('option', {
        name: evaluationPeriodOptions[2].label,
      })
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole('option', {
        name: evaluationPeriodOptions[0].label,
      })
    );

    expect(
      within(evaluationPeriodContainer).getByRole('combobox')
    ).toHaveAttribute('value', evaluationPeriodOptions[0].label);
  });

  it('should render the Polling Interval component with options happy path and select an option', async () => {
    renderWithThemeAndHookFormContext<CreateAlertDefinitionForm>({
      component: (
        <TriggerConditions
          maxScrapingInterval={0}
          name="trigger_conditions"
          serviceMetadata={mockServiceAlertMetadata}
          serviceMetadataError={null}
          serviceMetadataLoading={false}
        />
      ),
      useFormOptions: {
        defaultValues: {
          serviceType: 'linode',
        },
      },
    });
    const pollingIntervalContainer = screen.getByTestId(PollingIntervalTestId);
    const pollingIntervalInput = within(pollingIntervalContainer).getByRole(
      'button',
      { name: 'Open' }
    );

    await userEvent.click(pollingIntervalInput);

    expect(
      await screen.findByRole('option', {
        name: pollingIntervalOptions[1].label,
      })
    ).toBeVisible();

    expect(
      await screen.findByRole('option', {
        name: pollingIntervalOptions[2].label,
      })
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole('option', {
        name: pollingIntervalOptions[0].label,
      })
    );
    expect(
      within(pollingIntervalContainer).getByRole('combobox')
    ).toHaveAttribute('value', pollingIntervalOptions[0].label);
  });

  it('should be able to show the options that are greater than or equal to max scraping Interval', async () => {
    renderWithThemeAndHookFormContext({
      component: (
        <TriggerConditions
          maxScrapingInterval={120}
          name="trigger_conditions"
          serviceMetadata={mockServiceAlertMetadata}
          serviceMetadataError={null}
          serviceMetadataLoading={false}
        />
      ),
      useFormOptions: {
        defaultValues: {
          serviceType: 'linode',
        },
      },
    });
    const evaluationPeriodContainer = screen.getByTestId(
      EvaluationPeriodTestId
    );
    const evaluationPeriodInput = within(evaluationPeriodContainer).getByRole(
      'button',
      { name: 'Open' }
    );

    await userEvent.click(evaluationPeriodInput);

    expect(
      screen.queryByText(evaluationPeriodOptions[0].label)
    ).not.toBeInTheDocument();

    const pollingIntervalContainer = screen.getByTestId(PollingIntervalTestId);
    const pollingIntervalInput = within(pollingIntervalContainer).getByRole(
      'button',
      { name: 'Open' }
    );
    await userEvent.click(pollingIntervalInput);
    expect(
      screen.queryByText(pollingIntervalOptions[0].label)
    ).not.toBeInTheDocument();
  });

  describe('Network quota usage banner', () => {
    const buildRule = (metric: MetricCriteriaForm['metric']) => ({
      aggregate_function: 'avg' as const,
      dimension_filters: [],
      metric,
      operator: 'gt' as const,
      threshold: 80,
    });

    const renderTriggerConditionsWithRules = (
      serviceType: CloudPulseServiceType | null,
      rules: MetricCriteriaForm[]
    ) =>
      renderWithThemeAndHookFormContext<CreateAlertDefinitionForm>({
        component: (
          <TriggerConditions
            maxScrapingInterval={0}
            name="trigger_conditions"
            serviceMetadata={mockServiceAlertMetadata}
            serviceMetadataError={null}
            serviceMetadataLoading={false}
          />
        ),
        useFormOptions: {
          defaultValues: {
            rule_criteria: { rules },
            serviceType,
          },
        },
      });

    it('should show the banner when the network quota metric is selected for linode', () => {
      renderTriggerConditionsWithRules('linode', [
        buildRule(NETWORK_QUOTA_USAGE_METRIC),
      ]);

      expect(screen.getByTestId(NetworkQuotaBannerTestId)).toBeVisible();
      expect(screen.getByText(NETWORK_QUOTA_USAGE_BANNER_TEXT)).toBeVisible();
    });

    it('should show the banner when the network quota metric is combined with other metrics', () => {
      renderTriggerConditionsWithRules('linode', [
        buildRule(NETWORK_QUOTA_USAGE_METRIC),
        buildRule('system_cpu_utilization_percent'),
      ]);

      expect(screen.getByTestId(NetworkQuotaBannerTestId)).toBeVisible();
    });

    it('should not show the banner when only other metrics are selected', () => {
      renderTriggerConditionsWithRules('linode', [
        buildRule('system_cpu_utilization_percent'),
      ]);

      expect(
        screen.queryByTestId(NetworkQuotaBannerTestId)
      ).not.toBeInTheDocument();
    });

    it('should not show the banner when no metric is selected', () => {
      renderTriggerConditionsWithRules('linode', [buildRule(null)]);

      expect(
        screen.queryByTestId(NetworkQuotaBannerTestId)
      ).not.toBeInTheDocument();
    });

    it('should not show the banner for a non-linode service even with the quota metric', () => {
      renderTriggerConditionsWithRules('nodebalancer', [
        buildRule(NETWORK_QUOTA_USAGE_METRIC),
      ]);

      expect(
        screen.queryByTestId(NetworkQuotaBannerTestId)
      ).not.toBeInTheDocument();
    });
  });
});
