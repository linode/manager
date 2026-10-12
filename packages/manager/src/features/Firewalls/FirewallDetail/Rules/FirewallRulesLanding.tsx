import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import {
  linodeQueries,
  nodebalancerQueries,
  useAllFirewallDevicesQuery,
  useUpdateFirewallRulesMutation,
} from '@linode/queries';
import { ActionsPanel, Notice, Typography } from '@linode/ui';
import { styled } from '@mui/material/styles';
import { useQueryClient } from '@tanstack/react-query';
import {
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
} from '@tanstack/react-router';
import { useSnackbar } from 'notistack';
import * as React from 'react';

import { ConfirmationDialog } from 'src/components/ConfirmationDialog/ConfirmationDialog';

import { FirewallPrefixListDrawer } from './FirewallPrefixListDrawer';
import { FirewallRuleDrawer } from './FirewallRuleDrawer';
import {
  hasModified as _hasModified,
  curriedFirewallRuleEditorReducer,
  editorStateToRules,
  initRuleEditorState,
  prepareRules,
  stripExtendedFields,
} from './firewallRuleEditor';
import { FirewallRuleTable } from './FirewallRuleTable';
import { parseFirewallRuleError } from './shared';

import type { PrefixListDrawerContext } from './FirewallPrefixListDrawer';
import type { FirewallRuleDrawerMode } from './FirewallRuleDrawer.types';
import type { Category } from './shared';
import type {
  FirewallPolicyType,
  FirewallRules,
  FirewallRuleType,
} from '@linode/api-v4/lib/firewalls';
import type { APIError } from '@linode/api-v4/lib/types';

interface Props {
  disabled: boolean;
  firewallID: number;
  /** Hide the denied banner until the permission check has settled. */
  permissionsLoading?: boolean;
  rules: FirewallRules;
}

type RulesDrawerEntityType = 'rule' | 'ruleset';

interface Drawer {
  category: Category;
  entityType?: RulesDrawerEntityType; // Not applicable for 'create', since 'create' can involve both entity types
  mode: FirewallRuleDrawerMode;
  ruleIdx?: number; // Rule row index or ruleset Id (not applicable for 'create')
}

// TODO: Refactor this code - Becoming too large and hard to maintain

