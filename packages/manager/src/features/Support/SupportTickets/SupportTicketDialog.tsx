import { getErrorStringOrDefault } from '@akamai/compute-ui-core/api';
import { yupResolver } from '@hookform/resolvers/yup';
import { getLiveChatToken, uploadAttachment } from '@linode/api-v4/lib/support';
import { useCreateSupportTicketMutation } from '@linode/queries';
import {
  Accordion,
  Autocomplete,
  Box,
  Button,
  Dialog,
  Notice,
  TextField,
  Typography,
} from '@linode/ui';
import { reduceAsync, scrollErrorIntoViewV2 } from '@linode/utilities';
import { useLocation } from '@tanstack/react-router';
import * as React from 'react';
import type { JSX } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';
import { debounce } from 'throttle-debounce';

import {
  reinitializeLiveChat,
  teardownLiveChat,
} from 'src/hooks/useLiveChatBootstrap';
import { sendSupportTicketExitEvent } from 'src/utilities/analytics/customEventAnalytics';
import { storage, supportTicketStorageDefaults } from 'src/utilities/storage';

import { AttachFileForm } from '../AttachFileForm';
import { MarkdownReference } from '../SupportTicketDetail/TabbedReply/MarkdownReference';
import { TabbedReply } from '../SupportTicketDetail/TabbedReply/TabbedReply';
import { updateFileAtIndex } from '../ticketUtils';
import {
  ENTITY_ID_TO_NAME_MAP,
  SCHEMA_MAP,
  SEVERITY_LABEL_MAP,
  SEVERITY_OPTIONS,
  SUPPORT_TICKET_PENDO_IDS,
  TICKET_SEVERITY_TOOLTIP_TEXT,
  TICKET_TYPE_MAP,
} from './constants';
import {
  LIVE_CHAT_ENABLE_EVENT,
  LIVE_CHAT_FAILED_EVENT,
  LIVE_CHAT_READY_EVENT,
  SUPPORT_TOPIC_GENERAL,
} from './liveChatConstants';
import { SupportTicketAccountLimitFields } from './SupportTicketAccountLimitFields';
import { SupportTicketProductSelectionFields } from './SupportTicketProductSelectionFields';
import { SupportTicketSMTPFields } from './SupportTicketSMTPFields';
import {
  formatDescription,
  useLiveChatAvailability,
  useLiveChatCapability,
  useTicketSeverityCapability,
} from './ticketUtils';

import type { FileAttachment } from '../index';
import type { AttachmentError } from '../SupportTicketDetail/SupportTicketDetail';
import type { AccountLimitCustomFields } from './SupportTicketAccountLimitFields';
import type { SMTPCustomFields } from './SupportTicketSMTPFields';
import type {
  CreateKubeClusterPayload,
  CreateLinodeRequest,
  TicketSeverity,
} from '@linode/api-v4';
import type { EntityForTicketDetails } from 'src/components/SupportLink/SupportLink';

interface Accumulator {
  errors: AttachmentError[];
  success: string[];
}

interface AttachmentWithTarget {
  file: FormData;
  ticketId: number;
}

interface ErrorWithOptionalResponseStatus {
  response?: {
    status?: number;
  };
}

const isErrorWithOptionalResponseStatus = (
  error: unknown
): error is ErrorWithOptionalResponseStatus => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const maybeResponse = (error as { response?: unknown }).response;

  if (typeof maybeResponse !== 'object' || maybeResponse === null) {
    return false;
  }

  const maybeStatus = (maybeResponse as { status?: unknown }).status;
  return typeof maybeStatus === 'number' || typeof maybeStatus === 'undefined';
};

const LIVE_CHAT_TICKET_FALLBACK_MESSAGE =
  'Live chat is not available right now. Please open a support ticket instead.';

let hasLiveChatFailedThisSession = false;

export type EntityType =
  | 'bucket'
  | 'database_id'
  | 'domain_id'
  | 'firewall_id'
  | 'general'
  | 'linode_id'
  | 'lkecluster_id'
  | 'nodebalancer_id'
  | 'none'
  | 'volume_id'
  | 'vpc_id';

export type TicketType = 'accountLimit' | 'general' | 'smtp';

export type AllSupportTicketFormFields = SupportTicketFormFields &
  SMTPCustomFields &
  AccountLimitCustomFields;

