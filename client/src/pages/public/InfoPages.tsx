import { Link } from 'react-router';
import { ButtonLink } from '../../components/Button';
import { PublicShell, Prose } from '../../components/PublicShell';
import { useAuth } from '../../lib/auth';
import { GITHUB_URL } from '../../lib/config';
import { usePageTitle } from '../../lib/usePageTitle';
import styles from './InfoPages.module.css';

/* Terms is a placeholder until it is written. Privacy states what is tracked. */

const HELP_STEPS = [
  { title: 'Upload a PDF', body: 'From the Documents page, up to 10 MB.' },
  { title: 'Make one link per place', body: 'Such as “TCS application” or “LinkedIn bio”.' },
  { title: 'Watch how each one is read', body: 'Views, time per page and how far readers got.' },
];

/*
 * Each answer was checked against the code: views need active time and no bot flag (server
 * lib/views.ts), the clock stops after 60 s idle (viewer tracker.ts), the gate asks for an email on
 * each visit (ViewerGate.tsx), the first-open email goes out on a link's first reading time and never
 * for demo links (server lib/firstOpen.ts), and uploads are capped at 10 MB.
 */
const FAQS = [
  {
    q: 'What counts as a view?',
    a: 'A visit with some active reading time. Link previews in chat apps never count, and automated browsers are recorded as bots, not views.',
  },
  {
    q: 'When does reading time count?',
    a: 'Only while the document is open in a visible tab and the reader is active. The clock stops after about a minute without scrolling or moving the pointer.',
  },
  {
    q: 'Do people need an account to open my link?',
    a: 'No. They open it like any other link. If you ask for an email, they type it in before the document opens.',
  },
  {
    q: 'Will I know when someone opens a link?',
    a: 'Yes. You get an email the first time each link is read, and the link shows as “Not opened” until then.',
  },
  {
    q: 'Can I fix a typo without sending new links?',
    a: 'Yes. Replace the PDF from the document’s page. Every link keeps working and shows the new version.',
  },
  {
    q: 'Is the reader told they’re being tracked?',
    a: 'Yes. Every viewer page says so in its footer. Network addresses are stored hashed, and an email is kept only if the link asks for one.',
  },
  { q: 'How big can my PDF be?', a: 'Up to 10 MB.' },
];

/** Help: getting started on the left, common questions on the right (2026-12 redesign). */
export function HelpPage() {
  usePageTitle('Help');
  return (
    <PublicShell>
      <div className={styles.help}>
        <div className={styles.helpIntro}>
          <div>
            <h1 className={styles.helpTitle}>Help</h1>
            <p className={styles.muted}>
              Share a PDF with a separate link for each place you send it, and see how each link gets read.
            </p>
          </div>
          <ol className={styles.steps} aria-label="Getting started">
            {HELP_STEPS.map((step, index) => (
              <li key={step.title} className={styles.step}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <span>
                  <strong className={styles.stepTitle}>{step.title}</strong>
                  <span className={styles.stepBody}>{step.body}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className={styles.stuck}>
            Still stuck? See the <Link to="/privacy">privacy page</Link> for exactly what is recorded
            {GITHUB_URL ? (
              <>
                , or open an issue on{' '}
                <a href={GITHUB_URL} target="_blank" rel="noreferrer">
                  GitHub<span className="visually-hidden"> (opens in a new tab)</span>
                </a>
                .
              </>
            ) : (
              '.'
            )}
          </p>
        </div>

        <section className={styles.faq} aria-labelledby="faq-title">
          <h2 id="faq-title" className={styles.faqTitle}>
            Common questions
          </h2>
          <div className={styles.faqList}>
            {FAQS.map((item, index) => (
              <details key={item.q} className={styles.faqItem} open={index < 2}>
                <summary className={styles.faqQuestion}>
                  {item.q}
                  <svg aria-hidden="true" className={styles.faqChevron} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <p className={styles.faqAnswer}>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}

export function PrivacyPage() {
  usePageTitle('Privacy');
  return (
    <PublicShell>
      <Prose>
        <h1>Privacy</h1>
        <p>
          Documents shared through Tracked Links record how they are read, so the person who shared them can see it. A
          note on every shared document says so.
        </p>
        <h2>What is recorded when you open a shared document</h2>
        <ul>
          <li>
            <strong>Opens:</strong> each time the document is opened, with the date and time.
          </li>
          <li>
            <strong>Time per page:</strong> active reading time on each page, counted only while the tab is visible and
            you are active.
          </li>
          <li>
            <strong>Pages reached:</strong> the furthest page you scrolled to.
          </li>
          <li>
            <strong>Device, browser and operating system:</strong> for example “Chrome on Windows” on a desktop.
          </li>
          <li>
            <strong>A hashed network address:</strong> your IP address is combined with a secret value and scrambled
            one way before it is stored. The raw address is never saved. It is used to count distinct readers.
          </li>
          <li>
            <strong>Your email address,</strong> only if the link asks for one before showing the document.
          </li>
        </ul>
        <h2>What is not recorded</h2>
        <ul>
          <li>No tracking cookies and no advertising trackers.</li>
          <li>Nothing about other websites you visit.</li>
        </ul>
        <h2>Files</h2>
        <p>
          Uploaded PDFs are kept in private storage. Readers get a link to the file that expires after a few minutes, so
          the stored file address is never shared.
        </p>
      </Prose>
    </PublicShell>
  );
}

export function TermsPage() {
  usePageTitle('Terms');
  return (
    <PublicShell>
      <Prose>
        <h1>Terms</h1>
        <p>Tracked Links is a personal project. Terms of use will be published here.</p>
        <p>Only upload documents you have the right to share.</p>
      </Prose>
    </PublicShell>
  );
}

export function NotFoundPage() {
  usePageTitle('Page not found');
  const signedIn = useAuth().status === 'authenticated';
  return (
    <PublicShell>
      <Prose>
        <h1>We couldn’t find that page.</h1>
        <p>The address may be mistyped, or the page may have moved.</p>
        <div className={styles.actions}>
          <ButtonLink to="/">Go home</ButtonLink>
          {signedIn && (
            <ButtonLink to="/documents" variant="secondary">
              Your documents
            </ButtonLink>
          )}
        </div>
      </Prose>
    </PublicShell>
  );
}
