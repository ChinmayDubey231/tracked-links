import { useId } from 'react';
import { useParams } from 'react-router';
import {
  capitalize,
  countLabel,
  countPhrase,
  deviceLabel,
  formatDuration,
  latestViewSentence,
  linkSettingChips,
  notOpenedDetail,
  openedAt,
  relativeTime,
  relativeTimeInSentence,
  VIEWS_PAGE_SIZE,
  type LinkDetailResponse,
  type LinkSummary,
  type ViewRow,
} from '@tracked-links/shared';
import { Button, ButtonLink } from '../../components/Button';
import { CopyButton } from '../../components/CopyButton';
import { DataTable, type Column } from '../../components/DataTable';
import { OwnerLoadError } from '../../components/OwnerLoadError';
import { OwnerShell } from '../../components/OwnerShell';
import { PagesReachedMeter } from '../../components/PagesReachedMeter';
import { StatTile } from '../../components/StatTile';
import { ErrorState, FormAlert, LoadingState } from '../../components/States';
import { ReadingChip } from '../../components/StatusChip';
import { SubHeader } from '../../components/SubHeader';
import { Switch } from '../../components/Switch';
import { useLinkViews } from '../../lib/analytics';
import { errorMessage } from '../../lib/api';
import { shareUrl } from '../../lib/config';
import { cx } from '../../lib/cx';
import { useLink, useUpdateLink } from '../../lib/links';
import { usePageTitle } from '../../lib/usePageTitle';
import docStyles from '../documents/DocumentsPage.module.css';
import styles from './LinkPages.module.css';

/** "Nine views from six people." */
export function linkViewsHeadline(views: number, uniqueViewers: number): string {
  if (views === 0) return 'Not opened yet.';
  return `${capitalize(countPhrase(views, 'view'))} from ${countPhrase(uniqueViewers, 'person', 'people')}.`;
}

/** The PagesReachedMeter draws blocks up to 8 pages, a bar above that. */
const MAX_BLOCK_PAGES = 8;

/** "Link is on": switches the link off and on, showing the new state straight away. */
function ActiveSwitch({ data }: { data: LinkDetailResponse }) {
  const update = useUpdateLink(data.link.id);
  const checked = update.isPending ? Boolean(update.variables?.isActive) : data.link.isActive;

  return (
    <div className={styles.switchWrap}>
      <Switch checked={checked} busy={update.isPending} onChange={(isActive) => update.mutate({ isActive })}>
        {checked ? 'Link is on' : 'Link is off'}
      </Switch>
      {update.isError && <FormAlert>{errorMessage(update.error)}</FormAlert>}
    </div>
  );
}

/** Under the headline: the reading chip, then who read what most recently (or a follow-up prompt). */
function StatusLine({ data }: { data: LinkDetailResponse }) {
  const { link, latestView } = data;
  let text: string;
  // The latest reader may have read an earlier, since-replaced version with a different page count.
  if (latestView) text = latestViewSentence(latestView, latestView.pageCount);
  else if (link.status === 'active') text = notOpenedDetail(link.createdAt);
  else text = `Sent ${relativeTimeInSentence(link.createdAt)}. No one opened it.`;

  return (
    <p className={styles.statusRow}>
      <ReadingChip reading={link.reading} />
      <span className={styles.statusText}>{text}</span>
    </p>
  );
}