export type FormPayloadValues =
  | Partial<CreateKubeClusterPayload>
  | Partial<CreateLinodeRequest>;

export interface TicketTypeData {
  dialogTitle: string;
  helperText: JSX.Element | string;
  ticketTitle?: string;
}

export interface SupportTicketDialogProps {
  children?: React.ReactNode;
  hideProductSelection?: boolean;
  keepOpenOnSuccess?: boolean;
  onClose: () => void;
  onSuccess: (ticketId: number, attachmentErrors?: AttachmentError[]) => void;
  open: boolean;
  prefilledDescription?: string;
  prefilledEntity?: EntityForTicketDetails;
  prefilledTicketType?: TicketType;
  prefilledTitle?: string;
}

export interface SupportTicketFormFields {
  description: string;
  entity?: EntityForTicketDetails;
  entityId: string;
  entityInputValue: string;
  entityType: EntityType;
  formPayloadValues?: FormPayloadValues;
  selectedSeverity: TicketSeverity | undefined;
  summary: string;
  ticketType: TicketType;
  title?: string;
}

export interface SupportTicketLocationState {
  description?: SupportTicketDialogProps['prefilledDescription'];
  entity?: SupportTicketDialogProps['prefilledEntity'];
  entityInputValue?: SupportTicketFormFields['entityInputValue'];
  entityType?: SupportTicketFormFields['entityType'];
  formPayloadValues?: SupportTicketFormFields['formPayloadValues'];
  liveChatDisabled?: boolean;
  ticketType?: SupportTicketDialogProps['prefilledTicketType'];
  title?: SupportTicketDialogProps['prefilledTitle'];
}

export const entitiesToItems = (type: string, entities: any) => {
  return entities.map((entity: any) => {
    return type === 'domain_id'
      ? // Domains don't have labels
        { label: entity.domain, value: entity.id }
      : { label: entity.label, value: entity.id };
  });
};

export const getInitialValue = (
  fromProps?: string,
  fromStorage?: string
): string => {
  return fromProps ?? fromStorage ?? '';
};

