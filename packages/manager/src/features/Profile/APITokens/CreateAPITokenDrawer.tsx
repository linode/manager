import { getErrorMap } from '@akamai/compute-ui-core/api';
import {
  useCreatePersonalAccessTokenMutation,
  useProfile,
} from '@linode/queries';
import {
  ActionsPanel,
  Drawer,
  FormControl,
  FormHelperText,
  Notice,
  Radio,
  Select,
  TextField,
} from '@linode/ui';
import { useFormik } from 'formik';
import { DateTime } from 'luxon';
import * as React from 'react';

import { TableBody } from 'src/components/TableBody';
import { TableCell } from 'src/components/TableCell';
import { TableHead } from 'src/components/TableHead';
import { TableRow } from 'src/components/TableRow';
import { ISO_DATETIME_NO_TZ_FORMAT } from 'src/constants';
import { useIsInferencePlatformEnabled } from 'src/features/InferencePlatform/utils';
import { VPC_READ_ONLY_TOOLTIP } from 'src/features/VPCs/constants';
import { useFlags } from 'src/hooks/useFlags';
import { useIsAkamaiAccount } from 'src/hooks/useIsAkamaiAccount';
import { useIsNATGatewaysEnabled } from 'src/hooks/useIsNATGatewaysEnabled';
import { useRestrictedGlobalGrantCheck } from 'src/hooks/useRestrictedGlobalGrantCheck';

import { AccessCell } from './AccessCell';
import {
  StyledAccessCell,
  StyledPermissionsCell,
  StyledPermsTable,
  StyledSelectAllPermissionsCell,
  StyledSelectCell,
} from './APITokenDrawer.styles';
import {
  allScopesAreTheSame,
  basePermNameMap,
  hasAccessBeenSelectedForAllScopes,
  levelMap,
  permTuplesToScopeString,
  scopeStringToPermTuples,
} from './utils';

import type { Permission } from './utils';

type Expiry = [string, string];

export const genExpiryTups = (hasRestrictedExpiry = false): Expiry[] => {
  if (hasRestrictedExpiry) {
    // Internal accounts: max and default expiry is 3 months, no "Never".
    return [
      [
        'In 3 months',
        DateTime.local()
          .plus({ months: 3 })
          .startOf('day')
          .toFormat(ISO_DATETIME_NO_TZ_FORMAT),
      ],
      [
        'In 1 month',
        DateTime.local()
          .plus({ months: 1 })
          .startOf('day')
          .toFormat(ISO_DATETIME_NO_TZ_FORMAT),
      ],
    ];
  }

  return [
    [
      'In 6 months',
      DateTime.local()
        .plus({ months: 6 })
        .startOf('day')
        .toFormat(ISO_DATETIME_NO_TZ_FORMAT),
    ],
    [
      'In 3 months',
      DateTime.local()
        .plus({ months: 3 })
        .startOf('day')
        .toFormat(ISO_DATETIME_NO_TZ_FORMAT),
    ],
    [
      'In 1 month',
      DateTime.local()
        .plus({ months: 1 })
        .startOf('day')
        .toFormat(ISO_DATETIME_NO_TZ_FORMAT),
    ],
    [
      'Never',
      DateTime.local()
        .plus({ years: 200 })
        .startOf('day')
        .toFormat(ISO_DATETIME_NO_TZ_FORMAT),
    ],
  ];
};

export interface ExcludedScope {
  defaultAccessLevel: number;
  invalidAccessLevels: number[];
  name: string;
}

interface RadioButton extends HTMLInputElement {
  name: string;
}

interface Props {
  onClose: () => void;
  open: boolean;
  showSecret: (token: string) => void;
}

