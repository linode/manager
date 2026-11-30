import React from 'react';

import ListViewIcon from 'src/assets/icons/grid-view.svg';
import CardViewIcon from 'src/features/InferencePlatform/assets/icons/cardview.svg';

import styles from './ListDisplayStyleToggle.module.css';

type ViewMode = 'grid' | 'list';

interface ListDisplayStyleToggleProps {
  onChange: (mode: ViewMode) => void;
  value: ViewMode;
}

// `grid-view.svg` is the bulleted-list glyph despite its name.
const OPTIONS: {
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
  label: string;
  mode: ViewMode;
}[] = [
  { Icon: ListViewIcon, label: 'List', mode: 'list' },
  { Icon: CardViewIcon, label: 'Cards', mode: 'grid' },
];

export const ListDisplayStyleToggle = ({
  onChange,
  value,
}: ListDisplayStyleToggleProps) => (
  <div aria-label="Display style" className={styles.mainContainer} role="group">
    {OPTIONS.map(({ Icon, label, mode }) => (
      <button
        aria-pressed={value === mode}
        className={`${styles.button} ${value === mode ? styles.selected : ''}`}
        key={mode}
        onClick={() => onChange(mode)}
        type="button"
      >
        <Icon className={styles.icon} />
        {label}
      </button>
    ))}
  </div>
);
