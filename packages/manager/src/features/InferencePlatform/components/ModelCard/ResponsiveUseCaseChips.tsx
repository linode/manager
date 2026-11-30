import React from 'react';

import { getVisibleUseCaseTags } from '../../ModelLibrary/modelLibraryUtils';
import {
  ModelFeatureChip,
  ModelFeatureChipOverflow,
} from '../ModelFeatureChip';
import { MAX_USE_CASE_CHIPS } from '../modelFeatureChipConstants';
import styles from './ModelRow.module.css';

import type { ModelCapability } from '../../ModelLibrary/modelLibrary.types';

const NO_SELECTION: string[] = [];

const outerWidth = (element: Element) =>
  element.getBoundingClientRect().width +
  (Number.parseFloat(getComputedStyle(element).marginRight) || 0);

interface ResponsiveUseCaseChipsProps {
  /** Labels selected in the Use Case filter; they take the last visible slots. */
  selectedLabels?: string[];
  tags: ModelCapability[];
}

/** Use-case chips that drop off one at a time as the column narrows, leaving only "+x". */
export const ResponsiveUseCaseChips = ({
  selectedLabels = NO_SELECTION,
  tags,
}: ResponsiveUseCaseChipsProps) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const maxSlots = Math.min(MAX_USE_CASE_CHIPS, tags.length);
  const [visibleCount, setVisibleCount] = React.useState(maxSlots);
  const tagsKey = tags.map((tag) => tag.label).join('|');
  const selectedKey = selectedLabels.join('|');

  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) {
      return;
    }

    const update = () => {
      const elements = Array.from(measure.children);
      const counterWidth = outerWidth(elements[elements.length - 1]);
      const widthByLabel = new Map(
        tags.map((tag, index) => [tag.label, outerWidth(elements[index])])
      );
      const available = container.clientWidth;

      let count = maxSlots;
      while (count > 0) {
        const chipsWidth = getVisibleUseCaseTags(
          tags,
          selectedLabels,
          count
        ).reduce((total, tag) => total + (widthByLabel.get(tag.label) ?? 0), 0);
        const reserve = tags.length > count ? counterWidth : 0;
        if (chipsWidth + reserve <= available) {
          break;
        }
        count--;
      }
      setVisibleCount(count);
    };

    update();
    // Measure layer is observed too, so late-loading fonts trigger a recount.
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(container);
    resizeObserver.observe(measure);
    return () => resizeObserver.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagsKey, selectedKey]);

  const visibleTags = getVisibleUseCaseTags(tags, selectedLabels, visibleCount);
  const hiddenTags = tags.filter((tag) => !visibleTags.includes(tag));

  return (
    <div className={styles.tags} ref={containerRef}>
      {visibleTags.map((tag) => (
        <ModelFeatureChip
          description={tag.description}
          key={tag.label}
          label={tag.label}
          type="useCaseTags"
        />
      ))}
      {hiddenTags.length > 0 && (
        <ModelFeatureChipOverflow
          count={hiddenTags.length}
          hiddenLabels={hiddenTags.map((tag) => tag.label)}
          type="useCaseTags"
        />
      )}

      {/* Off-screen copy of every tag at natural width; the last child is a worst-case "+x". */}
      <div aria-hidden="true" className={styles.tagsMeasure} ref={measureRef}>
        {tags.map((tag) => (
          <ModelFeatureChip
            key={`measure-${tag.label}`}
            label={tag.label}
            type="useCaseTags"
          />
        ))}
        <ModelFeatureChipOverflow count={tags.length} type="useCaseTags" />
      </div>
    </div>
  );
};