export const SupportTicketDialog = (props: SupportTicketDialogProps) => {
  const {
    open,
    prefilledDescription,
    prefilledEntity,
    prefilledTicketType,
    prefilledTitle,
  } = props;

  const location = useLocation();
  const locationState = location.state as SupportTicketLocationState;
  const liveChatEnabled = useLiveChatCapability();
  const {
    isLiveChatAvailable: liveChatAvailable,
    isAvailabilityLoading,
    refetchAvailability,
  } = useLiveChatAvailability(liveChatEnabled && open);
  const showLiveChatFallbackWarning = Boolean(locationState?.liveChatDisabled);

  // Collect prefilled data from props or Link parameters.
  const _prefilledDescription: string | undefined =
    prefilledDescription ?? locationState?.description ?? undefined;
  const _prefilledEntity: EntityForTicketDetails | undefined =
    prefilledEntity ?? locationState?.entity ?? undefined;
  const _prefilledTitle: string | undefined =
    prefilledTitle ?? locationState?.title ?? undefined;
  const prefilledFormPayloadValues: FormPayloadValues | undefined =
    locationState?.formPayloadValues ?? undefined;
  const prefilledEntityType: EntityType | undefined =
    locationState?.entityType ?? undefined;
  const prefilledEntityInputValue: string | undefined =
    locationState?.entityInputValue ?? undefined;
  const _prefilledTicketType: TicketType | undefined =
    prefilledTicketType ?? locationState?.ticketType ?? undefined;

  // Use the prefilled title if one is given, otherwise, use any default prefill titles by ticket type, if extant.
  const newPrefilledTitle = _prefilledTitle
    ? _prefilledTitle
    : _prefilledTicketType && TICKET_TYPE_MAP[_prefilledTicketType]
      ? TICKET_TYPE_MAP[_prefilledTicketType].ticketTitle
      : undefined;

  const formContainerRef = React.useRef<HTMLFormElement>(null);

  const hasSeverityCapability = useTicketSeverityCapability();

  const valuesFromStorage = storage.supportTicket.get();

  // Ticket information
  const form = useForm<SupportTicketFormFields>({
    defaultValues: {
      description: getInitialValue(
        _prefilledDescription,
        valuesFromStorage.description
      ),
      entityId: _prefilledEntity?.id ? String(_prefilledEntity.id) : '',
      entityInputValue: prefilledEntityInputValue ?? '',
      entityType:
        _prefilledEntity?.type ??
        prefilledEntityType ??
        (valuesFromStorage.entityType === 'general'
          ? 'none'
          : (valuesFromStorage.entityType ?? 'none')),
      summary: getInitialValue(newPrefilledTitle, valuesFromStorage.summary),
      ticketType: _prefilledTicketType ?? 'general',
    },
    resolver: yupResolver(SCHEMA_MAP[_prefilledTicketType ?? 'general']),
  });

  const {
    description,
    entityId,
    entityInputValue,
    entityType,
    selectedSeverity,
    summary,
    ticketType,
  } = form.watch();

  const [liveChatFailed, setLiveChatFailed] = React.useState(
    hasLiveChatFailedThisSession
  );
  const [showChatTimeoutWarning, setShowChatTimeoutWarning] =
    React.useState(false);

  const isAccountBillingTopic =
    entityType === SUPPORT_TOPIC_GENERAL &&
    entityInputValue !== SUPPORT_TOPIC_GENERAL;

  const rootErrorMessage = form.formState.errors.root?.message;
  const noticeMessage = rootErrorMessage ?? LIVE_CHAT_TICKET_FALLBACK_MESSAGE;
  const shouldShowFallbackNotice = Boolean(
    form.formState.errors.root ||
      (showLiveChatFallbackWarning && isAccountBillingTopic)
  );
  const isLiveChatFallbackVisible =
    open &&
    ticketType === 'general' &&
    shouldShowFallbackNotice &&
    noticeMessage === LIVE_CHAT_TICKET_FALLBACK_MESSAGE;

  React.useEffect(() => {
    if (
      isLiveChatFallbackVisible &&
      typeof window.pendo?.track === 'function'
    ) {
      window.pendo.track('Support Ticket - Live Chat Notification Displayed', {
        source: 'salesforce_live_chat',
        environment: 'akamai_cloud_manager',
      });
    }
  }, [isLiveChatFallbackVisible]);

  const isLiveChatAvailable =
    liveChatEnabled &&
    liveChatAvailable &&
    !liveChatFailed &&
    !locationState?.liveChatDisabled;

  const isEligibleForLiveChat = isAccountBillingTopic && isLiveChatAvailable;

  const isLiveChatAvailabilityPending =
    isAccountBillingTopic && isAvailabilityLoading;

  const { mutateAsync: createSupportTicket } = useCreateSupportTicketMutation();

  const [files, setFiles] = React.useState<FileAttachment[]>([]);

  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const liveChatCleanupRef = React.useRef<(() => void) | null>(null);
  const liveChatInitializingRef = React.useRef(false);
  const liveChatAbortedRef = React.useRef(false);

  // Clean up pending live chat listeners/timeouts if the dialog unmounts.
  React.useEffect(() => {
    return () => {
      liveChatAbortedRef.current = true;
      if (liveChatInitializingRef.current) {
        teardownLiveChat();
      }
      liveChatCleanupRef.current?.();
      liveChatCleanupRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    if (!open) {
      if (liveChatInitializingRef.current) {
        liveChatAbortedRef.current = true;
        teardownLiveChat();
      }
      // Abort any in-flight live chat wait so a stale outcome can't fire after close.
      liveChatCleanupRef.current?.();
      setShowChatTimeoutWarning(false);
      resetDialog();
    }
  }, [open]);

  // Persist a live chat failure for the rest of the page session so the user
  // can't reattempt live chat after one failure, even after reopening the dialog.
  React.useEffect(() => {
    if (liveChatFailed) {
      hasLiveChatFailedThisSession = true;
    }
  }, [liveChatFailed]);

  React.useEffect(() => {
    if (open && liveChatEnabled) {
      refetchAvailability();
    }
  }, [open, liveChatEnabled, refetchAvailability]);

  /**
   * Store 'general' support ticket data in local storage if it exists.
   * Specific fields from other ticket types (e.g. smtp) will not be saved since the general form will render via 'Open New Ticket'.
   */
  const saveFormData = (values: SupportTicketFormFields) => {
    storage.supportTicket.set(values);
  };

  // Has to be a ref or else the timeout is redone with each render
  const debouncedSave = React.useRef(
    debounce(500, false, saveFormData)
  ).current;

  React.useEffect(() => {
    return () => {
      debouncedSave.cancel();
    };
  }, [debouncedSave]);

  React.useEffect(() => {
    // Store in-progress work to localStorage
    debouncedSave(form.getValues());
  }, [
    summary,
    description,
    entityId,
    entityInputValue,
    entityType,
    selectedSeverity,
  ]);

  /**
   * Clear the dialog completely if clearValues is passed (when canceling out of the dialog or successfully submitting)
   * or reset to the default values (from localStorage) otherwise.
   */
  const resetTicket = (clearValues: boolean = false) => {
    form.reset({
      ...form.formState.defaultValues,
      description: clearValues ? '' : valuesFromStorage.description,
      entityId: clearValues ? '' : valuesFromStorage.entityId,
      entityInputValue: clearValues ? '' : valuesFromStorage.entityInputValue,
      entityType: clearValues
        ? 'none'
        : valuesFromStorage.entityType === 'general'
          ? 'none'
          : valuesFromStorage.entityType,
      selectedSeverity: clearValues
        ? undefined
        : valuesFromStorage.selectedSeverity,
      summary: clearValues ? '' : valuesFromStorage.summary,
      ticketType: 'general',
    });
  };

  const resetDialog = (clearValues: boolean = false) => {
    if (clearValues) {
      debouncedSave.cancel();
      saveFormData(supportTicketStorageDefaults);
    }

    resetTicket(clearValues);
    setFiles([]);
  };

  const handleClose = () => {
    if (ticketType !== 'general') {
      window.setTimeout(() => resetDialog(true), 500);
    }
    props.onClose();
    sendSupportTicketExitEvent('Close');
  };

  const handleCancel = () => {
    props.onClose();
    window.setTimeout(() => resetDialog(true), 500);
    sendSupportTicketExitEvent('Cancel');
  };

  const updateFiles = (newFiles: FileAttachment[]) => {
    setFiles(newFiles);
  };

  const handleStartLiveChat = async () => {
    if (!summary.trim()) {
      form.setError('summary', {
        message: 'A title is required to start a live chat session.',
      });
      return;
    }

    const liveChatStartedAt = new Date().toISOString();

    liveChatInitializingRef.current = true;
    liveChatAbortedRef.current = false;
    reinitializeLiveChat();

    setSubmitting(true);
    setShowChatTimeoutWarning(false);
    form.clearErrors('root');

    const { data: isAvailableNow } = await refetchAvailability();

    if (isAvailableNow !== true) {
      setLiveChatFailed(true);
      form.setError('root', { message: LIVE_CHAT_TICKET_FALLBACK_MESSAGE });
      setSubmitting(false);
      return;
    }

    try {
      const { chat_token } = await getLiveChatToken();

      if (liveChatAbortedRef.current) {
        return;
      }

      if (!chat_token) {
        form.setError('root', {
          message:
            'Unable to start live chat because no chat token was returned.',
        });
        setLiveChatFailed(true);
        setSubmitting(false);
        return;
      }

      window.sessionStorage.setItem('LiveChatToken', chat_token);
      window.sessionStorage.setItem('LiveChatSubject', summary);
      window.sessionStorage.setItem('LiveChatDescription', description);
      window.sessionStorage.setItem('LiveChatStartedAt', liveChatStartedAt);
      window.sessionStorage.setItem('EnableLiveChat', 'true');

      const liveChatOutcomePromise = new Promise<
        'cancelled' | 'failed' | 'ready' | 'timeout'
      >((resolve) => {
        let settled = false;

        const cleanup = () => {
          window.clearTimeout(warningTimeout);
          window.clearTimeout(responseTimeout);
          window.removeEventListener(LIVE_CHAT_READY_EVENT, handleReady);
          window.removeEventListener(LIVE_CHAT_FAILED_EVENT, handleFailed);
          liveChatCleanupRef.current = null;
        };

        const settle = (
          outcome: 'cancelled' | 'failed' | 'ready' | 'timeout'
        ) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(outcome);
        };

        const handleReady = () => settle('ready');
        const handleFailed = () => settle('failed');

        const warningTimeout = window.setTimeout(() => {
          setShowChatTimeoutWarning(true);
        }, 15000);

        const responseTimeout = window.setTimeout(
          () => settle('timeout'),
          45000
        );

        // Store cancel so the user (or unmount) can abort the wait.
        liveChatCleanupRef.current = () => settle('cancelled');

        window.addEventListener(LIVE_CHAT_READY_EVENT, handleReady, {
          once: true,
        });
        window.addEventListener(LIVE_CHAT_FAILED_EVENT, handleFailed, {
          once: true,
        });
      });

      window.dispatchEvent(new Event(LIVE_CHAT_ENABLE_EVENT));

      const liveChatOutcome = await liveChatOutcomePromise;

      if (liveChatOutcome === 'cancelled') {
        // User chose to open a ticket instead — no error needed.
        return;
      }

      if (liveChatOutcome === 'failed') {
        teardownLiveChat();
        setLiveChatFailed(true);
        form.setError('root', {
          message: LIVE_CHAT_TICKET_FALLBACK_MESSAGE,
        });
        return;
      }

      if (liveChatOutcome === 'timeout') {
        teardownLiveChat();
        setLiveChatFailed(true);
        form.setError('root', {
          message: LIVE_CHAT_TICKET_FALLBACK_MESSAGE,
        });
        return;
      }

      liveChatInitializingRef.current = false;
      props.onClose();
      window.setTimeout(() => resetDialog(true), 500);
    } catch (err: unknown) {
      const status = isErrorWithOptionalResponseStatus(err)
        ? err.response?.status
        : undefined;
      if (status === 500) {
        setLiveChatFailed(true);
      } else {
        setLiveChatFailed(true);
        form.setError('root', {
          message: LIVE_CHAT_TICKET_FALLBACK_MESSAGE,
        });
      }
    } finally {
      liveChatInitializingRef.current = false;
      setShowChatTimeoutWarning(false);
      setSubmitting(false);
    }
  };

  const handleSwitchToTicket = () => {
    teardownLiveChat();
    liveChatCleanupRef.current?.();
    setLiveChatFailed(true);
    setShowChatTimeoutWarning(false);
    setSubmitting(false);
  };

  /* Reducer passed into reduceAsync (previously Bluebird.reduce) below.
   * Unfortunately, this reducer has side effects. Uploads each file and accumulates a list of
   * any upload errors. Also tracks loading state of each individual file. */
  const attachFileReducer = (
    accumulator: Accumulator,
    attachment: AttachmentWithTarget,
    idx: number
  ) => {
    return uploadAttachment(attachment.ticketId, attachment.file)
      .then(() => {
        /* null out an uploaded file after upload */
        setFiles((oldFiles) =>
          updateFileAtIndex(oldFiles, idx, {
            file: null,
            name: '',
            uploaded: true,
            uploading: false,
          })
        );
        return accumulator;
      })
      .catch((attachmentErrors) => {
        /*
         * Note! We want the first few uploads to succeed even if the last few
         * fail! Don't try to aggregate errors!
         */
        setFiles((oldFiles) =>
          updateFileAtIndex(oldFiles, idx, {
            uploading: false,
          })
        );
        const newError = getErrorStringOrDefault(
          attachmentErrors,
          'There was an error attaching this file. Please try again.'
        );
        return {
          ...accumulator,
          errors: [
            ...accumulator.errors,
            {
              error: newError,
              file: attachment.file.get('name'),
            },
          ],
        };
      });
  };

  /* Called after the ticket is successfully completed. */
  const attachFiles = (ticketId: number) => {
    const filesWithTarget: AttachmentWithTarget[] = files
      .filter((file) => !file.uploaded)
      .map((file, idx) => {
        setFiles((oldFiles) =>
          updateFileAtIndex(oldFiles, idx, {
            uploading: true,
          })
        );
        const formData = new FormData();
        formData.append('file', file.file ?? ''); // Safety check for TS only
        formData.append('name', file.name);
        return { file: formData, ticketId };
      });

    /* Upload each file as an attachment, and return a Promise that will resolve to
     *  an array of aggregated errors that may have occurred for individual uploads. */
    return reduceAsync(filesWithTarget, attachFileReducer, {
      errors: [],
      success: [],
    });
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    const { onSuccess } = props;

    if (isEligibleForLiveChat) {
      await handleStartLiveChat();
      return;
    }

    const _description = formatDescription(values, ticketType);

    // If this is an account limit ticket, we needed the entity type but won't actually send a valid entity selection.
    // Reset the entity type and id back to defaults.
    const _entityType =
      ticketType === 'accountLimit' ? 'general' : values.entityType;
    const _entityId = ticketType === 'accountLimit' ? '' : values.entityId;

    // Bucket selection is made optional as part of https://track.akamai.com/jira/browse/PDI-3289
    if (!['bucket', 'general', 'none'].includes(_entityType) && !_entityId) {
      form.setError('entityId', {
        message: `Please select a ${ENTITY_ID_TO_NAME_MAP[entityType]}.`,
      });

      return;
    }
    setSubmitting(true);

    const baseRequestPayload = {
      description: _description,
      severity: selectedSeverity,
      summary,
    };

    let requestPayload;
    if (_entityType === 'bucket') {
      requestPayload =
        _entityId && values.entityInputValue
          ? {
              bucket: values.entityInputValue,
              region: _entityId,
              ...baseRequestPayload,
            }
          : baseRequestPayload;
    } else if (['general', 'none'].includes(_entityType)) {
      requestPayload = baseRequestPayload;
    } else {
      requestPayload = {
        [_entityType]: Number(_entityId),
        ...baseRequestPayload,
      };
    }

    createSupportTicket(requestPayload)
      .then((response) => {
        return response;
      })
      .then((response) => {
        attachFiles(response!.id).then(({ errors: _errors }: Accumulator) => {
          setSubmitting(false);
          if (!props.keepOpenOnSuccess) {
            window.setTimeout(() => resetDialog(true), 500);
            props.onClose();
          }
          /* Errors will be an array of errors, or empty if all attachments succeeded. */
          onSuccess(response!.id, _errors);
        });
      })
      .catch((errResponse) => {
        /* This block will only handle errors in creating the actual ticket; attachment
         * errors are handled above. */
        for (const error of errResponse) {
          if (error.field) {
            form.setError(error.field, { message: error.reason });
          } else {
            form.setError('root', { message: error.reason });
          }
        }

        setSubmitting(false);
        scrollErrorIntoViewV2(formContainerRef);
      });
  });

  const selectedSeverityLabel =
    selectedSeverity && SEVERITY_LABEL_MAP.get(selectedSeverity);
  const selectedSeverityOption =
    selectedSeverity !== undefined && selectedSeverityLabel !== undefined
      ? {
          label: selectedSeverityLabel,
          value: selectedSeverity,
        }
      : undefined;

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit} ref={formContainerRef}>
        <Dialog
          fullHeight
          fullWidth
          onClose={handleClose}
          open={open}
          title={TICKET_TYPE_MAP[ticketType].dialogTitle}
        >
          {props.children || (
            <>
              <Typography data-qa-support-ticket-helper-text>
                {TICKET_TYPE_MAP[ticketType].helperText}
              </Typography>
              <Controller
                control={form.control}
                name="summary"
                render={({ field, fieldState }) => (
                  <TextField
                    data-qa-ticket-summary
                    errorText={fieldState.error?.message}
                    inputProps={{ maxLength: 64 }}
                    label="Title"
                    onBlur={(event) => {
                      field.onBlur();
                      if (event.target.value.trim()) {
                        form.clearErrors('summary');
                      }
                    }}
                    onChange={(event) => {
                      field.onChange(event);
                      if (event.target.value.trim()) {
                        form.clearErrors('summary');
                      }
                    }}
                    placeholder="Enter a title for your ticket."
                    required
                    value={summary}
                  />
                )}
              />
              {hasSeverityCapability && !isEligibleForLiveChat && (
                <Controller
                  control={form.control}
                  name="selectedSeverity"
                  render={({ field }) => (
                    <Autocomplete
                      autoHighlight
                      data-qa-ticket-severity
                      label="Severity"
                      onChange={(e, severity) =>
                        field.onChange(
                          severity !== null ? severity.value : undefined
                        )
                      }
                      options={SEVERITY_OPTIONS}
                      sx={{ maxWidth: 'initial' }}
                      textFieldProps={{
                        tooltipPosition: 'right',
                        tooltipText: TICKET_SEVERITY_TOOLTIP_TEXT,
                      }}
                      value={selectedSeverityOption ?? null}
                    />
                  )}
                />
              )}
            </>
          )}
          {ticketType === 'smtp' && <SupportTicketSMTPFields />}
          {ticketType === 'accountLimit' && (
            <SupportTicketAccountLimitFields
              prefilledFormPayloadValues={prefilledFormPayloadValues}
            />
          )}
          {(!ticketType || ticketType === 'general') && (
            <>
              {props.hideProductSelection ? null : (
                <SupportTicketProductSelectionFields
                  liveChat={isLiveChatAvailable}
                />
              )}
              {!isEligibleForLiveChat && entityType !== 'none' && (
                <>
                  <Box mt={1}>
                    <Controller
                      control={form.control}
                      name="description"
                      render={({ field, fieldState }) => (
                        <TabbedReply
                          descriptionFieldPendoId={
                            SUPPORT_TICKET_PENDO_IDS.descriptionField
                          }
                          descriptionTabPendoId={
                            SUPPORT_TICKET_PENDO_IDS.descriptionTab
                          }
                          error={fieldState.error?.message}
                          handleChange={field.onChange}
                          placeholder={
                            "Tell us more about the trouble you're having and any steps you've already taken to resolve it."
                          }
                          previewTabPendoId={
                            SUPPORT_TICKET_PENDO_IDS.previewTab
                          }
                          required
                          value={description}
                        />
                      )}
                    />
                  </Box>
                  <Accordion
                    detailProps={{ sx: { p: 0.25 } }}
                    heading="Formatting Tips"
                    summaryProps={{ sx: { paddingX: 0.25 } }}
                    sx={(theme) => ({ mt: `${theme.spacing(0.5)} !important` })} // forcefully disable margin when accordion is expanded
                  >
                    <MarkdownReference />
                  </Accordion>
                  <AttachFileForm
                    attachButtonPendoId={SUPPORT_TICKET_PENDO_IDS.attachButton}
                    files={files}
                    updateFiles={updateFiles}
                  />
                </>
              )}
              {showChatTimeoutWarning && isEligibleForLiveChat && (
                <Notice
                  data-qa-notice
                  spacingTop={16}
                  text="Chat is taking longer than expected to connect. You can continue waiting or open a ticket directly."
                  variant="info"
                />
              )}
              {shouldShowFallbackNotice && (
                <Notice
                  data-qa-notice
                  spacingTop={16}
                  text={noticeMessage}
                  variant={
                    form.formState.errors.root &&
                    form.formState.errors.root.message !==
                      LIVE_CHAT_TICKET_FALLBACK_MESSAGE
                      ? 'error'
                      : 'info'
                  }
                />
              )}
            </>
          )}
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              justifyContent: 'flex-end',
              mt: 2,
              pb: 1,
            }}
          >
            <Button
              buttonType="secondary"
              data-pendo-id={SUPPORT_TICKET_PENDO_IDS.cancelButton}
              data-testid="cancel"
              onClick={handleCancel}
            >
              Cancel
            </Button>
            {showChatTimeoutWarning && isEligibleForLiveChat && (
              <Button
                buttonType="outlined"
                data-testid="switch-to-ticket"
                onClick={handleSwitchToTicket}
              >
                Open Ticket
              </Button>
            )}
            <Button
              buttonType="primary"
              data-pendo-id={
                isEligibleForLiveChat
                  ? SUPPORT_TICKET_PENDO_IDS.openLiveChatButton
                  : SUPPORT_TICKET_PENDO_IDS.openTicketButton
              }
              data-testid="submit"
              loading={submitting || isLiveChatAvailabilityPending}
              onClick={
                isEligibleForLiveChat
                  ? handleStartLiveChat
                  : () => {
                      if (entityType === 'none') {
                        form.setError('entityType', {
                          message: 'Please select a category.',
                        });
                        if (!summary.trim()) {
                          form.setError('summary', {
                            message: 'Summary is required.',
                          });
                        }
                        return;
                      }
                      handleSubmit();
                    }
              }
            >
              {isEligibleForLiveChat ? 'Start a Live Chat' : 'Open Ticket'}
            </Button>
          </Box>
        </Dialog>
      </form>
    </FormProvider>
  );
};
