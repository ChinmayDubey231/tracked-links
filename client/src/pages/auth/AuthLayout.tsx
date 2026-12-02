import { useLayoutEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DemoButton } from '../../components/Demo';
import { LogoMark } from '../../components/LogoMark';
import styles from './AuthLayout.module.css';

/** Sample reading times for the illustration: each page shaded with a step of the amber heat scale. */
const SAMPLE_PAGES = [
  { page: 1, seconds: '48s', heat: 4 },
  { page: 2, seconds: '31s', heat: 3 },
  { page: 3, seconds: '16s', heat: 2 },
  { page: 4, seconds: '7s', heat: 1 },
];

const heatBackground = (step: number) => ({ background: `var(--color-heat-${step})` });

/**
 * Two-column layout shared by Log in and Sign up: the form on the left, the pitch on the right.
 *
 * The links that switch between the two pages use React Router's `viewTransition`, so the form panel
 * slides sideways while the rest of the layout stays still (see AuthLayout.module.css). `page` tells
 * the stylesheet which way to slide: Sign up enters from the right, Log in from the left.
 */
export function AuthLayout({
  page,
  title,
  subtitle,
  children,
  footer,
}: {
  page: 'login' | 'signup';
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  // A layout effect runs before the browser captures the new page, so the slide direction follows the
  // page being shown, including when the browser's Back button replays the transition.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.authPage = page;
    return () => {
      delete root.dataset.authPage;
    };
  }, [page]);

  return (
    <div className={styles.page}>
      {/* Narrow screens: a slim strip above the form instead of the pitch panel under it. */}
      <header className={styles.strip}>
        <Link to="/" className={styles.stripBrand}>
          <LogoMark />
          Tracked Links
        </Link>
        <p className={styles.stripPitch}>
          <span className={styles.stripPages} aria-hidden="true">
            {SAMPLE_PAGES.map((page) => (
              <span key={page.page} className={styles.stripPage} style={heatBackground(page.heat)} />
            ))}
          </span>
          See what happens after you hit send.
        </p>
      </header>
      <main id="main" tabIndex={-1} className={styles.formSide}>
        <div className={styles.inner}>
          <Link to="/" className={styles.brand}>
            <LogoMark />
            Tracked Links
          </Link>
          <div className={styles.panel}>
            <div className={styles.heading}>
              <h1 className={styles.title}>{title}</h1>
              <p className={styles.subtitle}>{subtitle}</p>
            </div>
            {children}
            <span className={styles.or}>or</span>
            <div className={styles.demo}>
              <div className={styles.demoText}>
                <p className={styles.demoTitle}>Just looking around?</p>
                <p className={styles.demoHint}>See a sample dashboard in one click. No sign-up; deleted after 24 hours.</p>
              </div>
              <DemoButton className={styles.demoAction} buttonClassName={styles.demoButton} />
            </div>
            <p className={styles.switch}>{footer}</p>
          </div>
        </div>
      </main>
      <section className={styles.pitch} aria-labelledby="auth-pitch">
        <h2 id="auth-pitch" className={styles.pitchTitle}>
          See what happens <span className={styles.pitchAccent}>after you hit send.</span>
        </h2>
        <div className={styles.pages} aria-hidden="true">
          {SAMPLE_PAGES.map((page) => (
            <div key={page.page} className={styles.pageItem}>
              <div className={styles.pagePaper} style={heatBackground(page.heat)}>
                <span className={styles.sketchHeading} />
                <span className={styles.sketchLine} />
                <span className={styles.sketchLine} />
              </div>
              <span className={styles.pageSeconds}>{page.seconds}</span>
              <span className={styles.pageNumber}>Page {page.page}</span>
            </div>
          ))}
        </div>
        <p className={styles.pitchText}>
          Upload a PDF, make one link per place you share it, and see reading time page by page.
        </p>
      </section>
    </div>
  );
}

export { styles as authStyles };
