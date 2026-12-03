import { Head, Link } from '@inertiajs/react';
import { LegalDoc } from '@/components/legal-doc';

export default function PrivacyPage() {
  return (
    <>
      <Head title="Privacy Policy">
        <meta
          head-key="description"
          name="description"
          content="How HireJudge collects, uses, shares, and protects information when you visit our website, start a free trial, or use our hiring workspace."
        />
      </Head>
      <LegalDoc
        doc="privacy"
        title="Privacy Policy"
        updated="September 7, 2026"
        updatedIso="2026-09-07"
        sections={[
          { id: 'who-this-policy-covers', label: '1. Who this Policy covers' },
          { id: 'information-we-collect', label: '2. Information we collect' },
          { id: 'how-we-use-information', label: '3. How we use information' },
          { id: 'ai-assisted-processing', label: '4. AI-assisted processing' },
          { id: 'how-we-share-information', label: '5. How we share information' },
          { id: 'retention', label: '6. Retention' },
          { id: 'security', label: '7. Security' },
          { id: 'your-choices-and-rights', label: '8. Your choices and rights' },
          { id: 'cookies', label: '9. Cookies' },
          { id: 'international-transfers', label: '10. International transfers' },
          { id: 'childrens-privacy', label: '11. Children’s privacy' },
          { id: 'changes-to-this-policy', label: '12. Changes to this Policy' },
          { id: 'contact', label: '13. Contact' },
        ]}
      >
        <p>
          This Privacy Policy explains how <strong>HireJudge</strong> (“HireJudge,”
          “we,” “us,” or “our”) collects, uses, shares, and protects information
          when you visit our website, start a free trial, or use our hiring
          workspace (the “Service”).
        </p>
        <p>
          By using HireJudge, you agree to this Policy. If you do not agree, please
          do not use the Service.
        </p>

        <h2 id="who-this-policy-covers"><a href="#who-this-policy-covers">1. Who this Policy covers</a></h2>
        <p>This Policy applies to:</p>
        <ul>
          <li>
            <strong>Customers and users</strong> — people who create HireJudge
            accounts, manage jobs, review applicants, or administer a workspace
          </li>
          <li>
            <strong>Website visitors</strong> — people who browse hirejudge.app or
            related marketing pages
          </li>
          <li>
            <strong>Candidates</strong> — people who apply through a customer’s
            careers page or whose resumes are uploaded into HireJudge by a customer
          </li>
        </ul>
        <p>
          When a company uses HireJudge to process candidate data, that company is
          typically the <strong>data controller</strong> for applicant
          information. HireJudge processes that information on the customer’s
          behalf to provide the Service.
        </p>

        <h2 id="information-we-collect"><a href="#information-we-collect">2. Information we collect</a></h2>

        <h3 id="account-and-workspace-information"><a href="#account-and-workspace-information">Account and workspace information</a></h3>
        <p>When you register or configure a workspace, we may collect:</p>
        <ul>
          <li>Name, email address, and password (or authentication credentials)</li>
          <li>Company name, branding, and workspace settings</li>
          <li>Team member invites, roles, and seat information</li>
          <li>Billing preference (monthly or yearly) and related payment metadata when you subscribe after a trial</li>
        </ul>

        <h3 id="hiring-and-candidate-information"><a href="#hiring-and-candidate-information">Hiring and candidate information</a></h3>
        <p>To run hiring workflows, customers may submit or we may process:</p>
        <ul>
          <li>Job postings, screening questions, and pipeline settings</li>
          <li>
            Applicant profiles, resumes/CVs (including PDFs), cover letters, and
            application answers
          </li>
          <li>
            AI-generated parse results and match scores (skills, experience,
            industry, seniority, and overall fit)
          </li>
          <li>
            Pipeline status (for example: received, shortlisted, interview,
            selected, hired, rejected)
          </li>
          <li>Interview schedules, notes, ratings, and feedback</li>
          <li>
            Email template content and messages sent through the Service (such as
            interview invites or offers)
          </li>
        </ul>

        <h3 id="usage-and-technical-information"><a href="#usage-and-technical-information">Usage and technical information</a></h3>
        <p>We may automatically collect:</p>
        <ul>
          <li>Device and browser type, IP address, and approximate location</li>
          <li>Pages viewed, features used, and timestamps</li>
          <li>Cookies or similar technologies needed for login, security, and basic analytics</li>
          <li>Log and diagnostic data to keep the Service reliable and secure</li>
        </ul>

        <h2 id="how-we-use-information"><a href="#how-we-use-information">3. How we use information</a></h2>
        <p>We use information to:</p>
        <ul>
          <li>Provide, operate, and improve the HireJudge workspace</li>
          <li>
            Parse resumes, generate match scores, and help teams manage
            applicants through the hiring pipeline
          </li>
          <li>Schedule interviews and support templated candidate outreach</li>
          <li>Authenticate users, manage trials/subscriptions, and provide support</li>
          <li>Monitor abuse, prevent fraud, and protect the security of the Service</li>
          <li>
            Communicate product updates, trial reminders, or billing notices
            related to your account
          </li>
          <li>Comply with legal obligations and enforce our Terms of Service</li>
        </ul>
        <p>
          <strong>We do not sell personal data.</strong> We do not use candidate
          resumes to train public AI models for unrelated products without a
          clear legal basis and appropriate controls.
        </p>

        <h2 id="ai-assisted-processing"><a href="#ai-assisted-processing">4. AI-assisted processing</a></h2>
        <p>
          HireJudge uses automated tools to extract structured information from
          resumes and to score applicants against open roles. These outputs are{' '}
          <strong>assistive signals for human review</strong>. They are not a
          guarantee of candidate quality, fairness, or legal compliance.
        </p>
        <p>
          Customers remain responsible for hiring decisions, for obtaining any
          rights needed to process candidate data, and for complying with
          employment and privacy laws that apply to their hiring process.
        </p>

        <h2 id="how-we-share-information"><a href="#how-we-share-information">5. How we share information</a></h2>
        <p>We may share information only as needed to run the Service, including:</p>
        <ul>
          <li>
            <strong>Within your workspace</strong> — with teammates you invite,
            according to their roles and permissions
          </li>
          <li>
            <strong>Service providers</strong> — vendors that help with hosting,
            email delivery, analytics, payment processing, or support, under
            confidentiality and data-processing terms
          </li>
          <li>
            <strong>Legal and safety</strong> — when required by law, or to
            protect HireJudge, our users, or others from harm, fraud, or abuse
          </li>
          <li>
            <strong>Business transfers</strong> — in connection with a merger,
            acquisition, or asset sale, with appropriate protections
          </li>
        </ul>
        <p>
          We do not share candidate data with other HireJudge customers for their
          independent recruiting use.
        </p>

        <h2 id="retention"><a href="#retention">6. Retention</a></h2>
        <p>
          We retain account and workspace data for as long as your account is
          active and as needed to provide the Service. Candidate and hiring
          records are retained according to customer settings and our operational
          needs, unless a longer period is required by law or dispute resolution.
        </p>
        <p>
          After a trial ends or an account is closed, we may delete or anonymize
          data within a reasonable period, except where we must keep limited
          records (for example, billing or security logs).
        </p>

        <h2 id="security"><a href="#security">7. Security</a></h2>
        <p>
          We use administrative, technical, and organizational measures designed
          to protect personal information—such as access controls, encrypted
          connections where appropriate, and monitoring for suspicious activity.
          No method of transmission or storage is completely secure, so we cannot
          guarantee absolute security.
        </p>
        <p>
          Customers should use strong passwords, limit team access to what is
          necessary, and avoid uploading data they are not authorized to process.
        </p>

        <h2 id="your-choices-and-rights"><a href="#your-choices-and-rights">8. Your choices and rights</a></h2>
        <p>Depending on where you live, you may have rights to:</p>
        <ul>
          <li>Access, correct, or delete personal information we hold about you</li>
          <li>Object to or restrict certain processing</li>
          <li>Request a copy of your data in a portable format</li>
          <li>Withdraw consent where processing is based on consent</li>
        </ul>
        <p>
          Account users can update many profile and workspace details directly in
          HireJudge. Candidates who applied through a customer should typically
          contact that company first, since the customer controls their
          application data. You may also email us and we will help route the
          request as appropriate.
        </p>

        <h2 id="cookies"><a href="#cookies">9. Cookies</a></h2>
        <p>
          We use cookies and similar technologies that are necessary for
          authentication, security, and remembering preferences. We may also use
          limited analytics cookies to understand how the marketing site and
          product are used. You can control cookies through your browser
          settings; disabling some cookies may affect login or product features.
        </p>

        <h2 id="international-transfers"><a href="#international-transfers">10. International transfers</a></h2>
        <p>
          HireJudge may process information on servers or with providers located
          outside your country. Where required, we use appropriate safeguards for
          cross-border transfers.
        </p>

        <h2 id="childrens-privacy"><a href="#childrens-privacy">11. Children’s privacy</a></h2>
        <p>
          HireJudge is built for business hiring teams and is not directed to
          children under 16. We do not knowingly collect personal information
          from children. If you believe a child has provided us data, contact us
          and we will take appropriate steps to delete it.
        </p>

        <h2 id="changes-to-this-policy"><a href="#changes-to-this-policy">12. Changes to this Policy</a></h2>
        <p>
          We may update this Privacy Policy from time to time. When we do, we
          will change the “Last updated” date above and, for material changes,
          provide additional notice where appropriate (for example, in-product or
          by email).
        </p>

        <h2 id="contact"><a href="#contact">13. Contact</a></h2>
        <p>
          Questions about privacy or this Policy:{' '}
          <a href="mailto:support@hirejudge.com?subject=HireJudge%20privacy">
            support@hirejudge.com
          </a>
          .
        </p>
        <p>
          For account, trial, or billing help,{' '}
          <Link href={route('login')}>sign in</Link> to your workspace and email
          us from the address on your account, or write{' '}
          <a href="mailto:support@hirejudge.com?subject=HireJudge%20account%20help">
            support@hirejudge.com
          </a>{' '}
          with your company name in the subject line so we can route the request
          quickly.
        </p>
        <p>
          New to HireJudge?{' '}
          <Link href={route('register')}>Start a free trial</Link> or return to
          the <Link href={route('home')}>homepage</Link>.
        </p>
      </LegalDoc>
    </>
  );
}
