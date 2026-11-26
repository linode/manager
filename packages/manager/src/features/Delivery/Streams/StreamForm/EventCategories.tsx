import { subType } from '@linode/api-v4';
import { Box, Checkbox, FormHelperText, TooltipIcon } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { FormGroup } from 'src/components/FormGroup';
import { FormLabel } from 'src/components/FormLabel';

import type { StreamAndDestinationFormType } from './types';
import type { SubType } from '@linode/api-v4';

const eventCategoryOptions: {
  description: string;
  label: string;
  value: SubType;
}[] = [
  {
    description:
      'changes to resources and settings made in Cloud Manager, the API, or the CLI.',
    label: 'Management Events',
    value: subType.ManagementEvents,
  },
  {
    description:
      'operations on data inside your resources, such as reading or writing objects.',
    label: 'Data Events',
    value: subType.DataEvents,
  },
  {
    description: 'sign-ins, token use, and changes to users and permissions.',
    label: 'Login Events',
    value: subType.LoginEvents,
  },
];

export const EventCategories = () => {
  const { control, setValue } = useFormContext<StreamAndDestinationFormType>();
  const theme = useTheme();

  const getUpdatedCategories = (
    selectedCategories: SubType[],
    value: SubType,
    checked: boolean
  ) =>
    checked
      ? [...selectedCategories, value]
      : selectedCategories.filter((selected) => selected !== value);

  return (
    <Controller
      control={control}
      name="stream.details.sub_types"
      render={({ field, fieldState: { error } }) => {
        const selectedCategories = field.value ?? [];
        return (
          <Box
            component="fieldset"
            sx={(theme) => ({
              mt: theme.spacingFunction(16),
            })}
          >
            <FormLabel
              component="legend"
              error={!!error}
              sx={{ alignItems: 'center', display: 'flex' }}
            >
              Event Category
              <TooltipIcon
                labelTooltipIconSize="small"
                status="info"
                sxTooltipIcon={{ p: 0, pl: 1 }}
                text={
                  <Box>
                    <strong>Event Categories</strong>
                    {eventCategoryOptions.map(
                      ({ description, label, value }) => (
                        <div
                          key={value}
                          style={{ marginTop: theme.spacingFunction(8) }}
                        >
                          <strong>{label}</strong> – {description}
                        </div>
                      )
                    )}
                  </Box>
                }
              />
            </FormLabel>
            <FormGroup>
              {eventCategoryOptions.map(({ label, value }, index) => (
                <Checkbox
                  checked={selectedCategories.includes(value)}
                  key={value}
                  name={field.name}
                  onBlur={field.onBlur}
                  onChange={(_, checked) =>
                    setValue(
                      field.name,
                      getUpdatedCategories(selectedCategories, value, checked),
                      { shouldDirty: true, shouldValidate: true }
                    )
                  }
                  slotProps={{
                    input: { ref: index === 0 ? field.ref : undefined },
                  }}
                  sxFormLabel={() => ({ ml: '-8px' })}
                  text={label}
                  value={value}
                />
              ))}
            </FormGroup>
            {error && <FormHelperText error>{error.message}</FormHelperText>}
          </Box>
        );
      }}
    />
  );
};
