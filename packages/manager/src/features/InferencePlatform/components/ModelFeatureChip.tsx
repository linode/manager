import { Tooltip } from '@akamai/cds-components/react/Tooltip';
import { Chip, useTheme } from '@linode/ui';
import React from 'react';

export type ModelFeatureChipType =
  | 'inputModes'
  | 'language'
  | 'maxContext'
  | 'outputModes'
  | 'parameters'
  | 'provider'
  | 'search'
  | 'serverless'
  | 'useCaseTags';

interface ModelFeatureChipProps {
  /** Marks the chip as the active/selected option in toggle mode. */
  active?: boolean;
  description?: string;
  label: string;
  onClick?: () => void;
  onDelete?: () => void;
  type: ModelFeatureChipType;
}

// Monochrome Chip Styles
// const getChipStyles = (type: string, theme: 'dark' | 'light'): object => {
//   switch (type) {
//     case 'inputModes':
//     case 'language':
//     case 'maxContext':
//     case 'outputModes':
//     case 'parameters':
//     case 'provider':
//     case 'search':
//     case 'serverless':
//     case 'useCaseTags':
//       return {
//         color: theme === 'light' ? 'hsl(215, 51%, 48%)' : 'hsl(215, 100%, 90%)',
//         backgroundColor:
//           theme === 'light' ? 'hsl(230, 79%, 92%)' : 'hsl(230, 15%, 30%)',
//       };

//     default:
//       return {
//         color: theme === 'light' ? 'hsl(215, 68%, 50%)' : 'hsl(215, 0%, 90%)',
//         backgroundColor:
//           theme === 'light' ? 'hsl(230, 0%, 95%)' : 'hsl(230, 0%, 34%)',
//       };
//   }
// };

// Multi-Hue Chip Styles (commented out version)
const getChipStyles = (type: string, theme: 'dark' | 'light'): object => {
  switch (type) {
    case 'inputModes':
      return {
        color: theme === 'light' ? 'hsl(191, 98%, 25%)' : 'hsl(191, 100%, 90%)',
        backgroundColor:
          theme === 'light' ? 'hsl(191, 85%, 92%)' : 'hsl(191, 25%, 33%)',
      };
    case 'language':
      return {
        color: theme === 'light' ? 'hsl(330, 75%, 35%)' : 'hsl(330, 100%, 90%)',
        backgroundColor:
          theme === 'light' ? 'hsl(330, 50%, 93%)' : 'hsl(330, 15%, 32%)',
      };
    case 'maxContext':
      return {
        color: theme === 'light' ? 'hsl(230, 25%, 34%)' : 'hsl(230, 25%, 90%)',
        backgroundColor:
          theme === 'light' ? 'hsl(230, 25%, 92%)' : 'hsl(230, 8%, 36%)',
      };
    case 'outputModes':
      return {
        color:
          theme === 'light' ? 'hsl(26.7, 98%, 30%)' : 'hsl(26.7, 100%, 85%)',
        backgroundColor:
          theme === 'light' ? 'hsl(26.7, 85%, 92%)' : 'hsl(26.7, 15%, 32%)',
      };
    case 'parameters':
      return {
        color: theme === 'light' ? 'hsl(230, 25%, 34%)' : 'hsl(230, 25%, 92%)',
        backgroundColor:
          theme === 'light' ? 'hsl(230, 25%, 92%)' : 'hsl(230, 8%, 36%)',
      };
    case 'provider':
      return {
        color: theme === 'light' ? 'hsl(251, 65%, 40%)' : 'hsl(251, 100%, 91%)',
        backgroundColor:
          theme === 'light' ? 'hsl(251, 85%, 93%)' : 'hsl(251, 18%, 37%)',
      };
    case 'search':
      return {
        color: theme === 'light' ? 'hsl(322, 80%, 32%)' : 'hsl(322, 100%, 89%)',
        backgroundColor:
          theme === 'light' ? 'hsl(322, 85%, 92%)' : 'hsl(322, 15%, 34%)',
      };
    case 'useCaseTags':
      return {
        color: theme === 'light' ? 'hsl(203, 85%, 30%)' : 'hsl(203, 100%, 85%)',
        backgroundColor:
          theme === 'light' ? 'hsl(203, 85%, 92%)' : 'hsl(203, 25%, 34%)',
      };
    default:
      return {
        color: theme === 'light' ? 'hsl(267, 0%, 50%)' : 'hsl(267, 0%, 90%)',
        backgroundColor:
          theme === 'light' ? 'hsl(267, 0%, 96%)' : 'hsl(267, 0%, 34%)',
      };
  }
};

/** "+x" label for chips hidden beyond a display limit, in the chip type's text colour. */
export const ModelFeatureChipOverflow = ({
  count,
  hiddenLabels,
  type,
}: {
  count: number;
  /** Labels of the hidden chips, shown comma separated in a tooltip. */
  hiddenLabels?: string[];
  type: ModelFeatureChipType;
}) => {
  const theme = useTheme();
  const { color } = getChipStyles(type, theme.palette.mode) as {
    color?: string;
  };

  const label = (
    <span
      style={{
        color,
        font: theme.font.semibold,
        fontSize: 12,
        paddingLeft: 6,
        whiteSpace: 'nowrap',
      }}
    >
      +{count}
    </span>
  );

  if (hiddenLabels && hiddenLabels.length > 0) {
    return <Tooltip tooltipText={hiddenLabels.join(', ')}>{label}</Tooltip>;
  }

  return label;
};

export const ModelFeatureChip = ({
  active,
  description,
  label,
  onClick,
  onDelete,
  type,
}: ModelFeatureChipProps) => {
  const chip = (
    <Chip
      label={label}
      onClick={onClick}
      onDelete={onDelete}
      size="small"
      sx={(theme) => {
        const chipStyles = getChipStyles(type, theme.palette.mode) as {
          backgroundColor?: string;
          color?: string;
        };
        return {
          ...chipStyles,
          ...(onClick && !active
            ? { backgroundColor: 'transparent', color: chipStyles.color }
            : {}),
          font: theme.font.semibold,
          fontSize: 12,
          px: 0.7,
          paddingTop: 0.05,
          paddingBottom: 0,
          height: 22,
          '& .MuiChip-deleteIcon': {
            width: 12,
            height: 12,
            padding: 0,
            marginBottom: -0.1,
            py: 0,
            color: chipStyles.color,
            opacity: 0.3,
            '&:hover': { opacity: 1 },
            '&:active': { opacity: 0.1 },
          },
        };
      }}
      variant="filled"
    />
  );

  if (description) {
    return <Tooltip tooltipText={description}>{chip}</Tooltip>;
  }

  return chip;
};
