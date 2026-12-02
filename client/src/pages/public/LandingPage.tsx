import { formatSeconds, heatOpacity } from '@tracked-links/shared';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { AppFooter, FooterAnchor, FooterLink } from '../../components/AppFooter';
import { ButtonAnchor, ButtonLink } from '../../components/Button';
import { DemoButton } from '../../components/Demo';
import { DataTable, type Column } from '../../components/DataTable';
import { LogoMark } from '../../components/LogoMark';
import { PageThumb } from '../../components/PageThumb';
import { ReachBar } from '../../components/ReachBar';
import { StatusChip, type LinkStatus } from '../../components/StatusChip';
import { useAuth } from '../../lib/auth';
import { GITHUB_URL } from '../../lib/config';
import { cx } from '../../lib/cx';
import { scrollToSection } from '../../lib/scrollToSection';
import { useCountUp } from '../../lib/useCountUp';
import { useInViewOnce } from '../../lib/useInViewOnce';
import { usePageTitle } from '../../lib/usePageTitle';
import { HeroArt } from './HeroArt';
import styles from './LandingPage.module.css';

/*
 * Illustrations use fixed sample data. Each one is either labelled "Sample data"
 * or hidden from assistive technology, so it is never mistaken for real numbers.
 */
const SAMPLE_PAGES = [
  { seconds: 48, reach: 1, lines: [55, 90, 82, 60] },
  { seconds: 31, reach: 0.87, lines: [40, 88, 92, 70] },
  { seconds: 16, reach: 0.74, lines: [48, 86, 78, 52] },
  { seconds: 7, reach: 0.61, lines: [36, 90, 66] },
];

const SECTIONS = [
  { id: 'how', label: 'How it works' },
  { id: 'privacy', label: 'Viewer privacy' },
  { id: 'built', label: 'How it’s built' },
];

/** The hero checklist: limits and promises from docs/spec.md, in plain words. */
const HERO_FACTS = ['Viewers need no account', 'PDFs up to 10 MB', 'Idle tabs stop the clock', 'Links can’t be guessed'];

const SHARE_PLACES = ['Email', 'LinkedIn', 'Job portals', 'WhatsApp', 'Referral forms', 'Your portfolio site'];

/** One reading session as events: names in the mint accent, values in amber, as in the mockup. */
const VIEW_LOG = [
  { time: '11:42:03', event: 'view.started', detail: 'priya.s@example.com', value: 'desktop' },
  { time: '11:42:51', event: 'page.read', detail: 'page 1', value: '48s' },
  { time: '11:43:22', event: 'page.read', detail: 'page 2', value: '31s' },
  { time: '11:43:38', event: 'page.read', detail: 'page 3', value: '16s' },
  { time: '11:43:45', event: 'page.read', detail: 'page 4', value: '7s' },
  { time: '11:43:45', event: 'view.ended', detail: '4 of 4 pages', value: '1m 42s' },
  { time: '11:43:46', event: 'beacon', detail: 'final update saved', value: 'ok' },
];

const LINK_STATES = [
  { label: 'Created', className: styles.stateCreated },
  { label: 'Shared', className: styles.stateShared },
  { label: 'Opened', className: styles.stateOpened },
  { label: 'Read 4 of 4', className: styles.stateRead },
  { label: 'Expired', className: styles.stateExpired },
];

interface SampleLink {
  label: string;
  path: string;
  views: number;
  status: LinkStatus;
}

const SAMPLE_LINKS: SampleLink[] = [
  { label: 'TCS application', path: '/v/k3Xp9aQm2Z', views: 9, status: 'active' },
  { label: 'LinkedIn bio', path: '/v/chinmay-resume', views: 7, status: 'active' },
  { label: 'Infosys application', path: '/v/Rt7wLb4nYe', views: 6, status: 'active' },
  { label: 'Wipro referral', path: '/v/8HdQs1VzTc', views: 1, status: 'expired' },
];

