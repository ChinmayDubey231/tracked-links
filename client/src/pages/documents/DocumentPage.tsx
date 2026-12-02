import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  countLabel,
  formatBytes,
  formatDate,
  formatDuration,
  formatPercent,
  readingInsight,
  type AnalyticsRange,
  type DocumentResponse,
} from '@tracked-links/shared';
import { ButtonLink, PlusIcon } from '../../components/Button';
import { useIsDemo } from '../../components/Demo';
import { OwnerLoadError } from '../../components/OwnerLoadError';
import { OwnerShell } from '../../components/OwnerShell';
import { SegmentedControl } from '../../components/SegmentedControl';
import { StatTile } from '../../components/StatTile';
import { LoadingState } from '../../components/States';
import { SubHeader } from '../../components/SubHeader';
import { parseRange, useDocumentAnalytics } from '../../lib/analytics';
import { api } from '../../lib/api';
import { cx } from '../../lib/cx';
import { useFileReplace } from '../../lib/upload';
import { usePageTitle } from '../../lib/usePageTitle';
import { DocumentLinks } from './DocumentLinks';
import { PageHeatmap } from './PageHeatmap';
import { RecentViews } from './RecentViews';
import { ReplaceFileButton, ReplaceStatus } from './ReplaceFile';
import styles from './DocumentPage.module.css';
import headStyles from './DocumentsPage.module.css';

/** The document on its own, for screens that only need its title (New link). */
export function useDocument(id: string | undefined) {
  return useQuery({
    queryKey: ['documents', id],
    queryFn: ({ signal }) => api<DocumentResponse>(`/documents/${id}`, { signal }).then((res) => res.document),
    enabled: Boolean(id),
  });
}

const RANGES: Array<{ value: AnalyticsRange; label: string; period: string }> = [
  { value: 'all', label: 'All time', period: 'since upload' },
  { value: '30d', label: '30 days', period: 'last 30 days' },
  { value: '7d', label: '7 days', period: 'last 7 days' },
];

/**
 * /documents/:id, Document analytics (2026-12 redesign): the reading headline and date range, the
 * stats, the page-by-page heatmap beside the recent views, then every link.
 * The date range applies to the headline, stats and pages; the views and links are all-time.
 */
export default function DocumentPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const range = parseRange(searchParams.get('range'));
  const query = useDocumentAnalytics(id, range);
  const data = query.data;
  usePageTitle(data?.document.title ?? 'Document');
  const replace = useFileReplace(id);
  const isDemo = useIsDemo();
  const [pagesBefore, setPagesBefore] = useState<number | null>(null);

  const setRange = (next: AnalyticsRange) =>
    setSearchParams(next === 'all' ? {} : { range: next }, { replace: true, preventScrollReset: true });

  const subHeader = (
    <SubHeader
      crumbs={[{ label: 'Documents', to: '/documents' }, { label: data?.document.title ?? 'Document', icon: 'document' }]}
      actions={
        data ? (
          <>
            {!isDemo && (
              <ReplaceFileButton
                busy={replace.busy}
                onFile={(file) => {
                  setPagesBefore(data.document.pageCount);
                  void replace.start(file);
                }}
              />
            )}
            <ButtonLink to={`/documents/${data.document.id}/links/new`}>
              <PlusIcon />
              New link
            </ButtonLink>
          </>
        ) : undefined
      }
    />
  );

  let content;
  if (!data) {
    content = query.isError ? (
      <OwnerLoadError
        kind="document"
        title="This document didn’t load"
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    ) : (
      <LoadingState label="Loading the document’s analytics…" />
    );
  } else {
    const { document: doc, stats } = data;
    const busy = query.isPlaceholderData;
    const period = RANGES.find((option) => option.value === data.range)!.period;
    const meta = [
      countLabel(doc.pageCount, 'page'),
      formatBytes(doc.sizeBytes),
      `uploaded ${formatDate(doc.createdAt)}`,
      doc.replacedAt && `replaced ${formatDate(doc.replacedAt)} (version ${doc.version})`,
      'time counts only while the tab is visible',
    ].filter(Boolean);

    const insight = readingInsight(stats.views, data.pages);
    let note = null;
    if (stats.views === 0) {
      note = (
        <p className={styles.note}>
          {data.range === 'all'
            ? 'No views yet. Share a link, and reading time for each page shows up here as people read.'
            : `No views in the ${period}. Choose All time to see earlier views.`}
        </p>
      );
    } else if (insight) {
      note = (
        <div className={styles.note}>
          <p className={styles.noteTitle}>What this means</p>
          <p>{insight}</p>
        </div>
      );
    }

    content = (
      <>
        <ReplaceStatus state={replace.state} title={doc.title} pagesBefore={pagesBefore} onDismiss={replace.reset} />
        <div className={headStyles.header}>
          <div className={headStyles.headline}>
            <h1 className={cx(headStyles.title, busy && styles.busy)}>{data.headline}</h1>
            <p className={headStyles.subtitle}>{meta.join(' · ')}</p>
          </div>
          <SegmentedControl label="Date range" options={RANGES} value={range} onChange={setRange} />
        </div>

        <div
          className={cx(styles.tiles, busy && styles.busy)}
          aria-busy={busy || undefined}
          aria-label={period === 'since upload' ? 'Reading since upload' : `Reading in the ${period}`}
          role="group"
        >
          <StatTile value={stats.views} label={stats.views === 1 ? 'view' : 'views'} />
          <StatTile value={stats.uniqueViewers} label={stats.uniqueViewers === 1 ? 'unique viewer' : 'unique viewers'} />
          <StatTile value={formatDuration(stats.avgReadMs)} label="average reading time" />
          <StatTile value={formatPercent(stats.reachedLastPage)} label="reached the last page" />
        </div>

        <div className={styles.columns}>
          <div className={cx(styles.pagesColumn, busy && styles.busy)} aria-busy={busy || undefined}>
            <PageHeatmap
              documentId={doc.id}
              version={doc.version}
              pages={data.pages}
              thumbnailUrl={doc.thumbnailUrl}
              note={note}
            />
          </div>
          <RecentViews documentId={doc.id} views={data.recentViews} total={doc.views} />
        </div>

        <DocumentLinks documentId={doc.id} links={data.links} />
      </>
    );
  }

  return (
    <OwnerShell subHeader={subHeader} mainClassName={styles.main}>
      {content}
    </OwnerShell>
  );
}
