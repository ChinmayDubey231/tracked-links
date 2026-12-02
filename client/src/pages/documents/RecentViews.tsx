import { useId, useState } from 'react';
import { formatDuration, recentWhen, type RecentView } from '@tracked-links/shared';
import { Button } from '../../components/Button';
import { PagesReachedMeter } from '../../components/PagesReachedMeter';
import { FormAlert } from '../../components/States';
import { useDocumentViews } from '../../lib/analytics';
import { errorMessage } from '../../lib/api';
import { cx } from '../../lib/cx';
import styles from './DocumentPage.module.css';

function ViewItem({ view }: { view: RecentView }) {
  return (
    <li className={styles.recentItem}>
      <PagesReachedMeter reached={view.maxPageReached} total={view.pageCount} hideCount />
      <span className={styles.recentText}>
        <span className={cx(styles.who, !view.viewerEmail && styles.noEmail)}>{view.viewerEmail ?? 'No email given'}</span>
        <span className={styles.recentMeta}>
          <span className={styles.recentLink}>{view.linkLabel}</span>
          <span className={styles.recentWhen}> · {recentWhen(view.startedAt)}</span>
        </span>
      </span>
      <span className={styles.recentDuration}>
        <span className="visually-hidden">Read for </span>
        {formatDuration(view.totalDurationMs)}
      </span>
    </li>
  );
}

/**
 * The Recent views card: the latest reading sessions across the document's links. "See all N"
 * opens the full list in place, a page at a time.
 */
export function RecentViews({ documentId, views, total }: { documentId: string; views: RecentView[]; total: number }) {
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const all = useDocumentViews(documentId, expanded);
  const rows = expanded && all.data ? all.data.pages.flatMap((page) => page.views) : views;
  const canExpand = total > views.length;

  return (
    <section className={cx(styles.card, styles.recent)} aria-labelledby="recent-heading">
      <div className={styles.cardHead}>
        <h2 id="recent-heading" className={styles.cardTitle}>
          Recent views
        </h2>
        {canExpand && (
          <button
            type="button"
            className={styles.textButton}
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? 'Show fewer' : `See all ${total}`}
          </button>
        )}
      </div>
      {views.length === 0 ? (
        <p className={styles.recentEmpty}>No views yet. When someone opens one of your links, their visit shows up here.</p>
      ) : (
        <ul id={listId} className={styles.recentList} aria-busy={(expanded && all.isPending) || undefined}>
          {rows.map((view) => (
            <ViewItem key={view.id} view={view} />
          ))}
        </ul>
      )}
      {expanded && all.isError && !all.isFetchNextPageError && (
        <FormAlert>The full list didn’t load. {errorMessage(all.error)}</FormAlert>
      )}
      {expanded && all.hasNextPage && (
        <Button variant="secondary" onClick={() => void all.fetchNextPage()} loading={all.isFetchingNextPage}>
          Show more
        </Button>
      )}
      {expanded && all.isFetchNextPageError && <FormAlert>{errorMessage(all.error)}</FormAlert>}
    </section>
  );
}
