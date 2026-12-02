import { useId, useState, type FormEvent, type ReactNode } from 'react';
import {
  MAX_LINK_LABEL_LENGTH,
  MIN_LINK_PASSWORD_LENGTH,
  countLabel,
  endOfDayIso,
  formatDate,
  toDateInputValue,
  type LinkInput,
  type LinkSummary,
} from '@tracked-links/shared';
import { Button, ButtonLink } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { DateField } from '../../components/DateField';
import { SegmentedControl } from '../../components/SegmentedControl';
import { FormAlert } from '../../components/States';
import { TextField } from '../../components/TextField';
import { ApiError, errorMessage } from '../../lib/api';
import styles from './LinkPages.module.css';

type ExpiryMode = 'never' | '7d' | '30d' | 'date';

interface Values {
  label: string;
  requireEmail: boolean;
  usePassword: boolean;
  password: string;
  allowDownload: boolean;
  expiryMode: ExpiryMode;
  /** "YYYY-MM-DD": the last day the link works. Empty with no expiry. */
  expiry: string;
}

/** Fields that can show an error, in the order they appear. */
const FIELDS = ['label', 'password', 'expiresAt'] as const;
type Errors = Partial<Record<(typeof FIELDS)[number], string>>;

const QUICK_PICKS = ['LinkedIn profile', 'Email to recruiter', 'Referral', 'Job portal'];

const EXPIRY_OPTIONS: Array<{ value: ExpiryMode; label: string }> = [
  { value: 'never', label: 'Never' },
  { value: '7d', label: 'In 7 days' },
  { value: '30d', label: 'In 30 days' },
  { value: 'date', label: 'Pick a date' },
];

/** "YYYY-MM-DD" for the day `days` from today, in local time. */
function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

/** "Stops working at the end of 8 Dec." for a "YYYY-MM-DD" day. */
function stopsWorking(day: string): string {
  const iso = endOfDayIso(day);
  if (!iso) return '';
  const date = new Date(iso);
  const past = date.getTime() < Date.now();
  const when = formatDate(date, { withYear: date.getFullYear() !== new Date().getFullYear() });
  return past ? `Stopped working at the end of ${when}.` : `Stops working at the end of ${when}.`;
}

function initialValues(link?: LinkSummary): Values {
  return {
    label: link?.label ?? '',
    requireEmail: link?.requireEmail ?? false,
    usePassword: link?.hasPassword ?? false,
    password: '',
    allowDownload: link?.allowDownload ?? false,
    expiryMode: link?.expiresAt ? 'date' : 'never',
    expiry: link?.expiresAt ? toDateInputValue(link.expiresAt) : '',
  };
}

/**
 * The settings sent to the API. When editing a link that already has a password,
 * an empty password field keeps it (the field is left out of the request).
 */
function toInput(values: Values, hadPassword: boolean): LinkInput {
  const input: LinkInput = {
    label: values.label.trim(),
    requireEmail: values.requireEmail,
    allowDownload: values.allowDownload,
    expiresAt: values.expiryMode !== 'never' && values.expiry ? endOfDayIso(values.expiry) : null,
  };
  if (!values.usePassword) input.password = null;
  else if (values.password || !hadPassword) input.password = values.password;
  return input;
}

function validate(values: Values, hadPassword: boolean, initialExpiry: string): Errors {
  const errors: Errors = {};
  const label = values.label.trim();
  if (!label) errors.label = 'Enter a label, such as “TCS application”, so you can tell your links apart.';
  else if (label.length > MAX_LINK_LABEL_LENGTH) errors.label = `Use a label of ${MAX_LINK_LABEL_LENGTH} characters or fewer.`;

  const needsPassword = values.usePassword && (!hadPassword || values.password !== '');
  if (needsPassword && values.password.length < MIN_LINK_PASSWORD_LENGTH) {
    errors.password = values.password
      ? `Use at least ${MIN_LINK_PASSWORD_LENGTH} characters for the link password.`
      : 'Enter a password, or untick “Protect with a password”.';
  }

  if (values.expiryMode === 'date') {
    if (!values.expiry) errors.expiresAt = 'Choose the last day the link works, or pick Never.';
    // An unchanged date may be in the past (an expired link being renamed); a new one may not.
    else if (values.expiry !== initialExpiry && values.expiry < toDateInputValue(new Date())) {
      errors.expiresAt = 'Choose a date from today onwards, or pick Never to keep the link open.';
    }
  }
  return errors;
}

