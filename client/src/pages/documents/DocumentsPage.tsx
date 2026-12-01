import { useRef } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  countLabel,
  documentsHeadline,
  followUpDetail,
  formatDate,
  formatDuration,
  relativeTime,
  relativeTimeShort,
  type DocumentsResponse,
  type DocumentSummary,
  type NotOpenedLinks,
} from '@tracked-links/shared';
import { Button, ButtonLink, UploadIcon } from '../../components/Button';
import { CopyButton } from '../../components/CopyButton';
import { DataTable, type Column } from '../../components/DataTable';
import { DemoSignUpLink, useIsDemo } from '../../components/Demo';
import { OwnerShell } from '../../components/OwnerShell';
import { PageThumb } from '../../components/PageThumb';
import { ReachMeter } from '../../components/ReachMeter';
import { ErrorState, LoadingState } from '../../components/States';
import { UploadDropzone, type UploadDropzoneHandle } from '../../components/UploadDropzone';
import { api, errorMessage } from '../../lib/api';
import { shareUrl } from '../../lib/config';
import { cx } from '../../lib/cx';
import { useDocumentUpload } from '../../lib/upload';
import { usePageTitle } from '../../lib/usePageTitle';
import styles from './DocumentsPage.module.css';
import { UploadFeedback } from './UploadFeedback';

/** "6 Nov", with the year only when it isn't this year. */
function shortDate(value: string): string {
  return formatDate(value, { withYear: new Date(value).getFullYear() !== new Date().getFullYear() });
}