/** The share URL to copy, with the link's settings as chips underneath. */
function ShareCard({ link }: { link: LinkSummary }) {
  const inputId = useId();
  const url = shareUrl(link.slug);
  return (
    <section className={styles.share} aria-label="Share">
      <label htmlFor={inputId} className={styles.shareLabel}>
        Share link
      </label>
      <div className={styles.shareRow}>
        <input
          id={inputId}
          className={styles.shareInput}
          type="text"
          readOnly
          value={url}
          spellCheck={false}
          onFocus={(event) => event.currentTarget.select()}
        />
        <CopyButton text={url} variant="primary" size="lg" icon label="Copy link" className={styles.shareCopy} />
      </div>
      <ul className={styles.settingChips} aria-label="Link settings">
        {linkSettingChips(link).map((chip) => (
          <li key={chip.text} className={cx(styles.settingChip, chip.on && styles.settingOn)}>
            {chip.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

const DEVICE_NAMES: Record<string, string> = { Desktop: 'Desktop', Mobile: 'Phone', Tablet: 'Tablet' };

/** A monitor, phone or tablet outline for the device column. */
function DeviceIcon({ device }: { device: string | null }) {
  if (!device || !DEVICE_NAMES[device]) return null;
  return (
    <svg className={styles.deviceIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {device === 'Desktop' ? (
        <>
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </>
      ) : device === 'Tablet' ? (
        <>
          <rect x="5" y="2" width="14" height="20" rx="2" />
          <path d="M11 18h2" />
        </>
      ) : (
        <>
          <rect x="7" y="2" width="10" height="20" rx="2" />
          <path d="M11 18h2" />
        </>
      )}
    </svg>
  );
}

/** Each view's page meter counts the pages of the version it read. */
const VIEW_COLUMNS: Column<ViewRow>[] = [
  {
    id: 'viewer',
    header: 'Viewer',
    cell: (view) =>
      view.viewerEmail ? (
        <span className={styles.viewer}>{view.viewerEmail}</span>
      ) : (
        <span className={styles.noEmail}>No email given</span>
      ),
  },
  {
    id: 'opened',
    header: 'Opened',
    width: '17%',
    cell: (view) => <span className={styles.opened}>{openedAt(view.startedAt)}</span>,
  },
  {
    id: 'pages',
    header: 'Pages reached',
    width: '17%',
    cell: (view) => <PagesReachedMeter reached={view.maxPageReached} total={view.pageCount} />,
  },
  {
    id: 'duration',
    header: 'Duration',
    align: 'right',
    width: '12%',
    cell: (view) => <span className={styles.duration}>{formatDuration(view.totalDurationMs)}</span>,
  },
  {
    id: 'device',
    header: 'Device',
    width: '22%',
    cell: (view) => (
      <span className={styles.device}>
        <DeviceIcon device={view.device} />
        {view.device && DEVICE_NAMES[view.device] && (
          <span className="visually-hidden">{DEVICE_NAMES[view.device]}, </span>
        )}
        {deviceLabel(view)}
      </span>
    ),
  },
];

/** The link's views, newest first, a page at a time. */
function ViewsTable({ linkId, total, pageCount }: { linkId: string; total: number; pageCount: number }) {
  const query = useLinkViews(linkId, total > 0);

  if (total === 0) {
    return (
      <p className={styles.notice}>
        No views yet. Each time someone opens the link, the visit shows up here with the pages they reached, how long
        they read and their device.
      </p>
    );
  }
  if (query.isPending) return <LoadingState label="Loading the views…" />;
  // A failed "Show all" keeps the rows already loaded, so only a failed first page replaces the table.
  if (!query.data) {
    return <ErrorState title="The views didn’t load" message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;
  }

  const rows = query.data.pages.flatMap((page) => page.views);
  const shownOf = query.data.pages[0]?.total ?? total;
  const remaining = shownOf - rows.length;
  const hint =
    pageCount <= MAX_BLOCK_PAGES
      ? 'Each small page is one page of the document; filled means it was reached.'
      : 'Each bar shows how far into the document the view got.';

  return (
    <>
      <DataTable
        heading={
          <>
            Views <span className={styles.count}>· {shownOf}</span>
          </>
        }
        caption="Views of this link, newest first"
        columns={VIEW_COLUMNS}
        rows={rows}
        rowKey={(view) => view.id}
        minWidth={780}
        density="compact"
      />
      <div className={styles.tableFooter}>
        <span className={styles.tableHint}>
          Showing {rows.length} of {countLabel(shownOf, 'view')}. {hint}
        </span>
        {query.hasNextPage && (
          <Button variant="secondary" onClick={() => void query.fetchNextPage()} loading={query.isFetchingNextPage}>
            {remaining <= VIEWS_PAGE_SIZE ? 'Show all' : `Show ${VIEWS_PAGE_SIZE} more`}
          </Button>
        )}
      </div>
      {query.isFetchNextPageError && <FormAlert>{errorMessage(query.error)}</FormAlert>}
    </>
  );
}

/**
 * /links/:id, the Link page (2026-12 redesign): the headline and reading status, the share URL
 * with the link's settings, summary numbers and every view.
 */
export default function LinkPage() {
  const { id } = useParams();
  const query = useLink(id);
  usePageTitle(query.data?.link.label ?? 'Link');

  const data = query.data;
  const subHeader = (
    <SubHeader
      crumbs={[
        { label: 'Documents', to: '/documents' },
        ...(data ? [{ label: data.document.title, to: `/documents/${data.document.id}`, icon: 'document' as const }] : []),
        { label: data?.link.label ?? 'Link', icon: 'link' },
      ]}
      actions={
        data ? (
          <>
            <ActiveSwitch data={data} />
            <ButtonLink to={`/links/${data.link.id}/edit`} variant="secondary">
              Edit settings
            </ButtonLink>
          </>
        ) : undefined
      }
    />
  );

  let content;
  if (query.isPending) {
    content = <LoadingState label="Loading the link…" />;
  } else if (query.isError) {
    content = (
      <OwnerLoadError kind="link" title="This link didn’t load" error={query.error} onRetry={() => void query.refetch()} />
    );
  } else {
    const { link, uniqueViewers, reachedLastPage, document } = query.data;
    content = (
      <>
        <div className={styles.linkHead}>
          <h1 className={docStyles.title}>{linkViewsHeadline(link.views, uniqueViewers)}</h1>
          <StatusLine data={query.data} />
        </div>
        {link.status !== 'active' && (
          <p className={styles.notice} role="status">
            {link.status === 'off'
              ? 'This link is switched off. Anyone who opens it is told to ask you for a new one. Switch it on to let them read again.'
              : 'This link has expired. Anyone who opens it is told to ask you for a new one. Choose a later date in Edit settings to open it again.'}
          </p>
        )}
        <ShareCard link={link} />
        <div className={styles.tiles}>
          <StatTile value={formatDuration(link.avgReadMs)} label="average reading time" />
          <StatTile
            value={link.views > 0 ? `${reachedLastPage} of ${link.views}` : '—'}
            label={link.views === 1 ? 'view reached the last page' : 'views reached the last page'}
          />
          <StatTile value={link.lastViewedAt ? relativeTime(link.lastViewedAt) : 'Not yet'} label="last opened" />
        </div>
        <ViewsTable linkId={link.id} total={link.views} pageCount={document.pageCount} />
      </>
    );
  }

  return <OwnerShell subHeader={subHeader}>{content}</OwnerShell>;
}
