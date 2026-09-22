import { Badge } from '@akamai/cds-components/react/Badge';
import { usePreferences } from '@linode/queries';
import { Stack, VisibilityTooltip } from '@linode/ui';
import React from 'react';

import { CopyTooltip } from 'src/components/CopyTooltip/CopyTooltip';
import { TableCell } from 'src/components/TableCell';
import { useIsReserveIpEnabled } from 'src/features/ReservedIps/utils';
import { useIsNATGatewaysEnabled } from 'src/hooks/useIsNATGatewaysEnabled';

import {
  StyledCopyTooltip,
  StyledGradientDiv,
  StyledTableCell,
} from './LinodeEntityDetail.styles';
import { StyledTableRow } from './LinodeEntityDetail.styles';
import { PublicIPAddressTooltip } from './PublicIPAddressTooltip';

interface AccessRowProps {
  hasPublicInterface?: boolean;
  heading?: string;
  is1to1NAT?: boolean;
  isDisabled: boolean;
  isLinodeInterface?: boolean;
  isReserved?: boolean;
  text: string;
}

export const AccessRow = (props: AccessRowProps) => {
  const {
    heading,
    text,
    isDisabled,
    hasPublicInterface,
    is1to1NAT,
    isLinodeInterface,
    isReserved,
  } = props;

  const { data: maskedPreferenceSetting } = usePreferences(
    (preferences) => preferences?.maskSensitiveData
  );

  const { isReserveIpEnabled } = useIsReserveIpEnabled();
  const { isNATGatewaysEnabled } = useIsNATGatewaysEnabled();

  const [isTextMasked, setIsTextMasked] = React.useState(
    maskedPreferenceSetting
  );

  return (
    <StyledTableRow disabled={isDisabled} key={text}>
      {heading ? (
        <TableCell component="th" scope="row">
          {heading}
        </TableCell>
      ) : null}
      <StyledTableCell>
        <StyledGradientDiv>
          <CopyTooltip
            copyableText
            disabled={isDisabled}
            isMaskingControlled
            masked={isTextMasked}
            text={text}
          />
        </StyledGradientDiv>
        <Stack alignItems="center" direction="row" spacing={1}>
          {isReserveIpEnabled && isReserved && <Badge>Reserved</Badge>}
          {isNATGatewaysEnabled && is1to1NAT && <Badge>1:1 NAT IP</Badge>}
          {isDisabled ? (
            <PublicIPAddressTooltip
              hasPublicInterface={Boolean(hasPublicInterface)}
              isLinodeInterface={Boolean(isLinodeInterface)}
            />
          ) : (
            <StyledCopyTooltip text={text} />
          )}
          {maskedPreferenceSetting && (
            <VisibilityTooltip
              handleClick={() => setIsTextMasked(!isTextMasked)}
              isVisible={!isTextMasked}
            />
          )}
        </Stack>
      </StyledTableCell>
    </StyledTableRow>
  );
};