export const CreateAPITokenDrawer = (props: Props) => {
  const { isAkamaiAccount } = useIsAkamaiAccount();
  const { patTokenExpiryChanges } = useFlags();
  const hasRestrictedExpiry =
    isAkamaiAccount && Boolean(patTokenExpiryChanges?.enabled);
  const expiryTups = genExpiryTups(hasRestrictedExpiry);
  const { onClose, open, showSecret } = props;

  const initialValues = {
    expiry: expiryTups[0][1],
    label: '',
    scopes: scopeStringToPermTuples('', true),
  };

  const { data: profile } = useProfile();

  const {
    error,
    isPending,
    mutateAsync: createPersonalAccessToken,
  } = useCreatePersonalAccessTokenMutation();

  const isChildAccountAccessRestricted = useRestrictedGlobalGrantCheck({
    globalGrantType: 'child_account_access',
  });

  const { isInferencePlatformEnabled } = useIsInferencePlatformEnabled();

  const { isNATGatewaysEnabled } = useIsNATGatewaysEnabled();

  // Visually hide the "Child Account Access" permission even though it's still part of the base perms.
  const hideChildAccountAccessScope =
    profile?.user_type !== 'parent' || isChildAccountAccessRestricted;

  // Hide Inference scope when the feature is not enabled
  const hideInferenceScope = !isInferencePlatformEnabled;

  // Hide NAT Gateways scope when the feature is not enabled
  const hideNATGatewaysScope = !isNATGatewaysEnabled;

  const form = useFormik<{
    expiry: string;
    label: string;
    scopes: Permission[];
  }>({
    initialValues,
    async onSubmit(values) {
      const excludedScopes: Array<
        'child_account' | 'inference' | 'natgateways'
      > = [];
      if (hideChildAccountAccessScope) {
        excludedScopes.push('child_account');
      }
      if (hideInferenceScope) {
        excludedScopes.push('inference');
      }
      if (hideNATGatewaysScope) {
        excludedScopes.push('natgateways');
      }
      const { token } = await createPersonalAccessToken({
        expiry: values.expiry,
        label: values.label,
        scopes: permTuplesToScopeString(values.scopes, excludedScopes),
      });
      onClose();
      showSecret(token ?? 'Secret not available');
    },
  });

  React.useEffect(() => {
    if (open) {
      form.resetForm({ values: initialValues });
    }
  }, [open]);

  const handleScopeChange = (e: React.SyntheticEvent<RadioButton>): void => {
    const newScopes = form.values.scopes;
    const targetIndex = newScopes.findIndex(
      (scopeTup: Permission) => scopeTup[0] === e.currentTarget.name
    );
    if (targetIndex !== undefined) {
      newScopes[targetIndex][1] = +e.currentTarget.value;
    }
    form.setFieldValue('scopes', newScopes);
  };

  const handleSelectAllScopes = (
    e: React.SyntheticEvent<RadioButton>
  ): void => {
    const value = +e.currentTarget.value;
    const newScopes = form.values.scopes.map((scope): Permission => {
      // Check the excluded scopes object to see if the current scope will have its own defaults.
      const indexOfExcludedScope = excludedScopesFromSelectAll.findIndex(
        (excludedScope) =>
          excludedScope.name === scope[0] &&
          excludedScope.invalidAccessLevels.includes(value)
      );

      // Set an excluded scope based on its default access level, not the given Select All value.
      if (indexOfExcludedScope >= 0) {
        return [
          scope[0],
          excludedScopesFromSelectAll[indexOfExcludedScope].defaultAccessLevel,
        ];
      }
      return [scope[0], value];
    });
    form.setFieldValue('scopes', newScopes);
  };

  // Permission scopes with a different default when Selecting All for the specified access level.
  const excludedScopesFromSelectAll: ExcludedScope[] = [
    {
      defaultAccessLevel: levelMap.none,
      invalidAccessLevels: [levelMap.read_only],
      name: 'vpc',
    },
    ...(hideChildAccountAccessScope
      ? [
          {
            defaultAccessLevel: levelMap.hidden,
            invalidAccessLevels: [
              levelMap.read_only,
              levelMap.read_write,
              levelMap.none,
            ],
            name: 'child_account',
          },
        ]
      : []),
    ...(hideInferenceScope
      ? [
          {
            defaultAccessLevel: levelMap.hidden,
            invalidAccessLevels: [
              levelMap.read_only,
              levelMap.read_write,
              levelMap.none,
            ],
            name: 'inference',
          },
        ]
      : []),
    ...(hideNATGatewaysScope
      ? [
          {
            defaultAccessLevel: levelMap.hidden,
            invalidAccessLevels: [
              levelMap.read_only,
              levelMap.read_write,
              levelMap.none,
            ],
            name: 'natgateways',
          },
        ]
      : []),
  ];

  const indexOfColumnWhereAllAreSelected = allScopesAreTheSame(
    form.values.scopes,
    excludedScopesFromSelectAll
  );

  const errorMap = getErrorMap(['label', 'scopes'], error);

  const expiryList = expiryTups.map((expiryTup: Expiry) => {
    return { label: expiryTup[0], value: expiryTup[1] };
  });

  // Filter permissions for all users except parent user accounts.
  const allPermissions = form.values.scopes;

  return (
    <Drawer onClose={onClose} open={open} title="Add Personal Access Token">
      {isAkamaiAccount &&
        patTokenExpiryChanges?.showNotification &&
        patTokenExpiryChanges.message && (
          <Notice text={patTokenExpiryChanges.message} variant="warning" />
        )}
      {errorMap.none && <Notice text={errorMap.none} variant="error" />}
      <TextField
        errorText={errorMap.label}
        label="Label"
        name="label"
        onChange={form.handleChange}
        value={form.values.label}
      />
      <FormControl data-testid="expiry-select">
        <Select
          label="Expiry"
          onChange={(_, selected) => {
            form.setFieldValue('expiry', selected.value);
          }}
          options={expiryList}
          value={expiryList.find((item) => item.value === form.values.expiry)}
        />
      </FormControl>
      <StyledPermsTable
        aria-label="Personal Access Token Permissions"
        spacingBottom={16}
        spacingTop={24}
      >
        <TableHead>
          <TableRow>
            <TableCell data-qa-perm-access>Access</TableCell>
            <TableCell data-qa-perm-no-access style={{ textAlign: 'center' }}>
              No Access
            </TableCell>
            <TableCell data-qa-perm-read noWrap style={{ textAlign: 'center' }}>
              Read Only
            </TableCell>
            <TableCell data-qa-perm-rw style={{ textAlign: 'left' }}>
              Read/Write
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow data-qa-row="Select All">
            <StyledSelectCell padding="checkbox">Select All</StyledSelectCell>
            <StyledSelectAllPermissionsCell padding="checkbox">
              <Radio
                checked={indexOfColumnWhereAllAreSelected === 0}
                data-qa-perm-no-access-radio
                data-testid="set-all-no-access"
                inputProps={{
                  'aria-label': 'Select no access for all',
                }}
                name="Select All"
                onChange={handleSelectAllScopes}
                value="0"
              />
            </StyledSelectAllPermissionsCell>
            <StyledSelectAllPermissionsCell padding="checkbox">
              <Radio
                checked={indexOfColumnWhereAllAreSelected === 1}
                data-qa-perm-read-radio
                data-testid="set-all-read"
                inputProps={{
                  'aria-label': 'Select read-only for all',
                }}
                name="Select All"
                onChange={handleSelectAllScopes}
                value="1"
              />
            </StyledSelectAllPermissionsCell>
            <StyledSelectAllPermissionsCell padding="checkbox">
              <Radio
                checked={indexOfColumnWhereAllAreSelected === 2}
                data-qa-perm-rw-radio
                data-testid="set-all-write"
                inputProps={{
                  'aria-label': 'Select read/write for all',
                }}
                name="Select All"
                onChange={handleSelectAllScopes}
                value="2"
              />
            </StyledSelectAllPermissionsCell>
          </TableRow>
          {allPermissions.map((scopeTup) => {
            if (
              !basePermNameMap[scopeTup[0]] ||
              (hideChildAccountAccessScope &&
                basePermNameMap[scopeTup[0]] === 'Child Account Access') ||
              (hideInferenceScope &&
                basePermNameMap[scopeTup[0]] === 'Inference') ||
              (hideNATGatewaysScope &&
                basePermNameMap[scopeTup[0]] === 'NAT Gateways')
            ) {
              return null;
            }

            const scopeIsForVPC = scopeTup[0] === 'vpc';

            return (
              <TableRow
                data-qa-row={basePermNameMap[scopeTup[0]]}
                key={scopeTup[0]}
              >
                <StyledAccessCell padding="checkbox">
                  {basePermNameMap[scopeTup[0]]}
                </StyledAccessCell>
                <StyledPermissionsCell padding="checkbox">
                  <AccessCell
                    active={scopeTup[1] === 0}
                    disabled={false}
                    onChange={handleScopeChange}
                    scope="0"
                    scopeDisplay={scopeTup[0]}
                    viewOnly={false}
                  />
                </StyledPermissionsCell>
                <StyledPermissionsCell padding="checkbox">
                  <AccessCell
                    active={scopeTup[1] === 1}
                    disabled={scopeIsForVPC} // "Read Only" is not a valid scope for VPC
                    onChange={handleScopeChange}
                    scope="1"
                    scopeDisplay={scopeTup[0]}
                    tooltipText={
                      scopeIsForVPC ? VPC_READ_ONLY_TOOLTIP : undefined
                    }
                    viewOnly={false}
                  />
                </StyledPermissionsCell>
                <StyledPermissionsCell padding="checkbox">
                  <AccessCell
                    active={scopeTup[1] === 2}
                    disabled={false}
                    onChange={handleScopeChange}
                    scope="2"
                    scopeDisplay={scopeTup[0]}
                    viewOnly={false}
                  />
                </StyledPermissionsCell>
              </TableRow>
            );
          })}
        </TableBody>
      </StyledPermsTable>
      {errorMap.scopes && (
        <FormHelperText error>{errorMap.scopes}</FormHelperText>
      )}
      <ActionsPanel
        primaryButtonProps={{
          'data-testid': 'create-button',
          disabled: !hasAccessBeenSelectedForAllScopes(form.values.scopes, [
            ...(hideChildAccountAccessScope ? ['child_account'] : []),
            ...(hideInferenceScope ? ['inference'] : []),
            ...(hideNATGatewaysScope ? ['natgateways'] : []),
          ] as Array<'child_account' | 'inference' | 'natgateways'>),
          label: 'Create Token',
          loading: isPending,
          onClick: () => form.handleSubmit(),
        }}
        secondaryButtonProps={{ label: 'Cancel', onClick: onClose }}
      />
    </Drawer>
  );
};
