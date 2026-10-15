import { linodeFactory } from '@linode/utilities';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { CLUSTERS_TOOLTIP_TEXT } from '../Utils/constants';
import { CloudPulseResourcesSelect } from './CloudPulseResourcesSelect';

const queryMocks = vi.hoisted(() => ({
  useResourcesQuery: vi.fn().mockReturnValue({}),
}));

vi.mock('src/queries/cloudpulse/resources', async () => {
  const actual = await vi.importActual('src/queries/cloudpulse/resources');
  return {
    ...actual,
    useResourcesQuery: queryMocks.useResourcesQuery,
  };
});

const mockResourceHandler = vi.fn();
const SELECT_ALL = 'Select All';
const ARIA_SELECTED = 'aria-selected';
const ARIA_DISABLED = 'aria-disabled';

describe('CloudPulseResourcesSelect component tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    linodeFactory.resetSequenceNumber();
  });

  it('renders with the correct label and placeholder', () => {
    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={'us-east'}
        resourceType={'linode'}
      />
    );

    expect(screen.getByLabelText('Resources')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Select Resources')).toBeInTheDocument();
  });

  it('renders with the tooltip-text for lke service', async () => {
    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Clusters"
        region={'us-east'}
        resourceType={'lke'}
      />
    );

    expect(
      screen.getByRole('button', { name: CLUSTERS_TOOLTIP_TEXT })
    ).toBeVisible();
  });

  it('should render disabled component if the props are undefined or regions and service type does not have any resources', () => {
    renderWithTheme(
      <CloudPulseResourcesSelect
        disabled
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={undefined}
        resourceType={undefined}
      />
    );

    expect(screen.getByTestId('textfield-input')).toBeDisabled();
  });

  it('should render resources', async () => {
    const mockLinodes = linodeFactory.buildList(2);

    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockLinodes,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={'us-east'}
        resourceType="linode"
      />
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));

    // Check for the actual linode labels from the mock data
    expect(
      await screen.findByRole('option', { name: mockLinodes[0].label })
    ).toBeInTheDocument();

    expect(
      await screen.findByRole('option', { name: mockLinodes[1].label })
    ).toBeInTheDocument();
  });

  it('should be able to select all resources if resource selection limit is higher than number of resources', async () => {
    const mockLinodes = linodeFactory.buildList(2);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockLinodes,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={'us-east'}
        resourceType={'linode'}
      />
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));
    await userEvent.click(
      await screen.findByRole('option', { name: SELECT_ALL })
    );

    // Check that both resources are selected
    expect(
      await screen.findByRole('option', { name: mockLinodes[0].label })
    ).toHaveAttribute(ARIA_SELECTED, 'true');
    expect(
      await screen.findByRole('option', { name: mockLinodes[1].label })
    ).toHaveAttribute(ARIA_SELECTED, 'true');
  });

  it('should be able to deselect the selected resources', async () => {
    const mockLinodes = linodeFactory.buildList(2);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockLinodes,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={'us-east'}
        resourceType={'linode'}
      />
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));
    await userEvent.click(
      await screen.findByRole('option', { name: SELECT_ALL })
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'Deselect All' })
    );

    // Check that both resources are deselected
    expect(
      await screen.findByRole('option', { name: mockLinodes[0].label })
    ).toHaveAttribute(ARIA_SELECTED, 'false');
    expect(
      await screen.findByRole('option', { name: mockLinodes[1].label })
    ).toHaveAttribute(ARIA_SELECTED, 'false');
  });

  it('should select multiple resources', async () => {
    const mockLinodes = linodeFactory.buildList(3);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockLinodes,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={'us-east'}
        resourceType={'linode'}
      />
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));
    await userEvent.click(
      await screen.findByRole('option', { name: mockLinodes[0].label })
    );
    await userEvent.click(
      await screen.findByRole('option', { name: mockLinodes[1].label })
    );

    // Check that the correct resources are selected/not selected
    expect(
      await screen.findByRole('option', { name: mockLinodes[0].label })
    ).toHaveAttribute(ARIA_SELECTED, 'true');
    expect(
      await screen.findByRole('option', { name: mockLinodes[1].label })
    ).toHaveAttribute(ARIA_SELECTED, 'true');
    expect(
      await screen.findByRole('option', { name: mockLinodes[2].label })
    ).toHaveAttribute(ARIA_SELECTED, 'false');
    expect(
      await screen.findByRole('option', { name: SELECT_ALL })
    ).toHaveAttribute(ARIA_SELECTED, 'false');
  });

  it('Should select the default resource returned from preferences', () => {
    const mockLinodes = linodeFactory.buildList(2);
    const defaultId = '12';

    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockLinodes,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        defaultValue={[defaultId]}
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={'us-east'}
        resourceType={'linode'}
        savePreferences
      />
    );

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('selects All API Keys without saved preferences for inference', async () => {
    const mockApiKeys = linodeFactory.buildList(2);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockApiKeys,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="API Keys"
        resourceType="inference"
      />
    );

    expect(mockResourceHandler).toHaveBeenCalledWith([
      { id: 'all_api_keys', label: 'All API Keys' },
    ]);

    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));
    // All API Keys is selected and individual keys are disabled
    expect(
      screen.getByRole('option', { name: 'All API Keys' })
    ).toHaveAttribute(ARIA_SELECTED, 'true');
    expect(
      screen.getByRole('option', { name: mockApiKeys[0].label })
    ).toHaveAttribute(ARIA_SELECTED, 'false');
    expect(
      screen.getByRole('option', { name: mockApiKeys[0].label })
    ).toHaveAttribute(ARIA_DISABLED, 'true');
    expect(
      screen.getByRole('option', { name: mockApiKeys[1].label })
    ).toHaveAttribute(ARIA_DISABLED, 'true');
    // The generic Select All option is replaced by All API Keys
    expect(
      screen.queryByRole('option', { name: SELECT_ALL })
    ).not.toBeInTheDocument();
  });

  it('deselecting All API Keys enables individual keys and selecting one disables All API Keys', async () => {
    const user = userEvent.setup();
    const mockApiKeys = linodeFactory.buildList(2);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockApiKeys,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="API Keys"
        resourceType="inference"
      />
    );

    await user.click(await screen.findByRole('button', { name: 'Open' }));

    // Deselect All API Keys
    await user.click(
      await screen.findByRole('option', { name: 'All API Keys' })
    );
    expect(
      screen.getByRole('option', { name: 'All API Keys' })
    ).toHaveAttribute(ARIA_SELECTED, 'false');
    // Individuals are now enabled
    expect(
      screen.getByRole('option', { name: mockApiKeys[0].label })
    ).toHaveAttribute(ARIA_DISABLED, 'false');

    // Select an individual key, All API Keys becomes disabled
    await user.click(
      await screen.findByRole('option', { name: mockApiKeys[0].label })
    );
    expect(
      screen.getByRole('option', { name: mockApiKeys[0].label })
    ).toHaveAttribute(ARIA_SELECTED, 'true');
    expect(
      screen.getByRole('option', { name: 'All API Keys' })
    ).toHaveAttribute(ARIA_DISABLED, 'true');
  });

  it('honors saved individual API key preferences for inference', async () => {
    const mockApiKeys = linodeFactory.buildList(2);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockApiKeys,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        defaultValue={[String(mockApiKeys[0].id)]}
        handleResourcesSelection={mockResourceHandler}
        label="API Keys"
        resourceType="inference"
        savePreferences
      />
    );

    expect(mockResourceHandler).toHaveBeenCalledWith([mockApiKeys[0]]);

    await userEvent.click(await screen.findByRole('button', { name: 'Open' }));
    // All API Keys is disabled while an individual key is selected
    expect(
      screen.getByRole('option', { name: 'All API Keys' })
    ).toHaveAttribute(ARIA_DISABLED, 'true');
  });

  it('returns API keys to a clean empty state when the model filter changes', async () => {
    const user = userEvent.setup();
    const mockApiKeys = linodeFactory.buildList(2);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockApiKeys,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    const Harness = () => {
      const [modelFilter, setModelFilter] = React.useState<string[]>([
        'all_models',
      ]);
      return (
        <>
          <button
            data-testid="change-model"
            onClick={() => setModelFilter(['model-1'])}
            type="button"
          >
            change model
          </button>
          <CloudPulseResourcesSelect
            handleResourcesSelection={mockResourceHandler}
            label="API Keys"
            resourceType="inference"
            xFilter={{ model_id: modelFilter }}
          />
        </>
      );
    };

    renderWithTheme(<Harness />);

    expect(mockResourceHandler).toHaveBeenCalledWith([
      { id: 'all_api_keys', label: 'All API Keys' },
    ]);

    await user.click(await screen.findByTestId('change-model'));

    expect(mockResourceHandler).toHaveBeenLastCalledWith([]);
  });

  it('clears selected API keys when no model is selected', async () => {
    const user = userEvent.setup();
    const mockApiKeys = linodeFactory.buildList(2);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockApiKeys,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    // Mirrors the parent filter builder: clearing the model selection empties
    // the dependent xFilter and disables the API keys component.
    const Harness = () => {
      const [modelFilter, setModelFilter] = React.useState<string[]>([
        'all_models',
      ]);
      const isDisabled = modelFilter.length === 0;
      return (
        <>
          <button
            data-testid="clear-model"
            onClick={() => setModelFilter([])}
            type="button"
          >
            clear model
          </button>
          <CloudPulseResourcesSelect
            disabled={isDisabled}
            handleResourcesSelection={mockResourceHandler}
            label="API Keys"
            resourceType="inference"
            xFilter={{ model_id: modelFilter }}
          />
        </>
      );
    };

    renderWithTheme(<Harness />);

    expect(mockResourceHandler).toHaveBeenCalledWith([
      { id: 'all_api_keys', label: 'All API Keys' },
    ]);

    await user.click(await screen.findByTestId('clear-model'));

    expect(mockResourceHandler).toHaveBeenLastCalledWith([]);
    // No chip remains selected once disabled
    expect(screen.queryByText('All API Keys')).toBeNull();
  });

  it('shows the selection limit helper and caps individual inference selections at 10', async () => {
    const user = userEvent.setup();
    const mockApiKeys = linodeFactory.buildList(12);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockApiKeys,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="API Keys"
        resourceType="inference"
      />
    );

    expect(screen.getByText('Select up to 10 API Keys')).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: 'Open' }));

    // Deselect All API Keys to select individuals
    await user.click(
      await screen.findByRole('option', { name: 'All API Keys' })
    );

    for (let i = 0; i < 10; i++) {
      await user.click(
        await screen.findByRole('option', { name: mockApiKeys[i].label })
      );
    }

    const selectedOptions = screen
      .getAllByRole('option')
      .filter((option) => option.getAttribute(ARIA_SELECTED) === 'true');
    expect(selectedOptions.length).toBe(10);

    // The 11th key is disabled once the limit is reached
    expect(
      screen.getByRole('option', { name: mockApiKeys[10].label })
    ).toHaveAttribute(ARIA_DISABLED, 'true');
  });

  it('drives the inference API key limit from LD maxResourceSelections', async () => {
    const user = userEvent.setup();
    const mockApiKeys = linodeFactory.buildList(4);
    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockApiKeys,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="API Keys"
        resourceType="inference"
      />,
      {
        flags: {
          aclpResourceTypeMap: [
            {
              dimensionKey: 'api_key',
              maxModelSelections: 10,
              maxResourceSelections: 2,
              serviceType: 'inference',
            },
          ],
        },
      }
    );

    expect(screen.getByText('Select up to 2 API Keys')).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: 'Open' }));
    await user.click(
      await screen.findByRole('option', { name: 'All API Keys' })
    );

    await user.click(
      await screen.findByRole('option', { name: mockApiKeys[0].label })
    );
    await user.click(
      await screen.findByRole('option', { name: mockApiKeys[1].label })
    );

    expect(
      screen.getByRole('option', { name: mockApiKeys[2].label })
    ).toHaveAttribute(ARIA_DISABLED, 'true');
  });

  it('Should show appropriate error message on resources call failure', async () => {
    queryMocks.useResourcesQuery.mockReturnValue({
      data: undefined,
      isError: true,
      isLoading: false,
      status: 'error',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resource"
        region={'us-east'}
        resourceType={'linode'}
      />
    );
    expect(screen.getByText('Failed to fetch Resource.')).toBeInTheDocument();

    // Test with different label
    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="ABC"
        region={'us-east'}
        resourceType={'linode'}
      />
    );
    expect(screen.getByText('Failed to fetch ABC.')).toBeInTheDocument();

    // Test with empty label
    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label=""
        region={'us-east'}
        resourceType={'linode'}
      />
    );
    expect(screen.getByText('Failed to fetch Resources.')).toBeInTheDocument();
  });

  it('should handle resource selection limits correctly', async () => {
    const user = userEvent.setup();
    const mockLinodes = linodeFactory.buildList(12);

    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockLinodes,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    const { queryByRole } = renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region="us-east"
        resourceType="linode"
      />
    );

    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('Select up to 10 Resources')).toBeInTheDocument();

    // Select the first 10 resources
    for (let i = 0; i < 10; i++) {
      const option = await screen.findByRole('option', {
        name: mockLinodes[i].label,
      });
      await user.click(option);
    }

    // Check we have 10 selected resources
    const selectedOptions = screen
      .getAllByRole('option')
      .filter((option) => option.getAttribute(ARIA_SELECTED) === 'true');
    expect(selectedOptions.length).toBe(10);

    // Check that the 11th resource is disabled
    expect(
      screen.getByRole('option', { name: mockLinodes[10].label })
    ).toHaveAttribute(ARIA_DISABLED, 'true');

    // Check "Select All" is not available when there are more resources than the limit
    expect(queryByRole('option', { name: SELECT_ALL })).not.toBeInTheDocument();
  });

  it('should handle "Select All" when resource count equals limit', async () => {
    const user = userEvent.setup();
    const mockLinodes = linodeFactory.buildList(10);

    queryMocks.useResourcesQuery.mockReturnValue({
      data: mockLinodes,
      isError: false,
      isLoading: false,
      status: 'success',
    });

    renderWithTheme(
      <CloudPulseResourcesSelect
        handleResourcesSelection={mockResourceHandler}
        label="Resources"
        region={'us-east'}
        resourceType={'linode'}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Open' }));
    await user.click(screen.getByRole('option', { name: SELECT_ALL }));
    await user.click(screen.getByRole('option', { name: 'Deselect All' }));

    // Check all resources are deselected
    mockLinodes.forEach((linode) => {
      expect(
        screen.getByRole('option', { name: linode.label })
      ).toHaveAttribute(ARIA_SELECTED, 'false');
    });
  });
});
