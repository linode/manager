import { FilterFilled, FilterOutline } from '@akamai/cds-icons/react';
import Badge from '@mui/material/Badge';
import React from 'react';

interface CloudPulseDimensionFilterIconWithBadgeProps {
  /**
   * The count to be displayed in the badge
   */
  count: number;
  /**
   * The size of the icon in pixels
   */
  size?: number;
}

export const CloudPulseDimensionFilterIconWithBadge = React.memo(
  ({ count, size = 20 }: CloudPulseDimensionFilterIconWithBadgeProps) => {
    return (
      <Badge
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        badgeContent={count}
        data-qa-badge="dimension-filter-badge-content"
        invisible={count === 0}
        slotProps={{
          badge: {
            sx: (theme) => ({
              top: 3, // nudge up
              right: 3, // nudge right
              minWidth: 8,
              width: 15,
              height: 16,
              borderRadius: '100%',
              fontSize: 10,
              lineHeight: 1,
              color: theme.tokens.color.Neutrals.White,
              backgroundColor: theme.palette.error.dark,
            }),
          },
        }}
      >
        {count === 0 ? (
          <FilterOutline data-testid="filter" height={size} width={size} />
        ) : (
          <FilterFilled
            data-testid="filled-filter"
            height={size}
            width={size}
          />
        )}
      </Badge>
    );
  }
);
