import React from 'react';

import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { VPC } from './VPC';

import type { LinodeCreateFormValues } from '../utilities';

const queryMocks = vi.hoisted(() => ({
  useAllVPCsQuery: vi.fn().mockReturnValue({ data: [], isLoading: false }),
  useIsGpuRdmaPlanEnabled: vi.fn(),
  useRegionQuery: vi.fn().mockReturnValue({
    data: { capabilities: ['VPCs'], id: 'us-east' },
  }),
}));

vi.mock('@linode/queries', async () => ({
  ...(await vi.importActual('@linode/queries')),
  useAllVPCsQuery: queryMocks.useAllVPCsQuery,
  useRegionQuery: queryMocks.useRegionQuery,
}));

vi.mock('src/hooks/useIsGpuRdmaPlanEnabled', () => ({
  useIsGpuRdmaPlanEnabled: queryMocks.useIsGpuRdmaPlanEnabled,
}));

const renderVPC = () =>
  renderWithThemeAndHookFormContext<LinodeCreateFormValues>({
    component: <VPC index={0} />,
    useFormOptions: { defaultValues: { region: 'us-east' } },
  });

describe('VPC (Linode Create)', () => {
  beforeEach(() => {
    queryMocks.useAllVPCsQuery.mockClear();
  });

  it('filters VPCs by the regular vpc_type when the GPU RDMA plan is enabled', () => {
    queryMocks.useIsGpuRdmaPlanEnabled.mockReturnValue({
      isGpuRdmaPlanEnabled: true,
    });

    renderVPC();

    expect(queryMocks.useAllVPCsQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: { region: 'us-east', vpc_type: 'regular' },
      })
    );
  });

  it('does not send a vpc_type filter when the GPU RDMA plan is disabled', () => {
    queryMocks.useIsGpuRdmaPlanEnabled.mockReturnValue({
      isGpuRdmaPlanEnabled: false,
    });

    renderVPC();

    const options = queryMocks.useAllVPCsQuery.mock.calls[0][0];

    expect(options.filter).toEqual({ region: 'us-east' });
    expect(options.filter).not.toHaveProperty('vpc_type');
  });
});
