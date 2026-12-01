import { CollapseAll, ExpandAll } from '@akamai/cds-icons/react';
import { IconButton } from '@mui/material';
import * as React from 'react';

import { CloudPulseActionMenuItem } from '../../shared/CloudPulseActionMenu';
import { CloudPulseTooltip } from '../../shared/CloudPulseTooltip';

export interface ZoomIconProperties {
  className?: string;
  handleZoomToggle: (zoomIn: boolean) => void;
  inMenu?: boolean;
  zoomIn: boolean;
}

export const ZoomIcon = React.memo((props: ZoomIconProperties) => {
  const { handleZoomToggle } = props;

  if (props.inMenu) {
    return (
      <CloudPulseActionMenuItem
        icon={
          props.zoomIn ? (
            <CollapseAll height={16} width={16} />
          ) : (
            <ExpandAll height={16} width={16} />
          )
        }
        label={props.zoomIn ? 'Minimize' : 'Maximize'}
        onSelect={() => handleZoomToggle(!props.zoomIn)}
        testId={props.zoomIn ? 'zoom-out' : 'zoom-in'}
      />
    );
  }

  if (props.zoomIn) {
    return (
      <CloudPulseTooltip
        key="minimize-tooltip"
        placement="bottom-end"
        title="Minimize"
      >
        <IconButton
          aria-label="Zoom Out"
          color="inherit"
          data-testid="zoom-out"
          onClick={() => handleZoomToggle(false)}
          sx={{
            padding: 0,
            visibility: { lg: 'visible', xs: 'hidden' },
          }}
        >
          <CollapseAll height={20} width={20} />
        </IconButton>
      </CloudPulseTooltip>
    );
  }

  return (
    <CloudPulseTooltip
      key="maximize-tooltip"
      placement="bottom-end"
      title="Maximize"
    >
      <IconButton
        aria-label="Zoom In"
        color="inherit"
        data-testid="zoom-in"
        onClick={() => handleZoomToggle(true)}
        sx={{
          padding: 0,
          visibility: { lg: 'visible', xs: 'hidden' },
        }}
      >
        <ExpandAll height={20} width={20} />
      </IconButton>
    </CloudPulseTooltip>
  );
});
