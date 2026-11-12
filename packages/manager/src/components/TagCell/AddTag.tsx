import {
  updateTagsSuggestionsData,
  useAllTagsQuery,
  useProfile,
} from '@linode/queries';
import { Autocomplete } from '@linode/ui';
import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';

interface AddTagProps {
  addTag: (tag: string) => Promise<void>;
  existingTags: string[];
  onClose?: () => void;
}

export const AddTag = (props: AddTagProps) => {
  const { addTag, existingTags, onClose } = props;

  const queryClient = useQueryClient();
  const { data: profile } = useProfile();

  // Determine if the user can list tags since it requires unrestricted access for /v4/tags endpoint
  const canListTags = profile?.restricted === false;
  const { data: accountTags, isFetching: accountTagsLoading } =
    useAllTagsQuery(canListTags);

  const [inputValue, setInputValue] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const suggestions = canListTags ? (accountTags ?? []) : [];
  const matchesInput = (label: string) =>
    label.toLowerCase() === inputValue.toLowerCase();

  const alreadyAttached = existingTags.some(matchesInput);
  const existsInSuggestions = suggestions.some((tag) =>
    matchesInput(tag.label)
  );

  const showAddOption =
    inputValue.trim() !== '' && !alreadyAttached && !existsInSuggestions;

  const tagOptions: { displayLabel?: string; label: string }[] = [
    ...(showAddOption
      ? [{ displayLabel: `Add "${inputValue}"`, label: inputValue }]
      : []),
    ...suggestions.filter(
      (tag) =>
        !existingTags.some(
          (existingTag) => existingTag.toLowerCase() === tag.label.toLowerCase()
        )
    ),
  ];

  const handleAddTag = (newTag: string) => {
    setLoading(true);
    addTag(newTag)
      .then(() => {
        if (canListTags && accountTags) {
          updateTagsSuggestionsData(
            [...accountTags, { label: newTag }],
            queryClient
          );
        }
      })
      .finally(() => {
        setLoading(false);
        if (onClose) {
          onClose();
        }
      });
  };

  return (
    <Autocomplete
      disableClearable
      forcePopupIcon
      label="Add a Tag"
      loading={(canListTags && accountTagsLoading) || loading}
      noOptionsText={
        inputValue.trim().length === 0 ? (
          'No tags to choose from. Type to add a tag.'
        ) : (
          <i>{`"${inputValue}" already added`}</i>
        )
      }
      onBlur={() => {
        if (onClose) {
          onClose();
        }
      }}
      onChange={(_, value) => {
        if (value) {
          handleAddTag(typeof value === 'string' ? value : value.label);
        }
      }}
      onInputChange={(_, value) => setInputValue(value)}
      openOnFocus
      options={tagOptions}
      placeholder="Add a Tag"
      renderOption={(props, option) => {
        const { key, ...rest } = props;

        return (
          <li {...rest} key={key}>
            {option.displayLabel ?? option.label}
          </li>
        );
      }}
      sx={{ width: '100%' }}
      textFieldProps={{ autoFocus: true, hideLabel: true }}
    />
  );
};