/** What the gate preview needs to look like the real one. */
export interface GatePreviewInfo {
  ownerName: string;
  documentTitle: string;
  pageCount: number;
}

/** The viewer gate as a recruiter will see it, following the form as it changes. Not interactive. */
function GatePreview({ info, values, footer }: { info: GatePreviewInfo; values: Values; footer?: ReactNode }) {
  const opensStraightAway = !values.requireEmail && !values.usePassword;
  const note = [
    opensStraightAway && 'Opens straight away, with no form.',
    values.allowDownload ? 'Download button shown.' : 'No download button.',
    'Views and reading time are recorded.',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside className={styles.previewAside} aria-label="Preview of what the viewer sees">
      <p className={styles.previewLabel}>What the recruiter will see</p>
      <div className={styles.previewBackdrop}>
        <div className={styles.previewCard}>
          <div>
            <p className={styles.previewMuted}>{info.ownerName} shared a document with you</p>
            <p className={styles.previewTitle}>{info.documentTitle}</p>
            <p className={styles.previewMuted}>{countLabel(info.pageCount, 'page')}</p>
          </div>
          {values.requireEmail && (
            <div className={styles.previewField}>
              <span className={styles.previewFieldLabel}>Your email</span>
              <span className={styles.previewInput}>name@company.com</span>
            </div>
          )}
          {values.usePassword && (
            <div className={styles.previewField}>
              <span className={styles.previewFieldLabel}>Password</span>
              <span className={styles.previewInput}>
                <span aria-hidden="true">••••••</span>
                <span className="visually-hidden">Sent to you with the link</span>
              </span>
            </div>
          )}
          <span className={styles.previewButton}>View document</span>
          <p className={styles.previewNote}>{note}</p>
        </div>
      </div>
      {footer}
    </aside>
  );
}

interface LinkFormProps {
  /** The link being edited; leave out to create one. */
  link?: LinkSummary;
  title: string;
  intro: ReactNode;
  submitLabel: string;
  cancelTo: string;
  onSubmit: (input: LinkInput) => Promise<unknown>;
  /** The owner, document and page count shown in the gate preview beside the form. */
  preview: GatePreviewInfo;
  /** Under the preview, such as a note or the link's address. */
  asideFooter?: ReactNode;
}