export const FirewallRulesLanding = React.memo((props: Props) => {
  const { disabled, firewallID, permissionsLoading = false, rules } = props;
  const { mutateAsync: updateFirewallRules } =
    useUpdateFirewallRulesMutation(firewallID);
  const { data: devices } = useAllFirewallDevicesQuery(firewallID);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { enqueueSnackbar } = useSnackbar();

  const getCategoryFromPath = (pathname: string): Category =>
    pathname.includes('inbound') ? 'inbound' : 'outbound';

  const getDrawerEntityTypeFromPath = (
    pathname: string
  ): RulesDrawerEntityType =>
    pathname.includes('/ruleset') ? 'ruleset' : 'rule';

  const params = useParams({ strict: false });
  const category = getCategoryFromPath(location.pathname);
  const entityType = getDrawerEntityTypeFromPath(location.pathname);

  /**
   * inbound and outbound policy aren't part of any particular rule
   * so they are managed separately rather than through the reducer.
   */

  const [policy, setPolicy] = React.useState({
    inbound: rules.inbound_policy,
    outbound: rules.outbound_policy,
  });

  const handlePolicyChange = (
    category: Category,
    newPolicy: FirewallPolicyType
  ) => {
    setPolicy((oldPolicy) => ({ ...oldPolicy, [category]: newPolicy }));
  };

  const _hasModifiedPolicy = () =>
    policy.inbound !== rules.inbound_policy ||
    policy.outbound !== rules.outbound_policy;

  /**
   * Component state and handlers
   */

  // - Initialize the drawer state based on the current route.
  // - Drawers can be accessed via the route ONLY for viewing rulesets or adding rules/rulesets.
  // - Accessing the Edit Rule drawer via the route is not allowed (for now),
  //   since individual rules don't have unique IDs and are part of drag-and-drop feature.
  const initialDrawer: Drawer = {
    category,
    mode: entityType === 'ruleset' ? 'view' : 'create',
    entityType: entityType === 'ruleset' ? entityType : undefined,
    ruleIdx: entityType === 'ruleset' ? Number(params.ruleId) : undefined,
  };

  const [ruleDrawer, setRuleDrawer] = React.useState<Drawer>(initialDrawer);
  const [prefixListDrawer, setPrefixListDrawer] = React.useState<{
    category: Category;
    context: PrefixListDrawerContext | undefined;
    selectedPrefixListLabel: string | undefined;
  }>({
    category: 'inbound',
    selectedPrefixListLabel: undefined,
    context: undefined,
  });
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  // @todo fine-grained error handling.
  const [generalErrors, setGeneralErrors] = React.useState<
    APIError[] | undefined
  >();
  const [discardChangesModalOpen, setDiscardChangesModalOpen] =
    React.useState<boolean>(false);

  const openRuleDrawer = (options: {
    category: Category;
    entityType?: RulesDrawerEntityType;
    idx?: number;
    mode: FirewallRuleDrawerMode;
  }) => {
    const { category, mode, idx, entityType = 'rule' } = options;

    setRuleDrawer({
      category,
      mode,
      ruleIdx: idx,
      entityType,
    });

    let path: string;

    if (mode === 'create') {
      path = `/firewalls/$id/rules/add/${category}`;
    } else if (mode === 'edit') {
      path = `/firewalls/$id/rules/${mode}/${category}/$ruleId`;
    } else if (mode === 'view') {
      path = `/firewalls/$id/rules/${mode}/${category}/ruleset/$ruleId`;
    } else {
      throw new Error(`Unknown mode: ${mode}`);
    }

    navigate({
      params: { id: String(firewallID), ruleId: String(idx) },
      to: path,
    });
  };

  const closeRuleDrawer = () => {
    setRuleDrawer({ ...ruleDrawer });
    navigate({
      params: { id: String(firewallID) },
      to: '/firewalls/$id/rules',
    });
  };

  const openPrefixListDrawer = (
    category: Category,
    prefixListLabel: string,
    context: PrefixListDrawerContext
  ) => {
    setPrefixListDrawer({
      category,
      selectedPrefixListLabel: prefixListLabel,
      context,
    });
  };

  const closePrefixListDrawer = (options?: { closeAll?: boolean }) => {
    setPrefixListDrawer({
      selectedPrefixListLabel: undefined,
      context: undefined,
      category: prefixListDrawer.category,
    });

    if (options?.closeAll) {
      closeRuleDrawer();
    }
  };

  /**
   * Rule Editor state hand handlers
   */
  const [inboundState, inboundDispatch] = React.useReducer(
    curriedFirewallRuleEditorReducer,
    rules.inbound ?? [],
    initRuleEditorState
  );

  const [outboundState, outboundDispatch] = React.useReducer(
    curriedFirewallRuleEditorReducer,
    rules.outbound ?? [],
    initRuleEditorState
  );

  const dispatchFromCategory = (category: Category) =>
    category === 'inbound' ? inboundDispatch : outboundDispatch;

  const handleAddRule = (category: Category, rule: FirewallRuleType) => {
    const dispatch = dispatchFromCategory(category);
    dispatch({ rule, type: 'NEW_RULE' });
  };

  const handleCloneRule = (category: Category, idx: number) => {
    const dispatch = dispatchFromCategory(category);
    dispatch({ idx, type: 'CLONE_RULE' });
  };

  const handleReorder = (
    category: Category,
    startIdx: number,
    endIdx: number
  ) => {
    const dispatch = dispatchFromCategory(category);
    dispatch({ endIdx, startIdx, type: 'REORDER' });
  };

  const handleEditRule = (
    category: Category,
    rule: Partial<FirewallRuleType>
  ) => {
    // This shouldn't happen.
    if (ruleDrawer.ruleIdx === undefined) {
      return;
    }

    const dispatch = dispatchFromCategory(category);
    dispatch({
      idx: ruleDrawer.ruleIdx,
      modifiedRule: rule,
      type: 'MODIFY_RULE',
    });
  };

  const handleDeleteRule = (category: Category, idx: number) => {
    const dispatch = dispatchFromCategory(category);
    dispatch({ idx, type: 'DELETE_RULE' });
  };

  const handleUndo = (category: Category, idx: number) => {
    const dispatch = dispatchFromCategory(category);

    dispatch({ idx, type: 'UNDO' });
  };

  const applyChanges = () => {
    setSubmitting(true);
    setGeneralErrors(undefined);

    // Gather rules from state for submission to the API. Keep these around,
    // because we may need to reference extended fields like "index" for error handling.
    const preparedRules = {
      inbound: prepareRules(inboundState),
      outbound: prepareRules(outboundState),
    };

    const finalRules = {
      inbound: preparedRules.inbound.map(stripExtendedFields),
      inbound_policy: policy.inbound,
      outbound: preparedRules.outbound.map(stripExtendedFields),
      outbound_policy: policy.outbound,
    };

    updateFirewallRules(finalRules)
      .then((_rules) => {
        setSubmitting(false);
        // Invalidate Firewalls assigned to NodeBalancers and Linodes.
        if (devices) {
          for (const device of devices) {
            if (device.entity.type === 'linode') {
              queryClient.invalidateQueries({
                queryKey: linodeQueries.linode(device.entity.id)._ctx.firewalls
                  .queryKey,
              });
            }
            if (device.entity.type === 'nodebalancer') {
              queryClient.invalidateQueries({
                queryKey: nodebalancerQueries.nodebalancer(device.entity.id)
                  ._ctx.firewalls.queryKey,
              });
            }
          }
        }

        // Reset editor state.
        inboundDispatch({ rules: _rules.inbound ?? [], type: 'RESET' });
        outboundDispatch({ rules: _rules.outbound ?? [], type: 'RESET' });
        enqueueSnackbar('Firewall rules successfully updated', {
          variant: 'success',
        });
      })
      .catch((err) => {
        setSubmitting(false);

        const _err = getAPIErrorOrDefault(err);

        for (const thisError of _err) {
          const parsedError = parseFirewallRuleError(thisError);

          // If we are unable to parse this error as a FirewallRuleError,
          // consider it a general error.
          if (parsedError === null) {
            setGeneralErrors((prevGeneralErrors) => [
              ...(prevGeneralErrors ?? []),
              thisError,
            ]);
          } else {
            const { category, idx } = parsedError;

            const dispatch = dispatchFromCategory(category as Category);
            dispatch({
              error: parsedError,
              idx,
              type: 'SET_ERROR',
            });
          }
        }
        enqueueSnackbar('Failed to update Firewall rules', {
          variant: 'error',
        });
      });
  };

  const hasUnsavedChanges = React.useMemo(
    () =>
      Boolean(
        _hasModified(inboundState) ||
          _hasModified(outboundState) ||
          _hasModifiedPolicy()
      ),
    [inboundState, outboundState, policy, rules]
  );

  const { proceed, reset, status } = useBlocker({
    enableBeforeUnload: hasUnsavedChanges,
    shouldBlockFn: ({ next }) => {
      // Only block if there are unsaved changes
      if (!hasUnsavedChanges) {
        return false;
      }

      // Don't block navigation to these specific routes, since they are part of the current form
      const isNavigatingToAllowedRoute =
        next.routeId === '/firewalls/$id/rules' ||
        next.routeId === '/firewalls/$id/rules/add/inbound' ||
        next.routeId === '/firewalls/$id/rules/add/outbound' ||
        next.routeId === '/firewalls/$id/rules/edit/inbound/$ruleId' ||
        next.routeId === '/firewalls/$id/rules/edit/outbound/$ruleId' ||
        next.routeId === '/firewalls/$id/rules/view/$category/ruleset/$ruleId';

      return !isNavigatingToAllowedRoute;
    },
    withResolver: true,
  });

  // Create a combined handler for proceeding with navigation
  const handleProceedNavigation = React.useCallback(() => {
    if (status === 'blocked' && proceed) {
      proceed();
    }
  }, [status, proceed]);

  // Create a combined handler for canceling navigation
  const handleCancelNavigation = React.useCallback(() => {
    if (status === 'blocked' && reset) {
      reset();
    }
  }, [status, reset]);

  const inboundRules = React.useMemo(
    () => editorStateToRules(inboundState),
    [inboundState]
  );
  const outboundRules = React.useMemo(
    () => editorStateToRules(outboundState),
    [outboundState]
  );

  const rulesByCategory =
    ruleDrawer.category === 'inbound' ? inboundRules : outboundRules;

  // This is for the Rule Drawer. If there is a rule to modify or view,
  // we need to pass it to the drawer to pre-populate the form fields.
  const ruleToModifyOrView =
    ruleDrawer.ruleIdx !== undefined
      ? ruleDrawer.entityType === 'ruleset'
        ? rulesByCategory.find((r) => r.ruleset === ruleDrawer.ruleIdx) // Find ruleset by ruleset id
        : rulesByCategory[ruleDrawer.ruleIdx] // find rule by rule index
      : undefined;

  return (
    <>
      <ConfirmationDialog
        actions={() => (
          <ActionsPanel
            primaryButtonProps={{
              label: 'Go back and review changes',
              onClick: () => handleCancelNavigation(),
            }}
            secondaryButtonProps={{
              buttonType: 'secondary',
              color: 'error',
              label: 'Leave and discard changes',
              onClick: () => handleProceedNavigation(),
            }}
          />
        )}
        onClose={() => {
          handleCancelNavigation();
        }}
        open={status === 'blocked'}
        title="Discard Firewall changes?"
      >
        <Typography variant="subtitle1">
          The changes you made to this Firewall haven&rsquo;t been applied. If
          you navigate away from this page, your changes will be discarded.
        </Typography>
      </ConfirmationDialog>

      {disabled && !permissionsLoading ? (
        <Notice
          text={
            "You don't have permissions to modify this Firewall. Please contact an account administrator for details."
          }
          variant="error"
        />
      ) : null}
      {generalErrors?.length === 1 && (
        <Notice spacingTop={8} text={generalErrors[0].reason} variant="error" />
      )}
      <StyledDiv>
        <FirewallRuleTable
          category="inbound"
          disabled={disabled}
          handleCloneFirewallRule={(idx: number) =>
            handleCloneRule('inbound', idx)
          }
          handleDeleteFirewallRule={(idx) => handleDeleteRule('inbound', idx)}
          handleOpenPrefixListDrawer={(prefixListLabel, plRuleRef) => {
            openPrefixListDrawer('inbound', prefixListLabel, {
              type: 'rule',
              plRuleRef,
            });
          }}
          handleOpenRuleDrawerForEditing={(idx: number) =>
            openRuleDrawer({
              category: 'inbound',
              mode: 'edit',
              idx,
              entityType: 'rule',
            })
          }
          handleOpenRuleSetDrawerForViewing={(ruleset: number) =>
            openRuleDrawer({
              category: 'inbound',
              mode: 'view',
              idx: ruleset,
              entityType: 'ruleset',
            })
          }
          handlePolicyChange={handlePolicyChange}
          handleReorder={(startIdx: number, endIdx: number) =>
            handleReorder('inbound', startIdx, endIdx)
          }
          handleUndo={(idx) => handleUndo('inbound', idx)}
          openRuleDrawer={(category, mode) => {
            openRuleDrawer({ category, mode });
          }}
          policy={policy.inbound}
          rulesWithStatus={inboundRules}
        />
      </StyledDiv>
      <StyledDiv>
        <FirewallRuleTable
          category="outbound"
          disabled={disabled}
          handleCloneFirewallRule={(idx: number) =>
            handleCloneRule('outbound', idx)
          }
          handleDeleteFirewallRule={(idx) => handleDeleteRule('outbound', idx)}
          handleOpenPrefixListDrawer={(prefixListLabel, plRuleRef) => {
            openPrefixListDrawer('outbound', prefixListLabel, {
              type: 'rule',
              plRuleRef,
            });
          }}
          handleOpenRuleDrawerForEditing={(idx: number) =>
            openRuleDrawer({
              category: 'outbound',
              mode: 'edit',
              idx,
              entityType: 'rule',
            })
          }
          handleOpenRuleSetDrawerForViewing={(ruleset: number) =>
            openRuleDrawer({
              category: 'outbound',
              mode: 'view',
              idx: ruleset,
              entityType: 'ruleset',
            })
          }
          handlePolicyChange={handlePolicyChange}
          handleReorder={(startIdx: number, endIdx: number) =>
            handleReorder('outbound', startIdx, endIdx)
          }
          handleUndo={(idx) => handleUndo('outbound', idx)}
          openRuleDrawer={(category, mode) => {
            openRuleDrawer({ category, mode });
          }}
          policy={policy.outbound}
          rulesWithStatus={outboundRules}
        />
      </StyledDiv>
      <FirewallRuleDrawer
        category={ruleDrawer.category}
        handleOpenPrefixListDrawer={(
          prefixListLabel,
          plRuleRef,
          contextType
        ) => {
          openPrefixListDrawer(ruleDrawer.category, prefixListLabel, {
            plRuleRef,
            type: contextType,
            modeViewedFrom: ruleDrawer.mode,
          });
        }}
        inboundAndOutboundRules={[...inboundRules, ...outboundRules]}
        isOpen={
          location.pathname.endsWith('add/inbound') ||
          location.pathname.endsWith('add/outbound') ||
          location.pathname.endsWith(`edit/inbound/${ruleDrawer.ruleIdx}`) ||
          location.pathname.endsWith(`edit/outbound/${ruleDrawer.ruleIdx}`) ||
          location.pathname.endsWith(
            `view/inbound/ruleset/${ruleDrawer.ruleIdx}`
          ) ||
          location.pathname.endsWith(
            `view/outbound/ruleset/${ruleDrawer.ruleIdx}`
          )
        }
        mode={ruleDrawer.mode}
        onClose={closeRuleDrawer}
        onSubmit={ruleDrawer.mode === 'create' ? handleAddRule : handleEditRule}
        ruleToModifyOrView={ruleToModifyOrView}
      />
      <FirewallPrefixListDrawer
        category={prefixListDrawer.category}
        context={prefixListDrawer.context}
        isOpen={Boolean(prefixListDrawer.selectedPrefixListLabel?.length)}
        onClose={closePrefixListDrawer}
        selectedPrefixListLabel={prefixListDrawer.selectedPrefixListLabel}
      />
      <StyledActionsPanel
        primaryButtonProps={{
          disabled: !hasUnsavedChanges || disabled,
          label: 'Save Changes',
          loading: submitting,
          onClick: applyChanges,
        }}
        secondaryButtonProps={{
          disabled: !hasUnsavedChanges || disabled,
          label: 'Discard Changes',
          onClick: () => setDiscardChangesModalOpen(true),
        }}
      />
      <DiscardChangesDialog
        handleClose={() => setDiscardChangesModalOpen(false)}
        handleDiscard={() => {
          setDiscardChangesModalOpen(false);
          setGeneralErrors(undefined);
          setPolicy({
            inbound: rules.inbound_policy,
            outbound: rules.outbound_policy,
          });
          inboundDispatch({ type: 'DISCARD_CHANGES' });
          outboundDispatch({ type: 'DISCARD_CHANGES' });
        }}
        isOpen={discardChangesModalOpen}
      />
    </>
  );
});

const StyledActionsPanel = styled(ActionsPanel, {
  label: 'StyledActionsPanel',
})({
  float: 'right',
});

const StyledDiv = styled('div', { label: 'StyledDiv' })(({ theme }) => ({
  marginBottom: theme.spacing(4),
  marginTop: theme.spacing(2),
}));

interface DiscardChangesDialogProps {
  handleClose: () => void;
  handleDiscard: () => void;
  isOpen: boolean;
}

export const DiscardChangesDialog: React.FC<DiscardChangesDialogProps> =
  React.memo((props) => {
    const { handleClose, handleDiscard, isOpen } = props;

    const actions = React.useCallback(
      () => (
        <ActionsPanel
          primaryButtonProps={{
            label: 'Go back and review changes',
            onClick: handleClose,
          }}
          secondaryButtonProps={{
            label: 'Discard changes',
            onClick: handleDiscard,
          }}
        />
      ),
      [handleDiscard, handleClose]
    );

    return (
      <ConfirmationDialog
        actions={actions}
        onClose={() => handleClose()}
        open={isOpen}
        title="Discard Firewall changes?"
      >
        <Typography variant="subtitle1">
          Are you sure you want to discard changes to this Firewall?
        </Typography>
      </ConfirmationDialog>
    );
  });