const LINK_COLUMNS: Column<SampleLink>[] = [
  { id: 'label', header: 'Label', cell: (link) => <span className={styles.strong}>{link.label}</span> },
  { id: 'path', header: 'Link', cell: (link) => <span className={styles.linkPath}>{link.path}</span> },
  {
    id: 'views',
    header: 'Views',
    align: 'right',
    width: '76px',
    cell: (link) => <span className={styles.linkViews}>{link.views}</span>,
  },
  { id: 'status', header: 'Status', width: '108px', cell: (link) => <StatusChip status={link.status} /> },
];

/** Plain language here; the technical names are on the "How it’s built" cards. */
const STEPS = [
  {
    title: 'Reader opens the link',
    text: 'The view starts only when the page itself loads, so chat-app previews and bots don’t count.',
  },
  {
    title: 'Pages are timed on screen',
    text: 'A page gains time only while it’s visible in an active tab, and stops when the reader goes idle.',
  },
  {
    title: 'Small updates as they read',
    text: 'Every 5–10 seconds the reader sends only the new seconds, so nothing is counted twice.',
  },
  {
    title: 'A final save on close',
    text: 'The last stretch of reading is sent even as the tab closes, then shows on your dashboard.',
  },
];

const VIEWER_FACTS = [
  { label: 'Account needed to view', value: 'No' },
  { label: 'Tracking notice', value: 'In every viewer footer' },
  { label: 'Network address', value: 'Stored hashed only' },
  { label: 'Email', value: 'Only if the link asks' },
  { label: 'Raw file address', value: 'Never exposed' },
];

const STACK = [
  { name: 'React and react-pdf', text: 'The reader and the dashboard, with pages rendered by pdf.js.', code: 'IntersectionObserver' },
  { name: 'Node and Express', text: 'JWT sign-in, upload checks and rate limits on every public route.', code: 'POST /v/:slug/access' },
  { name: 'MongoDB', text: 'One record per reading session, updated in place as time adds up.', code: 'heartbeat every 5–10 s' },
  { name: 'Private storage', text: 'Files are only ever served through short-lived signed links.', code: 'navigator.sendBeacon' },
];

/** Heights in px of the stepped bars behind the closing call to action. */
const CLOSING_BARS = [160, 104, 54, 24];

/**
 * Pinned to the top of the screen. On wide screens the section links and account buttons sit in one row;
 * below 860px they move into a drop-down opened by the Menu button, so the pinned bar stays one row tall.
 */