/** The New link and Link settings form: label, access options and expiry, with a live gate preview. */
export function LinkForm({ link, title, intro, submitLabel, cancelTo, onSubmit, preview, asideFooter }: LinkFormProps) {
  const hadPassword = Boolean(link?.hasPassword);
  const [initial] = useState(() => initialValues(link));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const headingId = useId();
  const picksId = useId();
  const expiryId = useId();
  const expiryHintId = useId();

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((old) => ({ ...old, [key]: value }));

  const chooseExpiry = (mode: ExpiryMode) =>
    setValues((old) => {
      if (mode === 'never') return { ...old, expiryMode: mode, expiry: '' };
      if (mode === '7d') return { ...old, expiryMode: mode, expiry: daysFromToday(7) };
      if (mode === '30d') return { ...old, expiryMode: mode, expiry: daysFromToday(30) };
      // Pick a date: start from the date a preset chose, if any.
      return { ...old, expiryMode: mode };
    });

  let expiryHint = 'The link stays open until you switch it off.';
  if (values.expiryMode !== 'never') {
    expiryHint = values.expiry ? stopsWorking(values.expiry) : 'Choose the last day the link works.';
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(values, hadPassword, initial.expiry);
    setErrors(found);
    setFormError(null);
    const firstInvalid = FIELDS.find((key) => found[key]);
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(toInput(values, hadPassword));
    } catch (error) {
      const fieldErrors: Errors = {};
      if (error instanceof ApiError) {
        for (const key of FIELDS) if (error.fields[key]) fieldErrors[key] = error.fields[key];
      }
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setFormError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <form className={styles.card} onSubmit={(event) => void submit(event)} noValidate aria-labelledby={headingId}>
        <div className={styles.cardHead}>
          <h1 id={headingId} className={styles.title}>
            {title}
          </h1>
          <p className={styles.muted}>{intro}</p>
        </div>

        {formError && <FormAlert>{formError}</FormAlert>}

        <div className={styles.labelGroup}>
          <TextField
            label="Label"
            large
            data-field="label"
            value={values.label}
            onChange={(event) => set('label', event.target.value)}
            maxLength={MAX_LINK_LABEL_LENGTH + 20}
            autoComplete="off"
            placeholder="e.g. Brightline Labs application…"
            hint="Only you see this. Name it after where you’ll share it."
            error={errors.label}
          />
          <div className={styles.picks} role="group" aria-labelledby={picksId}>
            <span id={picksId} className={styles.picksLabel}>
              Quick picks:
            </span>
            {QUICK_PICKS.map((pick) => (
              <button
                key={pick}
                type="button"
                className={styles.pick}
                onClick={() => {
                  set('label', pick);
                  setErrors((old) => ({ ...old, label: undefined }));
                }}
              >
                {pick}
              </button>
            ))}
          </div>
        </div>

        <fieldset className={styles.options}>
          <legend className={styles.legend}>Access</legend>
          <div className={styles.option}>
            <Checkbox
              label="Ask for an email before viewing"
              hint="You’ll see who opened the link, not only that it was opened."
              checked={values.requireEmail}
              onChange={(event) => set('requireEmail', event.target.checked)}
            />
          </div>
          <div className={styles.option}>
            <Checkbox
              label="Protect with a password"
              hint="Viewers must enter it to open the document."
              checked={values.usePassword}
              onChange={(event) => set('usePassword', event.target.checked)}
            />
            {values.usePassword && (
              <TextField
                className={styles.nested}
                label={hadPassword ? 'New password' : 'Link password'}
                type="text"
                data-field="password"
                value={values.password}
                onChange={(event) => set('password', event.target.value)}
                autoComplete="off"
                spellCheck={false}
                hint={
                  hadPassword
                    ? 'Leave empty to keep the current password.'
                    : `At least ${MIN_LINK_PASSWORD_LENGTH} characters. Send it separately from the link.`
                }
                error={errors.password}
              />
            )}
          </div>
          <div className={styles.option}>
            <Checkbox
              label="Allow download"
              hint="Turning this off hides the button. It can’t stop screenshots."
              checked={values.allowDownload}
              onChange={(event) => set('allowDownload', event.target.checked)}
            />
          </div>
        </fieldset>

        <div className={styles.expiry}>
          <span id={expiryId} className={styles.expiryLabel}>
            Expires
          </span>
          <SegmentedControl
            variant="outline"
            labelledBy={expiryId}
            options={EXPIRY_OPTIONS}
            value={values.expiryMode}
            onChange={chooseExpiry}
          />
          {values.expiryMode === 'date' && (
            <DateField
              label="Last day the link works"
              data-field="expiresAt"
              value={values.expiry}
              min={values.expiry && values.expiry === initial.expiry ? undefined : toDateInputValue(new Date())}
              onChange={(event) => {
                set('expiry', event.target.value);
                setErrors((old) => ({ ...old, expiresAt: undefined }));
              }}
              aria-describedby={expiryHintId}
              error={errors.expiresAt}
              className={styles.expiryDate}
            />
          )}
          {/* While the date has an error, the error says it; the hint would only repeat it. */}
          <span id={expiryHintId} className={styles.expiryHint} aria-live="polite">
            {values.expiryMode === 'date' && errors.expiresAt ? '' : expiryHint}
          </span>
          {values.expiryMode !== 'date' && errors.expiresAt && (
            <span className={styles.expiryError} role="alert">
              {errors.expiresAt}
            </span>
          )}
        </div>

        <div className={styles.actions}>
          <ButtonLink to={cancelTo} variant="secondary">
            Cancel
          </ButtonLink>
          <Button type="submit" loading={submitting}>
            {submitLabel}
          </Button>
        </div>
      </form>
      <GatePreview info={preview} values={values} footer={asideFooter} />
    </>
  );
}
