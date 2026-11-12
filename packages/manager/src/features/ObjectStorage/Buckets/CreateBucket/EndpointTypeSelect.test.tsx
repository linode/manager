import { fireEvent } from '@testing-library/react';
import * as React from 'react';

import { objectStorageEndpointsFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { EndpointTypeSelect } from './EndpointTypeSelect';

import type { ObjectStorageEndpoint } from '@linode/api-v4';

interface MockOption {
  endpoint: ObjectStorageEndpoint;
  label: string;
}

vi.mock('@akamai/cds-components/react', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@akamai/cds-components/react')>();
  return {
    ...actual,
    Select: ({
      items,
      onBlur,
      onChange,
      selected,
      valueFn,
    }: {
      items: MockOption[];
      onBlur?: () => void;
      onChange: (event: { detail: MockOption | null }) => void;
      selected: MockOption | null;
      valueFn: (item: MockOption) => string;
    }) => (
      <select
        aria-label="Endpoint Type"
        onBlur={onBlur}
        onChange={(event) =>
          onChange({
            detail:
              items.find((item) => valueFn(item) === event.target.value) ??
              null,
          })
        }
        value={selected ? valueFn(selected) : ''}
      >
        <option value="">Endpoint Type</option>
        {items.map((item) => (
          <option key={valueFn(item)} value={valueFn(item)}>
            {item.label}
          </option>
        ))}
      </select>
    ),
  };
});

const endpoints = [
  objectStorageEndpointsFactory.build({
    endpoint_type: 'E0',
    s3_endpoint: null,
  }),
  objectStorageEndpointsFactory.build({
    endpoint_type: 'E1',
    s3_endpoint: 'us-east-1.linodeobjects.com',
  }),
  objectStorageEndpointsFactory.build({
    endpoint_type: 'E1',
    s3_endpoint: 'us-east-2.linodeobjects.com',
  }),
];

const props = {
  onChange: vi.fn(),
  options: endpoints,
  selected: undefined,
};

describe('EndpointTypeSelect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([{ options: endpoints }, { options: [endpoints[1]] }])(
    'renders the label, help link, and error with $options.length options',
    ({ options }) => {
      const { getByRole, getByText } = renderWithTheme(
        <EndpointTypeSelect
          {...props}
          error="Select an endpoint type."
          options={options}
        />
      );

      expect(getByText('Endpoint Type', { selector: 'div' })).toBeVisible();
      expect(getByRole('link', { name: /endpoint types/ })).toHaveAttribute(
        'href',
        'https://techdocs.akamai.com/cloud-computing/docs/object-storage'
      );
      expect(getByText('Select an endpoint type.')).toBeInTheDocument();
    }
  );

  it('labels endpoint types and distinguishes duplicate types by hostname', () => {
    const { getByRole } = renderWithTheme(<EndpointTypeSelect {...props} />);

    expect(getByRole('option', { name: 'Legacy (E0)' })).toBeInTheDocument();
    expect(
      getByRole('option', {
        name: 'Standard (E1) us-east-1.linodeobjects.com',
      })
    ).toBeInTheDocument();
    expect(
      getByRole('option', {
        name: 'Standard (E1) us-east-2.linodeobjects.com',
      })
    ).toBeInTheDocument();
  });

  it('matches the selected endpoint by type and hostname and updates on rerender', () => {
    const { getByRole, rerender } = renderWithTheme(
      <EndpointTypeSelect {...props} selected={{ ...endpoints[2] }} />
    );

    expect(getByRole('combobox')).toHaveValue(
      'Standard (E1) us-east-2.linodeobjects.com'
    );

    rerender(<EndpointTypeSelect {...props} selected={endpoints[0]} />);

    expect(getByRole('combobox')).toHaveValue('Legacy (E0)');
  });

  it('returns the original endpoint, preserves null hostnames, and supports clearing', () => {
    const { getByRole } = renderWithTheme(<EndpointTypeSelect {...props} />);
    const select = getByRole('combobox');

    fireEvent.change(select, {
      target: { value: 'Standard (E1) us-east-1.linodeobjects.com' },
    });
    expect(props.onChange).toHaveBeenLastCalledWith(endpoints[1]);
    expect(props.onChange.mock.lastCall?.[0]).toBe(endpoints[1]);

    fireEvent.change(select, { target: { value: 'Legacy (E0)' } });
    expect(props.onChange).toHaveBeenLastCalledWith(endpoints[0]);
    expect(props.onChange.mock.lastCall?.[0]).toBe(endpoints[0]);

    fireEvent.change(select, { target: { value: '' } });
    expect(props.onChange).toHaveBeenLastCalledWith(null);
  });

  it('renders a single selected endpoint as text', () => {
    const { getByText, queryByRole } = renderWithTheme(
      <EndpointTypeSelect
        {...props}
        options={[endpoints[1]]}
        selected={endpoints[1]}
      />
    );

    expect(getByText('Standard (E1)')).toBeVisible();
    expect(queryByRole('combobox')).not.toBeInTheDocument();
    expect(props.onChange).not.toHaveBeenCalled();
  });

  it('auto-selects a single endpoint when options arrive', () => {
    const { rerender } = renderWithTheme(
      <EndpointTypeSelect {...props} options={[]} />
    );

    expect(props.onChange).not.toHaveBeenCalled();

    rerender(<EndpointTypeSelect {...props} options={[endpoints[0]]} />);

    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(endpoints[0]);
  });

  it('auto-selects a single endpoint when the selection belongs to another endpoint', () => {
    renderWithTheme(
      <EndpointTypeSelect
        {...props}
        options={[endpoints[2]]}
        selected={endpoints[1]}
      />
    );

    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(endpoints[2]);
  });

  it('updates a controlled selection without repeatedly calling onChange', () => {
    const ControlledSelect = () => {
      const [selected, setSelected] = React.useState<ObjectStorageEndpoint>();

      return (
        <EndpointTypeSelect
          onChange={(endpoint) => {
            props.onChange(endpoint);
            setSelected(endpoint ?? undefined);
          }}
          options={[endpoints[1]]}
          selected={selected}
        />
      );
    };
    const { getByText } = renderWithTheme(<ControlledSelect />);

    expect(getByText('Standard (E1)')).toBeVisible();
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(endpoints[1]);
  });

  it('does not reselect a matching endpoint when props are recreated', () => {
    const { rerender } = renderWithTheme(
      <EndpointTypeSelect
        {...props}
        options={[endpoints[1]]}
        selected={endpoints[1]}
      />
    );
    const onChange = vi.fn();

    rerender(
      <EndpointTypeSelect
        {...props}
        onChange={onChange}
        options={[{ ...endpoints[1] }]}
        selected={{ ...endpoints[1] }}
      />
    );

    expect(props.onChange).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not auto-select when there are multiple options', () => {
    renderWithTheme(<EndpointTypeSelect {...props} />);

    expect(props.onChange).not.toHaveBeenCalled();
  });

  it('leaves unmatched selections empty and handles an empty options list', () => {
    const { getByRole } = renderWithTheme(
      <EndpointTypeSelect {...props} options={[]} selected={endpoints[1]} />
    );

    expect(getByRole('combobox')).toHaveValue('');
  });

  it('forwards blur events', () => {
    const onBlur = vi.fn();
    const { getByRole } = renderWithTheme(
      <EndpointTypeSelect {...props} onBlur={onBlur} />
    );

    fireEvent.blur(getByRole('combobox'));
    expect(onBlur).toHaveBeenCalledOnce();
  });
});
