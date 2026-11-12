import { capitalize, pluralize } from '@akamai/compute-ui-core/formatting';
import { LinkButton } from '@linode/ui';
import { Hidden } from '@linode/ui';
import * as React from 'react';

import { DateTimeDisplay } from 'src/components/DateTimeDisplay';
import { MaskableText } from 'src/components/MaskableText/MaskableText';
import { TableCell } from 'src/components/TableCell';

import {
  StyledCopyTooltip,
  StyledCreatedExpiryTableCell,
  StyledDiv,
  StyledEntitiesTableCell,
  StyledTableCell,
  StyledTableRow,
  StyledTokenTableCell,
} from './RenderTransferRow.styles';
import { TransfersPendingActionMenu } from './TransfersPendingActionMenu';

import type { TransfersPermissions } from './TransfersTable';
import type { TransferEntities } from '@linode/api-v4';
interface Props {
  created: string;
  entities: TransferEntities;
  expiry?: string;
  handleCancelPendingTransferClick: (
    token: string,
    entities: TransferEntities
  ) => void;
  handleTokenClick: (token: string, entities: TransferEntities) => void;
  isPermissionsLoading?: boolean;
  permissions?: Record<TransfersPermissions, boolean>;
  status?: string;
  token: string;
  transferType?: 'pending' | 'received' | 'sent';
}

export const RenderTransferRow = React.memo((props: Props) => {
  const {
    created,
    entities,
    expiry,
    handleCancelPendingTransferClick,
    handleTokenClick,
    isPermissionsLoading,
    status,
    token,
    transferType,
    permissions,
  } = props;

  const entitiesAndTheirCounts = Object.entries(entities);

  const transferTypeIsPending = transferType === 'pending';
  const transferTypeIsReceived = transferType === 'received';
  const transferTypeIsSent = transferType === 'sent';

  const ConditionalTableCell = !transferTypeIsReceived
    ? StyledEntitiesTableCell
    : StyledTableCell;

  return (
    <StyledTableRow>
      <StyledTokenTableCell noWrap>
        <StyledDiv>
          <MaskableText isToggleable text={token}>
            <LinkButton onClick={() => handleTokenClick(token, entities)}>
              {token}
            </LinkButton>
          </MaskableText>
          <div data-qa-copy-token>
            <StyledCopyTooltip text={token} />
          </div>
        </StyledDiv>
      </StyledTokenTableCell>
      <Hidden mdDown={transferTypeIsPending || transferTypeIsSent}>
        <StyledCreatedExpiryTableCell noWrap>
          <DateTimeDisplay value={created} />
        </StyledCreatedExpiryTableCell>
      </Hidden>
      <Hidden smDown={transferTypeIsPending}>
        <ConditionalTableCell noWrap>
          {entitiesAndTheirCounts.map((entry, idx) => {
            return (
              <span key={idx}>
                {formatEntitiesCell(entry)}
                <br />
              </span>
            );
          })}
        </ConditionalTableCell>
      </Hidden>
      {transferTypeIsPending ? (
        <>
          <StyledCreatedExpiryTableCell noWrap>
            <DateTimeDisplay value={expiry ?? ''} />
          </StyledCreatedExpiryTableCell>
          <TableCell actionCell>
            <TransfersPendingActionMenu
              isPermissionsLoading={isPermissionsLoading}
              onCancelClick={() =>
                handleCancelPendingTransferClick(token, entities)
              }
              permissions={permissions}
            />
          </TableCell>
        </>
      ) : null}
      {transferTypeIsSent ? (
        <StyledTableCell>{capitalize(status ?? '')}</StyledTableCell>
      ) : null}
    </StyledTableRow>
  );
});

export const formatEntitiesCell = (
  entityAndCount: [string, number[]]
): string => {
  const [entity, count] = entityAndCount;
  const pluralEntity = capitalize(entity);
  const singleEntity = capitalize(entity.slice(0, -1));

  const entityCount = count.length;

  return `${pluralize(singleEntity, pluralEntity, entityCount)}`;
};
