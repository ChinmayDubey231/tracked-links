import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cx } from '../lib/cx';
import styles from './SubHeader.module.css';

export interface Crumb {
  label: string;
  to?: string;
  /** Says what the crumb is, so a document and a link read differently at a glance. */
  icon?: 'document' | 'link';
}

/** Long labels are cut short with an ellipsis; the full one shows on hover. */
const TOOLTIP_FROM = 24;

/** The document icon already says it's a PDF, so a document crumb leaves off the ".pdf". */
function crumbText(crumb: Crumb): string {
  if (crumb.icon !== 'document') return crumb.label;
  return crumb.label.replace(/\.pdf$/i, '').trimEnd() || crumb.label;
}

/**
 * Breadcrumb on the left, page actions on the right. The trail stays on one line: long names are
 * shortened (the document's first, then the current page's) instead of wrapping.
 */
export function SubHeader({ crumbs, actions }: { crumbs: Crumb[]; actions?: ReactNode }) {
  // On phones the top bar's Documents tab sits right above, so a deep trail leaves out its first crumb.
  const dropRootOnPhone = crumbs.length >= 3;
  return (
    <div className={cx('container', styles.bar)}>
      <nav aria-label="Breadcrumb" className={styles.nav}>
        <ol className={styles.crumbs}>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            const text = crumbText(crumb);
            const content = (
              <>
                {crumb.icon && <CrumbIcon kind={crumb.icon} />}
                <span className={styles.label}>{text}</span>
              </>
            );
            // The tooltip gives the full name, extension included.
            const title = text.length >= TOOLTIP_FROM ? crumb.label : undefined;
            return (
              <li
                key={`${crumb.label}-${index}`}
                className={cx(
                  isLast ? styles.currentItem : index === 0 ? styles.root : styles.ancestor,
                  index === 0 && dropRootOnPhone && styles.dropOnPhone,
                )}
              >
                {index > 0 && <Chevron />}
                {crumb.to && !isLast ? (
                  <Link to={crumb.to} className={styles.link} title={title}>
                    {content}
                  </Link>
                ) : (
                  <span className={styles.current} aria-current={isLast ? 'page' : undefined} title={title}>
                    {content}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}

function Chevron() {
  return (
    <svg className={styles.sep} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3.5 10.5 8 6 12.5" />
    </svg>
  );
}

function CrumbIcon({ kind }: { kind: 'document' | 'link' }) {
  return (
    <svg className={styles.icon} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === 'document' ? (
        <>
          <path d="M9.5 1.75H4.25a1.5 1.5 0 0 0-1.5 1.5v9.5a1.5 1.5 0 0 0 1.5 1.5h7.5a1.5 1.5 0 0 0 1.5-1.5V5.5z" />
          <path d="M9.5 1.75V5.5h3.75" />
        </>
      ) : (
        <>
          <path d="M6.75 9.25a3 3 0 0 0 4.24 0l2.12-2.12a3 3 0 0 0-4.24-4.24l-.9.9" />
          <path d="M9.25 6.75a3 3 0 0 0-4.24 0L2.89 8.87a3 3 0 0 0 4.24 4.24l.9-.9" />
        </>
      )}
    </svg>
  );
}
