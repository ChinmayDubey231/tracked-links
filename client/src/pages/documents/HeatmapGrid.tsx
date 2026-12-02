import type { ReactNode } from 'react';
import { formatSeconds, type PageStat } from '@tracked-links/shared';
import { PageThumb } from '../../components/PageThumb';
import { ReachMeter } from '../../components/ReachMeter';
import styles from './DocumentPage.module.css';

/**
 * One figure per page: the page shaded by average active time with a "Page N" tag, then the
 * average in large type and the share of views that reached it.
 * `renderPage` supplies the page image; without one, a generic page stands in.
 */
export function HeatmapGrid({ pages, renderPage }: { pages: PageStat[]; renderPage?: (page: number) => ReactNode }) {
  return (
    <ol className={styles.pages} aria-label="Average active time and reach for each page">
      {pages.map((stat) => (
        <li key={stat.page} className={styles.page}>
          <div className={styles.pageThumbWrap}>
            <PageThumb image={renderPage?.(stat.page)} opacity={stat.heat} className={styles.pageThumb} />
            <span className={styles.pageTag}>Page {stat.page}</span>
          </div>
          <p className={styles.pageTime}>
            {formatSeconds(stat.avgMs)}{' '}
            <span className={styles.pageTimeUnit}>
              avg<span className="visually-hidden"> active time</span>
            </span>
          </p>
          <ReachMeter value={stat.reach} suffix="reached" />
        </li>
      ))}
    </ol>
  );
}

/** "0s ▬ 50s+ · reach": the shading scale and the reach bar's colour, for the card header. */
export function HeatLegend() {
  return (
    <div className={styles.legend}>
      <span className="visually-hidden">
        Darker shading means more average active time on the page, from 0 seconds to 50 seconds or more. The green bar
        under each page is the share of views that reached it.
      </span>
      <span aria-hidden="true">0s</span>
      <span className={styles.legendScale} aria-hidden="true" />
      <span aria-hidden="true">50s+</span>
      <span className={styles.legendReach} aria-hidden="true">
        <span className={styles.legendReachSwatch} />
        reach
      </span>
    </div>
  );
}
