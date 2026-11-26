import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import {
  INFERENCE_UNITS_BANNER_LEARN_MORE_TEXT,
  INFERENCE_UNITS_BANNER_LEARN_MORE_URL,
  INFERENCE_UNITS_BANNER_TEXT,
} from '../Utils/constants';
import { InferenceUnitsInfoBanner } from './InferenceUnitsInfoBanner';

describe('InferenceUnitsInfoBanner', () => {
  it('renders the inference units formula', () => {
    const { getByText } = renderWithTheme(<InferenceUnitsInfoBanner />);

    expect(getByText(INFERENCE_UNITS_BANNER_TEXT)).toBeVisible();
  });

  it('renders a Learn More link pointing to the ACLP docs', () => {
    const { getByRole } = renderWithTheme(<InferenceUnitsInfoBanner />);

    expect(
      getByRole('link', {
        name: new RegExp(INFERENCE_UNITS_BANNER_LEARN_MORE_TEXT),
      })
    ).toHaveAttribute('href', INFERENCE_UNITS_BANNER_LEARN_MORE_URL);
  });
});
