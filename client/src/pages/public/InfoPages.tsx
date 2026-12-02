import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ButtonLink } from '../../components/Button';
import { PublicShell, Prose } from '../../components/PublicShell';
import { useAuth } from '../../lib/auth';
import { GITHUB_URL } from '../../lib/config';
import { usePageTitle } from '../../lib/usePageTitle';
import styles from './InfoPages.module.css';

/*
 * Help, Privacy and Terms share one layout (2026-12 redesign, mockup Help.html): a summary column on
 * the left and the detail on the right. Every statement on these pages was checked against the code;
 * keep them true when behaviour changes.
 */

/** Two columns: title, intro and a summary on the left; the detail on the right. Stacks on narrow screens. */
function InfoLayout({ title, intro, summary, children }: { title: string; intro: ReactNode; summary: ReactNode; children: ReactNode }) {
  return (
    <PublicShell>
      <div className={styles.layout}>
        <div className={styles.side}>
          <div>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.intro}>{intro}</p>
          </div>
          {summary}
        </div>
        <div className={styles.detail}>{children}</div>
      </div>
    </PublicShell>
  );
}

/** Numbered cards for a short list: getting started, the short version of the terms. */
function NumberedCards({ label, items }: { label: string; items: Array<{ title: string; body: string }> }) {
  return (
    <ol className={styles.steps} aria-label={label}>
      {items.map((item, index) => (
        <li key={item.title} className={styles.step}>
          <span className={styles.stepNumber} aria-hidden="true">
            {index + 1}
          </span>
          <span>
            <strong className={styles.stepTitle}>{item.title}</strong>
            <span className={styles.stepBody}>{item.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** A heading and a card of rows, each a term and its explanation. */
function InfoSection({ title, rows }: { title: string; rows: Array<{ term: string; text: ReactNode }> }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.sectionTitle}>
        {title}
      </h2>
      <dl className={styles.card}>
        {rows.map((row) => (
          <div key={row.term} className={styles.row}>
            <dt className={styles.rowTerm}>{row.term}</dt>
            <dd className={styles.rowText}>{row.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** "open an issue on GitHub", when the repository is set; opens in a new tab. */
function GitHubLink() {
  if (!GITHUB_URL) return null;
  return (
    <a href={GITHUB_URL} target="_blank" rel="noreferrer">
      GitHub<span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

/* Help */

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

export function HelpPage() {
  usePageTitle('Help');
  return (
    <InfoLayout
      title="Help"
      intro="Share a PDF with a separate link for each place you send it, and see how each link gets read."
      summary={
        <>
          <NumberedCards label="Getting started" items={HELP_STEPS} />
          <p className={styles.note}>
            Still stuck? See the <Link to="/privacy">privacy page</Link> for exactly what is recorded
            {GITHUB_URL ? (
              <>
                , or open an issue on <GitHubLink />.
              </>
            ) : (
              '.'
            )}
          </p>
        </>
      }
    >
      <section aria-labelledby="faq-title">
        <h2 id="faq-title" className={styles.sectionTitle}>
          Common questions
        </h2>
        <div className={styles.card}>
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
    </InfoLayout>
  );
}

/* Privacy */

/*
 * Checked against the code: a View stores times, per-page time, the furthest page, device, browser and
 * OS (parsed; the raw user agent isn't kept), a salted IP hash, a bot flag and the email only when the
 * gate asked for it (server models/View.ts). Nothing sets cookies; the owner's session is in
 * localStorage and readers store nothing. Owners never see the IP hash. Deleting a link or a document
 * deletes its views; demo data expires after 24 hours. Fonts come from Google Fonts (client index.html).
 */
const PRIVACY_GLANCE = [
  { term: 'Account needed to read', value: 'No' },
  { term: 'Tracking notice', value: 'On every shared document' },
  { term: 'Network address', value: 'Stored hashed only' },
  { term: 'Email', value: 'Only if the link asks' },
  { term: 'Cookies', value: 'None' },
  { term: 'Stored file address', value: 'Never shared' },
];

export function PrivacyPage() {
  usePageTitle('Privacy');
  return (
    <InfoLayout
      title="Privacy"
      intro="Documents shared through Tracked Links record how they’re read, so the person who shared them can see it. Every shared document says so in its footer."
      summary={
        <>
          <section aria-labelledby="glance-title">
            <h2 id="glance-title" className={styles.sideHeading}>
              At a glance
            </h2>
            <dl className={styles.glance}>
              {PRIVACY_GLANCE.map((item) => (
                <div key={item.term} className={styles.glanceRow}>
                  <dt>{item.term}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <p className={styles.note}>
            Questions about using Tracked Links? See <Link to="/help">Help</Link>
            {GITHUB_URL ? (
              <>
                , or open an issue on <GitHubLink />.
              </>
            ) : (
              '.'
            )}
          </p>
        </>
      }
    >
      <InfoSection
        title="What’s recorded when you open a shared document"
        rows={[
          { term: 'Opens', text: 'Each time the document is opened, with the date and time.' },
          {
            term: 'Time on each page',
            text: 'Active reading time per page, counted only while the tab is visible and you’re active.',
          },
          { term: 'How far you got', text: 'The furthest page you reached.' },
          {
            term: 'Device',
            text: 'Device type, browser and operating system, for example “Chrome on Windows” on a desktop. The full browser identification string isn’t kept.',
          },
          {
            term: 'A hashed network address',
            text: 'Your IP address is combined with a secret value and scrambled one way before it’s stored. The raw address is never saved, and the hash is only used to count distinct readers.',
          },
          { term: 'Your email', text: 'Only if the link asks for one before showing the document.' },
        ]}
      />
      <InfoSection
        title="Who sees it"
        rows={[
          {
            term: 'The person who shared the link',
            text: 'They see each visit: when it happened, the pages reached, the time on each page, the device, and your email if you gave one. They never see your network address, even hashed.',
          },
          {
            term: 'A first-read email',
            text: 'The first time a link is read, its owner gets an email saying so, with your email address if the link asked for it.',
          },
          { term: 'Nobody else', text: 'There are no advertising or analytics trackers on Tracked Links.' },
        ]}
      />
      <InfoSection
        title="What isn’t recorded"
        rows={[
          { term: 'Cookies', text: 'Tracked Links sets no cookies, for tracking or anything else.' },
          { term: 'Your location', text: 'No location is looked up from your network address.' },
          { term: 'Other websites', text: 'Nothing about other sites you visit.' },
        ]}
      />
      <InfoSection
        title="How long it’s kept"
        rows={[
          {
            term: 'Until the owner deletes it',
            text: 'Visits stay until the person who shared the link deletes the link or the document. Either one removes the visits recorded through it.',
          },
          { term: 'Demo accounts', text: 'Deleted, with everything in them, after 24 hours.' },
        ]}
      />
      <InfoSection
        title="Files"
        rows={[
          { term: 'Private storage', text: 'Uploaded PDFs are kept in a private storage bucket.' },
          {
            term: 'Short-lived links',
            text: 'Readers get a link to the file that expires after a few minutes, so the stored file address is never shared.',
          },
        ]}
      />
      <InfoSection
        title="Services that run Tracked Links"
        rows={[
          { term: 'Vercel', text: 'Serves the website.' },
          { term: 'Render', text: 'Runs the server that records visits.' },
          { term: 'MongoDB Atlas', text: 'Holds accounts, links and visits.' },
          { term: 'Backblaze B2', text: 'Stores the uploaded PDFs.' },
          { term: 'Resend', text: 'Sends the first-read emails.' },
          { term: 'Google Fonts', text: 'Supplies the typefaces, so your browser fetches them from Google.' },
        ]}
      />
    </InfoLayout>
  );
}

/* Terms */

const TERMS_SHORT = [
  { title: 'Share only what’s yours', body: 'Upload documents you have the right to share.' },
  { title: 'Be open with your readers', body: 'Every shared document tells readers it’s tracked. Don’t hide that.' },
  { title: 'Provided as is', body: 'A free personal project, with no guarantees. Keep your own copies.' },
];

export function TermsPage() {
  usePageTitle('Terms');
  return (
    <InfoLayout
      title="Terms"
      intro="Plain-language terms for Tracked Links, a free personal project by Chinmay Dubey. Last updated 1 December 2026."
      summary={
        <>
          <NumberedCards label="The short version" items={TERMS_SHORT} />
          <p className={styles.note}>
            What’s recorded about readers is on the <Link to="/privacy">privacy page</Link>
            {GITHUB_URL ? (
              <>
                . Questions? Open an issue on <GitHubLink />.
              </>
            ) : (
              '.'
            )}
          </p>
        </>
      }
    >
      <InfoSection
        title="Your account"
        rows={[
          { term: 'Keep it safe', text: 'Keep your password to yourself. You’re responsible for what happens under your account.' },
          {
            term: 'Fair use',
            text: 'Don’t try to break, overload or get around the service’s limits, such as the 10 MB upload size and the limits on how often requests can be made.',
          },
          { term: 'Misuse', text: 'Accounts used to break these terms may be removed.' },
        ]}
      />
      <InfoSection
        title="Your documents"
        rows={[
          { term: 'They stay yours', text: 'Your PDFs are stored only so your links can show them.' },
          {
            term: 'What you can upload',
            text: 'Only documents you have the right to share, and nothing unlawful, harmful or meant to deceive.',
          },
          {
            term: 'Replacing and deleting',
            text: 'You can replace a document’s file or delete the document at any time. Deleting it also deletes its links and the visits recorded through them.',
          },
        ]}
      />
      <InfoSection
        title="Your readers"
        rows={[
          {
            term: 'They’re told',
            text: 'Every shared document tells readers that views and reading time are recorded. Don’t use Tracked Links to watch people in ways they wouldn’t expect.',
          },
          {
            term: 'Their details',
            text: 'Use what you learn, such as a reader’s email address, only for the conversation you shared the document for.',
          },
          { term: 'Local laws', text: 'Follow the privacy laws that apply to you and to the people you share with.' },
        ]}
      />
      <InfoSection
        title="Links"
        rows={[
          { term: 'Who can open them', text: 'Anyone with a link can open it, unless you add a password, set an expiry or switch it off.' },
          { term: 'Downloads', text: 'Turning off downloads hides the button. It can’t stop screenshots or copies.' },
        ]}
      />
      <InfoSection
        title="The service"
        rows={[
          {
            term: 'As is',
            text: 'Tracked Links is free and provided as is, without any promise that it will always be available or free of mistakes. Keep your own copies of your documents.',
          },
          { term: 'The demo', text: 'Demo accounts hold fictional documents and are deleted after 24 hours.' },
          {
            term: 'Changes',
            text: 'Features, limits and these terms may change. The date at the top shows when they last did.',
          },
        ]}
      />
    </InfoLayout>
  );
}

/* 404 */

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
