import { useEffect, useId, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { linkSettingChips, type LinkSummary } from '@tracked-links/shared';
import { Button, ButtonLink } from '../../components/Button';
import { CopyButton } from '../../components/CopyButton';
import { useIsDemo } from '../../components/Demo';
import { OwnerLoadError } from '../../components/OwnerLoadError';
import { OwnerShell } from '../../components/OwnerShell';
import { LoadingState } from '../../components/States';
import { SubHeader } from '../../components/SubHeader';
import { useAuth } from '../../lib/auth';
import { copyToClipboard } from '../../lib/clipboard';
import { shareUrl } from '../../lib/config';
import { cx } from '../../lib/cx';
import { useCreateLink } from '../../lib/links';
import { usePageTitle } from '../../lib/usePageTitle';
import { useDocument } from '../documents/DocumentPage';
import { LinkForm } from './LinkForm';
import styles from './LinkPages.module.css';

interface Created {
  link: LinkSummary;
  /** Whether copying it to the clipboard straight after creating it worked. */
  copied: boolean;
}

/** /documents/:id/links/new: create a link, copy it, then show it ready to paste. */
export default function NewLinkPage() {
  const { id } = useParams();
  const doc = useDocument(id);
  const create = useCreateLink(id);
  const isDemo = useIsDemo();
  const { user } = useAuth();
  const [created, setCreated] = useState<Created | null>(null);
  // Remounts the form for "Create another link", so it starts empty.
  const [formKey, setFormKey] = useState(0);
  usePageTitle(created ? 'Link ready' : 'New link');

  const subHeader = (
    <SubHeader
      crumbs={[
        { label: 'Documents', to: '/documents' },
        { label: doc.data?.title ?? 'Document', to: `/documents/${id}`, icon: 'document' },
        { label: 'New link' },
      ]}
    />
  );

  if (doc.isPending) {
    return (
      <OwnerShell subHeader={subHeader}>
        <LoadingState label="Loading the document…" />
      </OwnerShell>
    );
  }
  if (doc.isError) {
    return (
      <OwnerShell subHeader={subHeader}>
        <OwnerLoadError kind="document" title="This document didn’t load" error={doc.error} onRetry={() => void doc.refetch()} />
      </OwnerShell>
    );
  }

  return (
    <OwnerShell subHeader={subHeader}>
      <div className={styles.layout}>
        {created ? (
          <>
            <ReadyCard
              created={created}
              documentId={doc.data.id}
              onAnother={() => {
                setCreated(null);
                setFormKey((key) => key + 1);
              }}
            />
            <aside className={styles.aside} aria-label="Share link">
              <span className={styles.asideLabel}>
                {created.copied ? 'Copied to your clipboard' : 'Your link is ready to copy'}
              </span>
              <span className={styles.url}>{shareUrl(created.link.slug)}</span>
              <div className={styles.asideActions}>
                <CopyButton text={shareUrl(created.link.slug)} label={created.copied ? 'Copy again' : 'Copy'} />
                <ButtonLink to={`/links/${created.link.id}`} variant="secondary">
                  Open link page
                </ButtonLink>
              </div>
              <span className={styles.caption}>Until someone opens it, the link shows as “Not opened” on your dashboard.</span>
              {isDemo && (
                <span className={styles.caption}>
                  Try it: open the link in a private window and read a page or two, then come back to this document to see
                  your visit.
                </span>
              )}
            </aside>
          </>
        ) : (
          <LinkForm
            key={formKey}
            title="A new link"
            intro="One link per place you share the document, so you can tell the readers apart."
            submitLabel="Create link"
            cancelTo={`/documents/${doc.data.id}`}
            preview={{ ownerName: user?.name ?? 'You', documentTitle: doc.data.title, pageCount: doc.data.pageCount }}
            asideFooter={<p className={styles.caption}>After you create it, the link is copied and ready to paste.</p>}
            onSubmit={async (input) => {
              const link = await create.mutateAsync(input);
              setCreated({ link, copied: await copyToClipboard(shareUrl(link.slug)) });
            }}
          />
        )}
      </div>
    </OwnerShell>
  );
}

function ReadyCard({ created, documentId, onAnother }: { created: Created; documentId: string; onAnother: () => void }) {
  const { link, copied } = created;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const detailId = useId();
  // Move focus to the confirmation so screen readers announce it (with whether it was copied)
  // and keyboard users start from it.
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <section className={styles.card} aria-labelledby="link-ready-title">
      <div className={styles.cardHead}>
        <h1 id="link-ready-title" ref={headingRef} tabIndex={-1} className={styles.title} aria-describedby={detailId}>
          “{link.label}” is ready.
        </h1>
        <p id={detailId} className={styles.muted}>
          {copied
            ? 'It’s copied to your clipboard: paste it into your message and send it. Views show up on the document as soon as someone opens it.'
            : 'Copy the link and send it. Views show up on the document as soon as someone opens it.'}
        </p>
      </div>
      <ul className={styles.settingChips} aria-label="Link settings">
        {linkSettingChips(link).map((chip) => (
          <li key={chip.text} className={cx(styles.settingChip, chip.on && styles.settingOn)}>
            {chip.text}
          </li>
        ))}
      </ul>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={onAnother}>
          Create another link
        </Button>
        <ButtonLink to={`/documents/${documentId}`}>Done</ButtonLink>
      </div>
    </section>
  );
}
