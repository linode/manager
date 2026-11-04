import React from 'react';

import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { VPCDetails } from './VPCDetails';

const queryMocks = vi.hoisted(() => ({
  useAllVPCsQuery: vi.fn().mockReturnValue({ data: [], isLoading: false }),
  useIsGpuRdmaPlanEnabled: vi.fn(),
}));

vi.mock('@linode/queries', async () => ({
  ...(await vi.importActual('@linode/queries')),
  useAllVPCsQuery: queryMocks.useAllVPCsQuery,
}));

vi.mock('src/hooks/useIsGpuRdmaPlanEnabled', () => ({
  useIsGpuRdmaPlanEnabled: queryMocks.useIsGpuRdmaPlanEnabled,
}));

describe('VPCDetails', () => {
  beforeEach(() => {
    queryMocks.useAllVPCsQuery.mockClear();
  });

  it('filters VPCs by the regular vpc_type when the GPU RDMA plan is enabled', () => {
    queryMocks.useIsGpuRdmaPlanEnabled.mockReturnValue({
      isGpuRdmaPlanEnabled: true,
    });

    renderWithThemeAndHookFormContext({
      component: <VPCDetails regionId="us-east" />,
    });

    expect(queryMocks.useAllVPCsQuery).toHaveBeenCalledWith({
      filter: { region: 'us-east', vpc_type: 'regular' },
    });
  });

  it('does not send a vpc_type filter when the GPU RDMA plan is disabled', () => {
    queryMocks.useIsGpuRdmaPlanEnabled.mockReturnValue({
      isGpuRdmaPlanEnabled: false,
    });

    renderWithThemeAndHookFormContext({
      component: <VPCDetails regionId="us-east" />,
    });

    const options = queryMocks.useAllVPCsQuery.mock.calls[0][0];

    expect(options.filter).toEqual({ region: 'us-east' });
    expect(options.filter).not.toHaveProperty('vpc_type');
  });
});
