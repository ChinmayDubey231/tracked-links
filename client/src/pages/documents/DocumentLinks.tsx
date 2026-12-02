import { formatDuration, relativeTime, relativeTimeInSentence, type LinkSummary } from '@tracked-links/shared';
import { ButtonLink } from '../../components/Button';
import { CopyButton } from '../../components/CopyButton';
import { DataTable, type Column } from '../../components/DataTable';
import { ReadingChip, StatusChip } from '../../components/StatusChip';
import { shareUrl } from '../../lib/config';
import styles from './DocumentLinks.module.css';

/** Expired or Off says more than how it was read, so it takes the reading chip's place. */
function LinkChip({ link }: { link: LinkSummary }) {
  if (link.status !== 'active') return <StatusChip status={link.status} />;
  const detail = link.reading.state === 'unopened' ? `sent ${relativeTimeInSentence(link.createdAt)}` : undefined;
  return <ReadingChip reading={link.reading} detail={detail} />;
}

const columns: Column<LinkSummary>[] = [
  {
    id: 'link',
    header: 'Link',
    isRowLink: true,
    cell: (link) => (
      <span className={styles.linkCell}>
        <span className={styles.label}>{link.label}</span>
        <span className={styles.slug}>/v/{link.slug}</span>
      </span>
    ),
  },
  { id: 'status', header: 'Status', cell: (link) => <LinkChip link={link} /> },
  {
    id: 'views',
    header: 'Views',
    align: 'right',
    width: '88px',
    cell: (link) => <span className={styles.views}>{link.views}</span>,
  },
  {
    id: 'average',
    header: 'Avg read',
    align: 'right',
    width: '104px',
    cell: (link) => <span className={styles.nowrap}>{formatDuration(link.avgReadMs)}</span>,
  },
  {
    id: 'last',
    header: 'Last opened',
    align: 'right',
    width: '136px',
    cell: (link) => <span className={styles.muted}>{link.lastViewedAt ? relativeTime(link.lastViewedAt) : '—'}</span>,
  },
  {
    id: 'share',
    header: 'Share',
    align: 'right',
    width: '120px',
    // Above the row's link, so the button gets the click.
    cell: (link) => (
      <span className={styles.raised}>
        <CopyButton text={shareUrl(link.slug)} icon label="Copy" ariaLabel={`Copy link for ${link.label}`} />
      </span>
    ),
  },
];

/** The Links table on Document analytics: each link with its status and numbers, opening its Link page. */
export function DocumentLinks({ documentId, links }: { documentId: string; links: LinkSummary[] }) {
  if (links.length === 0) {
    return (
      <section className={styles.empty} aria-labelledby="links-heading">
        <h2 id="links-heading" className={styles.heading}>
          Links
        </h2>
        <p className={styles.muted}>
          No links yet. Make one for each place you send this document, such as “TCS application” or “LinkedIn bio”.
        </p>
        <ButtonLink to={`/documents/${documentId}/links/new`}>Create a share link</ButtonLink>
      </section>
    );
  }

  return (
    <DataTable
      heading={
        <>
          Links <span className={styles.count}>· {links.length}</span>
        </>
      }
      caption="Links to this document"
      columns={columns}
      rows={links}
      rowKey={(link) => link.id}
      rowHref={(link) => `/links/${link.id}`}
      minWidth={820}
      density="compact"
    />
  );
}
