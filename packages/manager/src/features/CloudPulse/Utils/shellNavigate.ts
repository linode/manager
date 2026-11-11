/**
 * Shell-level navigation for code embedded in the portal micro-frontend shell.
 *
 * CloudPulse runs inside `compute-ui-app-loader`, which owns the top-level
 * routing across all micro-frontends (e.g. `/metrics`,
 * `/alerts/definitions`). A router instance inside one micro-frontend cannot
 * navigate to routes owned by another app, so cross-app navigation must be
 * delegated to the shell.
 *
 * The shell listens for a cancelable, bubbling `cui-navigate` CustomEvent
 * on `window` and performs the actual URL change, app loading, and side-nav
 * update. E.g. navigate() from `@akamai/compute-ui-app-loader/navigation`
 * dispatches exactly this event.
 *
 * This helper mirrors that contract without importing the package, so it
 * works with every shell version and stays testable.
 */

/**
 * Name of the CustomEvent the shell listens for.
 * Matches `CUI_NAVIGATE` in `@akamai/compute-ui-app-loader`.
 */
export const CUI_NAVIGATE_EVENT = 'cui-navigate';

export type CuiNavigateSource = 'click' | 'programmatic';

export interface CuiNavigateDetail {
  /**
   * Whether to replace the current history entry instead of pushing a new one.
   * If no shell handles the event, nothing happens and navigation is a no-op.
   */
  replace?: boolean;

  /**
   * Source of the navigation request (for shell analytics).
   */
  source?: CuiNavigateSource;

  /**
   * Original click when `source` is `'click'`.
   */
  trigger?: Event;

  /**
   * URL to navigate to.
   */
  url: string;
}

/**
 * Requests shell-level navigation by dispatching the `cui-navigate` event.
 *
 * If the shell is not present (e.g. standalone rendering or unit tests), the
 * event is simply never handled and no navigation occurs.
 *
 * @returns The dispatched event, so callers can inspect e.g. `defaultPrevented`.
 */
export const shellNavigate = (
  detail: CuiNavigateDetail,
  target: EventTarget = window
): CustomEvent<CuiNavigateDetail> => {
  const event = new CustomEvent<CuiNavigateDetail>(CUI_NAVIGATE_EVENT, {
    bubbles: true,
    composed: true,
    cancelable: true,
    detail,
  });

  target.dispatchEvent(event);

  return event;
};