function LandingHeader({ signedIn }: { signedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Escape or a tap outside the header closes the drop-down.
  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  function goToSection(event: MouseEvent<HTMLAnchorElement>) {
    setMenuOpen(false);
    scrollToSection(event);
  }

  return (
    <header ref={headerRef} className={styles.header}>
      <div className={cx('container', styles.headerInner)}>
        <Link to="/" className={styles.brand}>
          <LogoMark />
          Tracked Links
        </Link>
        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={menuOpen}
          aria-controls="landing-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MenuIcon open={menuOpen} />
          Menu
        </button>
        <nav id="landing-nav" aria-label="Main" className={cx(styles.nav, menuOpen && styles.navOpen)}>
          {SECTIONS.map((section) => (
            <Link key={section.id} to={`#${section.id}`} className={styles.navLink} onClick={goToSection}>
              {section.label}
            </Link>
          ))}
          <div className={styles.navActions}>
            {signedIn ? (
              <ButtonLink to="/documents">Your documents</ButtonLink>
            ) : (
              <ButtonLink to="/login" variant="secondary" className={styles.headerSecondary}>
                Log in
              </ButtonLink>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

export default function LandingPage() {
  usePageTitle(null);
  const signedIn = useAuth().status === 'authenticated';
  const startTo = signedIn ? '/documents' : '/signup';

  return (
    <div className={styles.page}>
      <LandingHeader signedIn={signedIn} />

      <main id="main" tabIndex={-1} className={styles.main}>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={cx('container', styles.heroInner)}>
            {/* One grid: on phones the art shrinks to sit beside the tagline, above the headline. */}
            <div className={styles.heroGrid}>
              <span className={styles.eyebrow}>PDF tracking for your job search</span>
              <div className={styles.heroArtWrap}>
                <span aria-hidden="true" className={styles.ring} />
                <span aria-hidden="true" className={cx(styles.ring, styles.ringDashed)} />
                <HeroArt className={styles.heroArt} />
              </div>
              <h1 id="hero-title" className={styles.heroTitle}>
                See what happens <span className={styles.heroAccent}>after you hit send.</span>
              </h1>
              <p className={styles.heroLead}>Know which pages a recruiter read, and which ones they skipped.</p>
              <div className={styles.heroActions}>
                <ButtonLink to={startTo} className={styles.cta}>
                  <UploadIcon />
                  {signedIn ? 'Go to your documents' : 'Start tracking your PDF'}
                </ButtonLink>
                {signedIn ? (
                  <ButtonLink to="#how" variant="secondary" className={styles.cta} onClick={scrollToSection}>
                    See how it works
                  </ButtonLink>
                ) : (
                  <DemoButton label="Try the demo, no sign-up" className={styles.ctaWrap} buttonClassName={styles.cta} />
                )}
              </div>
              <HeroFacts className={styles.heroFacts} />
            </div>

            <HeroSamples />

            {/* Phones: the checklist comes after the sample, so the sample follows the buttons. */}
            <HeroFacts className={styles.heroFactsAfter} />
          </div>
        </section>

        <section className={cx('container', styles.places)} aria-labelledby="places-title">
          <p id="places-title" className={styles.placesLabel}>
            Paste it anywhere
          </p>
          <ul className={styles.placeList}>
            {SHARE_PLACES.map((place) => (
              <li key={place} className={styles.chip}>
                {place}
              </li>
            ))}
          </ul>
        </section>

        <section id="how" className={cx('container', styles.section)} aria-labelledby="pages-title">
          <div className={styles.sectionIntro}>
            <h2 id="pages-title" className={styles.sectionTitle}>
              Every open, page by page. Not just a view count.
            </h2>
            <p className={styles.sectionLead}>
              Each visit becomes a record of which pages were on screen and for how long. Your dashboard rolls those
              records up into a heatmap you can read in a second.
            </p>
          </div>
          <div className={styles.split}>
            <HeatmapCard />
            <ViewLog />
          </div>
        </section>

        <section id="links" className={styles.band} aria-labelledby="links-title">
          <div className={cx('container', styles.bandInner)}>
            <div className={styles.bandCopy}>
              <h2 id="links-title" className={styles.sectionTitle}>
                One link per place. Each with its own life.
              </h2>
              <p className={styles.sectionLead}>
                Label a link after where it goes, so “TCS application” and “LinkedIn bio” are counted apart. Ask for an
                email, add a password, set an expiry, or switch a link off.
              </p>
              <ol aria-label="Link states" className={styles.states}>
                {LINK_STATES.map((state, index) => (
                  <li key={state.label} className={styles.state}>
                    <span className={cx(styles.stateChip, state.className)}>{state.label}</span>
                    {index < LINK_STATES.length - 1 && (
                      <span aria-hidden="true" className={styles.stateArrow}>
                        →
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <div className={styles.tableWrap}>
              <DataTable
                caption="Sample links for one document"
                columns={LINK_COLUMNS}
                rows={SAMPLE_LINKS}
                rowKey={(link) => link.path}
                minWidth={520}
              />
            </div>
          </div>
        </section>

        <section id="tracking" className={cx('container', styles.section)} aria-labelledby="tracking-title">
          <div className={styles.sectionIntro}>
            <h2 id="tracking-title" className={styles.sectionTitle}>
              Honest numbers, by design.
            </h2>
            <p className={styles.sectionLead}>
              Link previews in chat apps never count as views, idle tabs stop the clock, and the last few seconds are
              saved even when the reader closes the tab.
            </p>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((step, index) => (
              <li key={step.title} className={styles.stepCard}>
                <span aria-hidden="true" className={styles.stepNumber}>
                  {index + 1}
                </span>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="privacy" className={styles.band} aria-labelledby="privacy-title">
          <div className={cx('container', styles.privacyInner)}>
            <div className={styles.privacyCopy}>
              <h2 id="privacy-title" className={styles.sectionTitle}>
                Fair to the people who read your document.
              </h2>
              <p className={styles.sectionLead}>
                Recruiters open your link like any other. They’re told it’s tracked, and nothing about them is kept that
                they didn’t choose to give.
              </p>
            </div>
            <dl className={styles.privacyFacts}>
              {VIEWER_FACTS.map((fact) => (
                <div key={fact.label} className={styles.privacyRow}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="built" className={cx('container', styles.section, styles.stackSection)} aria-labelledby="stack-title">
          <div className={styles.stackHead}>
            <div className={styles.stackIntro}>
              <h2 id="stack-title" className={styles.stackTitle}>
                How it’s built
              </h2>
              <p className={styles.muted}>
                An open-source TypeScript project, React on Vercel and Express on Render. For engineers who want to see
                how the tracking works.
              </p>
            </div>
            {GITHUB_URL && (
              <ButtonAnchor href={GITHUB_URL} variant="dark">
                <GitHubIcon />
                View the code
              </ButtonAnchor>
            )}
          </div>
          <ul className={styles.stack}>
            {STACK.map((item) => (
              <li key={item.name} className={styles.stackCard}>
                <span className={styles.strong}>{item.name}</span>
                <span className={styles.stackText}>{item.text}</span>
                <code className={styles.code}>{item.code}</code>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.closing} aria-labelledby="closing-title">
          <div aria-hidden="true" className={styles.closingBars}>
            {CLOSING_BARS.map((height) => (
              <span key={height} className={styles.closingBar} style={{ height }} />
            ))}
          </div>
          <div className={cx('container', styles.closingInner)}>
            <h2 id="closing-title" className={styles.closingTitle}>
              Send your next application with a link you can follow.
            </h2>
            <div className={styles.closingActions}>
              <Link to={startTo} className={styles.inverseButton}>
                {signedIn ? 'Go to your documents' : 'Create an account'}
              </Link>
              {!signedIn && <DemoButton className={styles.closingDemo} buttonClassName={styles.outlineOnDark} />}
            </div>
          </div>
        </section>
      </main>

      <AppFooter
        before={
          <>
            <FooterLink to="#how" onClick={scrollToSection}>
              How it works
            </FooterLink>
            <FooterLink to="#privacy" onClick={scrollToSection}>
              Viewer privacy
            </FooterLink>
          </>
        }
        after={
          GITHUB_URL && (
            <FooterAnchor href={GITHUB_URL} external>
              GitHub
            </FooterAnchor>
          )
        }
      />
    </div>
  );
}

/** Three lines, or a cross while the drop-down is open. */
function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      {open ? (
        <path d="M6 6l12 12M18 6L6 18" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" />
      )}
    </svg>
  );
}

/** The four hero promises, each with a check mark. */
function HeroFacts({ className }: { className?: string }) {
  return (
    <ul className={cx(styles.facts, className)}>
      {HERO_FACTS.map((fact) => (
        <li key={fact} className={styles.factItem}>
          <svg aria-hidden="true" className={styles.check} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5 9-10" />
          </svg>
          {fact}
        </li>
      ))}
    </ul>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 16V4" />
      <path d="M7 9l5-5 5 5" />
      <path d="M4 20h16" />
    </svg>
  );
}

/** Two sample cards under the hero: one link read in full, one not opened yet. */
/** `--delay` for a staggered CSS animation; the stylesheet reads it as animation-delay. */
function delayStyle(ms: number) {
  return { '--delay': `${ms}ms` } as CSSProperties;
}

/** Sample reading session in the hero card: 1m 42s across all 4 pages. */
const HERO_SECONDS = 102;

/*
 * Hero card, once on screen: the reading time counts up to 1m 42s while the four page bars fill one after
 * another ("N of 4" ticks with each bar), then the "Read in full" chip appears.
 */
const HERO_BAR_START = 250;
const HERO_BAR_STEP = 250;
const HERO_BAR_FILL = 300;
const HERO_FINALE = HERO_BAR_START + 3 * HERO_BAR_STEP + HERO_BAR_FILL + 100;

function HeroSamples() {
  const readRef = useRef<HTMLDivElement>(null);
  const play = useInViewOnce(readRef, 0.5);
  const seconds = useCountUp(HERO_SECONDS, play, { duration: 1300, delay: HERO_BAR_START });
  const pagesReached = useCountUp(SAMPLE_PAGES.length, play, {
    // Ticks as each bar finishes filling.
    delay: HERO_BAR_START + HERO_BAR_FILL - HERO_BAR_STEP,
    duration: SAMPLE_PAGES.length * HERO_BAR_STEP,
    stepped: true,
  });

  return (
    <figure className={styles.samples}>
      <figcaption className={styles.samplesCaption}>From the dashboard · sample data</figcaption>
      <div className={styles.sampleCards}>
        <div ref={readRef} className={cx(styles.sampleCard, styles.sampleRead, play ? styles.play : styles.waiting)}>
          <div className={styles.sampleHead}>
            <span className={styles.sampleHeadText}>
              <span className={styles.sampleTitle}>See how your resume is read</span>
              <span className={styles.sampleLabel}>TCS application · shared with priya.s@example.com</span>
            </span>
            <span className={cx(styles.chipBrand, styles.finale)} style={delayStyle(HERO_FINALE)}>
              Read in full
            </span>
          </div>
          <div className={styles.sampleStats}>
            <span className={styles.sampleStat}>
              <span className={styles.sampleNumber}>
                <span aria-hidden="true">{formatSeconds(seconds * 1000)}</span>
                <span className="visually-hidden">{formatSeconds(HERO_SECONDS * 1000)}</span>
              </span>
              <span className={styles.sampleStatLabel}>time spent reading</span>
            </span>
            <span className={styles.sampleStat}>
              <span className={styles.sampleNumber}>
                <span aria-hidden="true">
                  {pagesReached} of {SAMPLE_PAGES.length}
                </span>
                <span className="visually-hidden">
                  {SAMPLE_PAGES.length} of {SAMPLE_PAGES.length}
                </span>
              </span>
              <span className={styles.sampleStatLabel}>pages reached</span>
            </span>
            <span className={styles.sampleStat}>
              <span className={styles.sampleNumber}>2h ago</span>
              <span className={styles.sampleStatLabel}>latest activity</span>
            </span>
          </div>
          <div role="img" aria-label="All 4 pages reached" className={styles.segments}>
            {SAMPLE_PAGES.map((_, index) => (
              <span key={index} className={styles.segment}>
                <span className={styles.segmentBar} style={delayStyle(HERO_BAR_START + index * HERO_BAR_STEP)} />
                Page {index + 1}
              </span>
            ))}
          </div>
        </div>

        <div className={cx(styles.sampleCard, styles.sampleFollow)}>
          <div className={styles.sampleHead}>
            <span className={styles.sampleHeadText}>
              <span className={styles.sampleTitle}>Know when to follow up</span>
              <span className={styles.sampleLabel}>Accenture application</span>
            </span>
            <span className={styles.chipPlain}>Not opened</span>
          </div>
          <p className={styles.followText}>
            Sent 3 days ago. Your resume hasn’t been opened yet, so it’s a good time to check in.
          </p>
          {/* Looks like the dashboard's button, but this is an illustration, so it does nothing. */}
          <span aria-hidden="true" className={styles.fakeButton}>
            Prepare a follow-up
          </span>
        </div>
      </div>
    </figure>
  );
}

/*
 * The heatmap and the view log play as one story once on screen: a log line appears every LOG_STEP ms,
 * and as each "page.read" line appears (log lines 2 to 5), that page's heat, seconds and reach bar fill in.
 */
const LOG_STEP = 250;
const HEAT_FILL = 600;
const heatDelay = (pageIndex: number) => (pageIndex + 1) * LOG_STEP;

function HeatmapCard() {
  const ref = useRef<HTMLDivElement>(null);
  const play = useInViewOnce(ref, 0.5);

  return (
    <div ref={ref} className={cx(styles.card, play ? styles.play : styles.waiting)}>
      <div className={styles.cardTop}>
        <span className={styles.cardFile}>Resume and projects.pdf</span>
        <span className={styles.sampleChip}>Sample data</span>
      </div>
      <span className={styles.cardHeadline}>Reading time falls after page two.</span>
      <div
        role="img"
        aria-label={`Sample heatmap: ${SAMPLE_PAGES.length} pages shaded by average reading time, ${SAMPLE_PAGES.map((page) => page.seconds).join(', ')} seconds, reached by ${SAMPLE_PAGES.map((page) => Math.round(page.reach * 100)).join(', ')} percent of views.`}
        className={styles.heatmap}
      >
        {SAMPLE_PAGES.map((page, index) => (
          <HeatPage key={index} page={page} index={index} play={play} />
        ))}
      </div>
    </div>
  );
}

/** One page of the sample heatmap. The seconds count up while the heat and reach bar fill in. */
function HeatPage({ page, index, play }: { page: (typeof SAMPLE_PAGES)[number]; index: number; play: boolean }) {
  const seconds = useCountUp(page.seconds, play, { duration: HEAT_FILL, delay: heatDelay(index) });
  return (
    <div className={styles.heatPage} style={delayStyle(heatDelay(index))}>
      <PageThumb
        image={<PageSketch lines={page.lines} />}
        opacity={heatOpacity(page.seconds)}
        overlayClassName={styles.heatOverlay}
      />
      <span className={styles.heatSeconds}>{formatSeconds(seconds * 1000)}</span>
      <span className={styles.heatReach}>
        Page {index + 1} · {Math.round(page.reach * 100)}% reached
      </span>
      <ReachBar value={page.reach} fillClassName={styles.reachGrow} />
    </div>
  );
}

/** One reading session as the events the viewer page sends; plays out line by line once on screen. */
function ViewLog() {
  const ref = useRef<HTMLDivElement>(null);
  const play = useInViewOnce(ref, 0.5);

  return (
    <div ref={ref} className={cx(styles.log, play ? styles.play : styles.waiting)}>
      <div className={styles.logTop}>
        <span>view log · TCS application</span>
        <span>sample</span>
      </div>
      <div className={styles.logScroll} role="region" aria-label="Sample view log" tabIndex={0}>
        <ol className={styles.logList}>
          {VIEW_LOG.map((entry, index) => (
            <li key={index} className={styles.logRow} style={delayStyle(index * LOG_STEP)}>
              <span aria-hidden="true" className={styles.logLine}>
                {index + 1}
              </span>
              <span className={styles.faint}>{entry.time}</span>
              <span className={styles.accent}>{entry.event}</span>
              <span>{entry.detail}</span>
              <span className={styles.heat}>{entry.value}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** A page drawn with a heading bar and text lines; widths in percent. */
function PageSketch({ lines }: { lines: number[] }) {
  return (
    <span className={styles.sketch}>
      {lines.map((width, index) => (
        <span key={index} className={index === 0 ? styles.sketchHeading : styles.sketchLine} style={{ width: `${width}%` }} />
      ))}
    </span>
  );
}