/** "2 pages · 4 links", plus "· uploaded 6 Nov" (or "replaced") on wide screens. */
function docMeta(doc: DocumentSummary, { withDate }: { withDate: boolean }): string {
  const parts = [countLabel(doc.pageCount, 'page'), countLabel(doc.linkCount, 'link')];
  if (withDate) parts.push(doc.replacedAt ? `replaced ${shortDate(doc.replacedAt)}` : `uploaded ${shortDate(doc.createdAt)}`);
  return parts.join(' · ');
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function DocThumb({ doc, size }: { doc: DocumentSummary; size: 'md' | 'sm' }) {
  return (
    <span className={cx(styles.thumb, size === 'sm' && styles.thumbSmall)}>
      <PageThumb image={doc.thumbnailUrl} className={styles.thumbPage} />
    </span>
  );
}

const columns: Column<DocumentSummary>[] = [
  {
    id: 'document',
    header: 'Document',
    isRowLink: true,
    cell: (doc) => (
      <span className={styles.docCell}>
        <DocThumb doc={doc} size="md" />
        <span className={styles.docName}>
          <span className={styles.docTitle}>{doc.title}</span>
          <span className={styles.docMeta}>{docMeta(doc, { withDate: true })}</span>
        </span>
      </span>
    ),
  },
  {
    id: 'views',
    header: 'Views',
    align: 'right',
    width: '96px',
    cell: (doc) => <span className={styles.views}>{doc.views}</span>,
  },
  {
    id: 'average',
    header: 'Avg read',
    align: 'right',
    width: '112px',
    cell: (doc) => <span className={styles.nowrap}>{formatDuration(doc.avgReadMs)}</span>,
  },
  {
    id: 'reach',
    header: 'Reached the end',
    width: '200px',
    cell: (doc) =>
      doc.reachedLastPage === null ? (
        <span className={styles.muted}>No views yet</span>
      ) : (
        <ReachMeter value={doc.reachedLastPage} />
      ),
  },
  {
    id: 'last',
    header: 'Last viewed',
    align: 'right',
    width: '140px',
    cell: (doc) => (
      <span className={cx(styles.muted, styles.nowrap)}>{doc.lastViewedAt ? relativeTime(doc.lastViewedAt) : 'Not yet'}</span>
    ),
  },
  {
    id: 'open',
    header: 'Open',
    hideHeader: true,
    width: '44px',
    cell: () => <ChevronIcon className={styles.chevron} />,
  },
];

/** Phones: each document as a card with its numbers in a row underneath. The title link covers the card. */
function DocumentCards({ documents }: { documents: DocumentSummary[] }) {
  return (
    <ul className={styles.cards} aria-label="Your documents">
      {documents.map((doc) => (
        <li key={doc.id} className={styles.card}>
          <div className={styles.cardHead}>
            <DocThumb doc={doc} size="sm" />
            <span className={styles.docName}>
              <Link to={`/documents/${doc.id}`} className={styles.cardLink}>
                {doc.title}
              </Link>
              <span className={styles.docMeta}>{docMeta(doc, { withDate: false })}</span>
            </span>
            <ChevronIcon className={styles.chevron} />
          </div>
          <dl className={styles.cardStats}>
            <div>
              <dt>Views</dt>
              <dd className={styles.cardNumber}>{doc.views}</dd>
            </div>
            <div>
              <dt>Avg read</dt>
              <dd className={styles.cardNumber}>{formatDuration(doc.avgReadMs)}</dd>
            </div>
            <div>
              <dt>Last viewed</dt>
              <dd className={styles.cardWhen}>{doc.lastViewedAt ? relativeTimeShort(doc.lastViewedAt) : 'Not yet'}</dd>
            </div>
          </dl>
          {doc.reachedLastPage === null ? (
            <p className={styles.cardNoViews}>No views yet</p>
          ) : (
            <ReachMeter value={doc.reachedLastPage} suffix="reached the end" size="sm" />
          )}
        </li>
      ))}
    </ul>
  );
}

/** The link sent longest ago that nobody has opened, with a way to copy it again or open it. */
function FollowUp({ notOpened }: { notOpened: NotOpenedLinks }) {
  const { count, oldest } = notOpened;
  const more = count - 1;
  return (
    <section className={styles.followUp} aria-labelledby="follow-up-title">
      <span className={styles.followUpIcon}>
        <ClockIcon />
      </span>
      <div className={styles.followUpText}>
        <h2 id="follow-up-title" className={styles.followUpTitle}>
          {oldest.label}{' '}
          {more > 0 ? (
            <>
              <Link to={`/documents/${oldest.documentId}`} className={styles.followUpMore}>
                and {more} more
              </Link>{' '}
              haven’t been opened
            </>
          ) : (
            'hasn’t been opened'
          )}
        </h2>
        <p className={cx(styles.followUpDetail, styles.wideOnly)}>{followUpDetail(oldest)}</p>
        <p className={cx(styles.followUpDetail, styles.narrowOnly)}>{followUpDetail(oldest, { withDocument: false })}</p>
      </div>
      <div className={styles.followUpActions}>
        <CopyButton
          text={shareUrl(oldest.slug)}
          icon
          label={
            <span>
              Copy link<span className={styles.narrowOnly}> to resend</span>
            </span>
          }
          ariaLabel={`Copy link for ${oldest.label}`}
          className={styles.followUpButton}
        />
        <ButtonLink to={`/links/${oldest.linkId}`} variant="dark" className={styles.followUpButton}>
          Open link
        </ButtonLink>
      </div>
    </section>
  );
}

const STEPS = [
  { title: 'Upload a PDF', hint: 'Start here. Your resume is a good first document.' },
  { title: 'Make one link per place', hint: 'Label each one, such as “TCS application” or “LinkedIn bio”.' },
  { title: 'See who read what', hint: 'Opens, devices and reading time per page appear here.' },
];

export default function DocumentsPage() {
  usePageTitle('Documents');
  const dropzone = useRef<UploadDropzoneHandle>(null);
  const upload = useDocumentUpload();
  const isDemo = useIsDemo();
  const query = useQuery({
    queryKey: ['documents'],
    queryFn: ({ signal }) => api<DocumentsResponse>('/documents', { signal }),
  });

  const hasDocuments = (query.data?.documents.length ?? 0) > 0;

  let content;
  if (query.isPending) {
    content = <LoadingState label="Loading your documents…" />;
  } else if (query.isError) {
    content = (
      <ErrorState
        title="Your documents didn’t load"
        message={errorMessage(query.error)}
        onRetry={() => void query.refetch()}
      />
    );
  } else if (!hasDocuments) {
    content = (
      <>
        <div className={styles.headline}>
          <h1 className={styles.title}>No documents yet.</h1>
          <p className={styles.subtitle}>Upload your first PDF and you can share a tracked link in under a minute.</p>
        </div>
        <div className={styles.hero}>
          <UploadDropzone
            ref={dropzone}
            variant="hero"
            onFile={upload.start}
            busy={upload.busy}
            feedback={<UploadFeedback state={upload.state} />}
          />
        </div>
        <ol className={styles.steps} aria-label="How it works">
          {STEPS.map((step, index) => (
            <li key={step.title} className={`${styles.step} ${index === 0 ? styles.stepCurrent : ''}`}>
              <span className={styles.stepNumber} aria-hidden="true">
                {index + 1}
              </span>
              <span className={styles.stepText}>
                <span className={styles.stepTitle}>{step.title}</span>
                <span className={styles.stepHint}>{step.hint}</span>
              </span>
            </li>
          ))}
        </ol>
      </>
    );
  } else {
    const { totals, documents, notOpened } = query.data;
    const { title, subtitle, latestLead } = documentsHeadline(totals);
    content = (
      <>
        <div className={styles.header}>
          <div className={styles.headline}>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.subtitle}>
              {latestLead && totals.latestView ? (
                <>
                  {latestLead} <Link to={`/documents/${totals.latestView.documentId}`}>{totals.latestView.documentTitle}</Link>.
                </>
              ) : (
                subtitle
              )}
            </p>
          </div>
          {/* On phones the upload area (or, in the demo, the note at the bottom) takes this button's place. */}
          <div className={styles.headerAction}>
            {isDemo ? (
              <>
                <Button aria-disabled="true" aria-describedby="demo-upload-note">
                  <UploadIcon />
                  Upload PDF
                </Button>
                <span id="demo-upload-note" className={styles.headerNote}>
                  Off in the demo · <DemoSignUpLink>create an account</DemoSignUpLink> to upload
                </span>
              </>
            ) : (
              <Button onClick={() => dropzone.current?.open()} disabled={upload.busy}>
                <UploadIcon />
                Upload PDF
              </Button>
            )}
          </div>
        </div>
        {notOpened && <FollowUp notOpened={notOpened} />}
        {!isDemo && (
          <UploadDropzone
            ref={dropzone}
            onFile={upload.start}
            busy={upload.busy}
            feedback={<UploadFeedback state={upload.state} />}
          />
        )}
        <div className={styles.wideOnly}>
          <DataTable
            caption="Your documents"
            columns={columns}
            rows={documents}
            rowKey={(doc) => doc.id}
            rowHref={(doc) => `/documents/${doc.id}`}
            minWidth={760}
            density="compact"
          />
        </div>
        <div className={styles.narrowOnly}>
          <DocumentCards documents={documents} />
        </div>
        <p className={cx(styles.footnote, isDemo && styles.wideOnly)}>
          Open a document for page-by-page reading analytics.{isDemo && ' Sample data from the demo account.'}
        </p>
        {isDemo && (
          <p className={cx(styles.footnote, styles.narrowOnly)}>
            Uploading is off in the demo. <DemoSignUpLink>Create an account</DemoSignUpLink> to track your own PDFs.
          </p>
        )}
      </>
    );
  }

  return <OwnerShell>{content}</OwnerShell>;
}
