import { lazy, Suspense, useState, type ReactNode } from 'react';
import type { PageStat } from '@tracked-links/shared';
import { useDocumentFileUrl } from '../../lib/analytics';
import { usePdfBlob } from '../../lib/usePdfBlob';
import { HeatLegend, HeatmapGrid } from './HeatmapGrid';
import styles from './DocumentPage.module.css';

const PdfHeatmap = lazy(() => import('./PdfHeatmap'));

/**
 * The "Page by page" card: the document's pages shaded by average active time, each with its
 * reach, and a note beside them. Until the PDF has loaded (or if it can't), generic pages stand
 * in, with page 1's saved thumbnail where there is one, so the numbers show straight away.
 */
export function PageHeatmap({
  documentId,
  version,
  pages,
  thumbnailUrl,
  note,
}: {
  documentId: string;
  /** The file's version: a replaced file is loaded again. */
  version: number;
  pages: PageStat[];
  thumbnailUrl: string | null;
  /** Shown beside the pages, such as "What this means". */
  note?: ReactNode;
}) {
  const fileUrl = useDocumentFileUrl(documentId, version);
  const { blob, failed } = usePdfBlob(fileUrl.data);
  const [renderFailed, setRenderFailed] = useState(false);

  const placeholder = <HeatmapGrid pages={pages} renderPage={(page) => (page === 1 ? thumbnailUrl : null)} />;
  const previewsFailed = fileUrl.isError || failed || renderFailed;

  return (
    <section className={styles.card} aria-labelledby="page-by-page">
      <div className={styles.cardHead}>
        <h2 id="page-by-page" className={styles.cardTitle}>
          Page by page
        </h2>
        <HeatLegend />
      </div>
      <div className={styles.pagesRow}>
        {blob && !renderFailed ? (
          <Suspense fallback={placeholder}>
            <PdfHeatmap blob={blob} pages={pages} fallback={placeholder} onError={() => setRenderFailed(true)} />
          </Suspense>
        ) : (
          placeholder
        )}
        {note}
      </div>
      {previewsFailed && (
        <p className={styles.previewNote}>
          The page previews didn’t load, so plain pages stand in. The shading still shows reading time. Reload the page
          to try again.
        </p>
      )}
    </section>
  );
}
