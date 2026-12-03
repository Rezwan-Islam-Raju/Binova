import { Head, Link } from '@inertiajs/react';
import { LegalDoc } from '@/components/legal-doc';

export default function TermsPage() {
  return (
    <>
      <Head title="Terms of Service">
        <meta
          head-key="description"
          name="description"
          content="Terms of Service for HireJudge’s website, free trial, and hiring workspace—including accounts, subscriptions, AI-assisted matching, and acceptable use."
        />
      </Head>
      <LegalDoc
        doc="terms"
        title="Terms of Service"
        updated="September 15, 2026"
        updatedIso="2026-09-15"
        sections={[
          { id: 'the-service', label: '1. The Service' },
          { id: 'eligibility-and-accounts', label: '2. Eligibility and accounts' },
          { id: 'free-trial-and-subscriptions', label: '3. Free trial and subscriptions' },
          { id: 'your-content-and-candidate-data', label: '4. Your content and candidate data' },
          { id: 'ai-assisted-matching', label: '5. AI-assisted matching' },
          { id: 'acceptable-use', label: '6. Acceptable use' },
          { id: 'privacy', label: '7. Privacy' },
          { id: 'intellectual-property', label: '8. Intellectual property' },
          { id: 'third-party-services', label: '9. Third-party services' },
          { id: 'disclaimers', label: '10. Disclaimers' },
          { id: 'limitation-of-liability', label: '11. Limitation of liability' },
          { id: 'indemnification', label: '12. Indemnification' },
          { id: 'suspension-and-termination', label: '13. Suspension and termination' },
          { id: 'changes-to-these-terms', label: '14. Changes to these Terms' },
          { id: 'contact', label: '15. Contact' },
        ]}
      >
        <p>
          These Terms of Service (“Terms”) govern your access to and use of{' '}
          <strong>HireJudge</strong> (“HireJudge,” “we,” “us,” or “our”), including
          our website, free trial, and hiring workspace (the “Service”).
        </p>
        <p>
          By creating an account, starting a trial, or using the Service, you
          agree to these Terms. If you do not agree, do not use HireJudge.
        </p>

        <h2 id="the-service"><a href="#the-service">1. The Service</a></h2>
        <p>
          HireJudge is a hiring workspace that helps teams publish jobs, collect
          applications, score applicants with AI-assisted matching, manage a
          hiring pipeline, schedule interviews, and send templated outreach.
        </p>
        <p>
          We may improve, change, or discontinue features over time. Where a
          change materially reduces core paid functionality, we will provide
          reasonable notice when practical.
        </p>

        <h2 id="eligibility-and-accounts"><a href="#eligibility-and-accounts">2. Eligibility and accounts</a></h2>
        <p>
          You must be able to form a binding contract and use HireJudge only for
          lawful business hiring purposes. You are responsible for:
        </p>
        <ul>
          <li>Providing accurate account and company information</li>
          <li>Keeping login credentials secure</li>
          <li>All activity under your workspace and invited team seats</li>
          <li>
            Ensuring teammates comply with these Terms and your internal
            policies
          </li>
        </ul>
        <p>
          Notify us promptly if you suspect unauthorized access to your account.
        </p>

        <h2 id="free-trial-and-subscriptions"><a href="#free-trial-and-subscriptions">3. Free trial and subscriptions</a></h2>
        <p>
          New workspaces may start with a <strong>14-day free trial</strong>{' '}
          that includes the product features available in the trial. After the
          trial, continued use requires a paid plan, paid{' '}
          <strong>monthly</strong> or <strong>yearly</strong> in USD, as shown
          on our pricing page. Payments are processed by SSLCommerz. We do not
          see or store your card details.
        </p>
        <ul>
          <li>
            Trial access may end automatically if you do not subscribe before
            the trial expires
          </li>
          <li>
            Paid plans do not renew automatically. You pay for each period
            separately, and we email the account owner before a period ends
          </li>
          <li>
            If you pay before your current period ends, the new period starts
            when the current one finishes
          </li>
          <li>
            Payment pages may show the amount converted into Bangladeshi Taka
            (BDT); your bank or card issuer may apply its own exchange rate or
            fees
          </li>
          <li>
            Prices and plan details may change; changes apply to future
            purchases
          </li>
          <li>
            Taxes may apply depending on your location and payment provider
          </li>
        </ul>
        <h3 id="refunds"><a href="#refunds">Refunds</a></h3>
        <p>
          Unless required by law, fees are generally non-refundable once a paid
          period has started. If you were charged twice, charged for a payment
          that did not activate your plan, or otherwise charged in error,
          contact support within 14 days. After we confirm the error, we refund
          the amount to the original payment method. Refund timing depends on
          SSLCommerz and your bank.
        </p>

        <h2 id="your-content-and-candidate-data"><a href="#your-content-and-candidate-data">4. Your content and candidate data</a></h2>
        <p>
          You retain ownership of content you submit to HireJudge, including job
          posts, notes, templates, and candidate materials you upload or collect
          (“Customer Content”).
        </p>
        <p>
          You grant HireJudge a limited license to host, process, display, and
          transmit Customer Content solely to provide and improve the Service
          for your workspace.
        </p>
        <p>You represent that you have the rights and legal basis needed to:</p>
        <ul>
          <li>Upload resumes and candidate information</li>
          <li>Process applicant data in your hiring workflow</li>
          <li>
            Invite teammates and share candidate information within your
            organization as permitted by law
          </li>
        </ul>
        <p>
          Do not upload content you are not authorized to process, or content
          that is unlawful, harmful, or infringing.
        </p>

        <h2 id="ai-assisted-matching"><a href="#ai-assisted-matching">5. AI-assisted matching</a></h2>
        <p>
          HireJudge may parse resumes and generate match scores and structured
          profiles. These outputs are <strong>assistive tools for human
          review</strong>. They are not guarantees of candidate quality,
          fairness, or legal compliance.
        </p>
        <p>
          Your team remains responsible for hiring decisions, screening
          criteria, and compliance with employment and privacy laws that apply
          to your process.
        </p>

        <h2 id="acceptable-use"><a href="#acceptable-use">6. Acceptable use</a></h2>
        <p>You agree not to:</p>
        <ul>
          <li>Misuse the Service or attempt unauthorized access</li>
          <li>Interfere with security, availability, or other customers</li>
          <li>
            Use HireJudge to spam candidates or send unlawful communications
          </li>
          <li>
            Reverse engineer, scrape, or abuse the Service beyond permitted use
          </li>
          <li>
            Resell or provide the Service to third parties except as expressly
            allowed
          </li>
        </ul>
        <p>
          We may suspend or terminate access that violates these Terms or risks
          harm to HireJudge, users, or candidates.
        </p>

        <h2 id="privacy"><a href="#privacy">7. Privacy</a></h2>
        <p>
          Our collection and use of personal information is described in our{' '}
          <Link href={route('privacy')}>Privacy Policy</Link>. By using the
          Service, you also acknowledge that policy.
        </p>

        <h2 id="intellectual-property"><a href="#intellectual-property">8. Intellectual property</a></h2>
        <p>
          HireJudge, including its software, design, branding, and documentation,
          is owned by us or our licensors. These Terms do not transfer ownership
          of HireJudge IP to you. You may not copy, modify, or create derivative
          works of the Service except as allowed by law or written permission.
        </p>

        <h2 id="third-party-services"><a href="#third-party-services">9. Third-party services</a></h2>
        <p>
          The Service may rely on third-party providers (for example hosting,
          email delivery, or payments). Your use of those services may also be
          subject to their terms. We are not responsible for third-party
          services we do not control.
        </p>

        <h2 id="disclaimers"><a href="#disclaimers">10. Disclaimers</a></h2>
        <p>
          The Service is provided <strong>“as is”</strong> and{' '}
          <strong>“as available.”</strong> To the fullest extent permitted by
          law, we disclaim warranties of merchantability, fitness for a
          particular purpose, and non-infringement.
        </p>
        <p>
          We do not warrant that the Service will be uninterrupted, error-free,
          or that AI outputs will be complete or accurate.
        </p>

        <h2 id="limitation-of-liability"><a href="#limitation-of-liability">11. Limitation of liability</a></h2>
        <p>
          To the fullest extent permitted by law, HireJudge and its affiliates
          will not be liable for indirect, incidental, special, consequential,
          or punitive damages, or for lost profits, revenue, data, or goodwill.
        </p>
        <p>
          Our aggregate liability arising out of these Terms or the Service will
          not exceed the amounts you paid to HireJudge for the Service in the
          twelve (12) months before the claim (or, if you are on a free trial
          only, fifty US dollars (USD $50)).
        </p>

        <h2 id="indemnification"><a href="#indemnification">12. Indemnification</a></h2>
        <p>
          You will defend and indemnify HireJudge against claims arising from your
          Customer Content, your hiring practices, your misuse of the Service,
          or your violation of these Terms or applicable law, except to the
          extent caused by our willful misconduct.
        </p>

        <h2 id="suspension-and-termination"><a href="#suspension-and-termination">13. Suspension and termination</a></h2>
        <p>
          You may stop using HireJudge at any time. We may suspend or terminate
          access for Terms violations, non-payment, legal risk, or to protect
          the Service. Upon termination, your right to use the Service ends.
          Provisions that should survive (including ownership, disclaimers,
          liability limits, and indemnity) will survive.
        </p>

        <h2 id="changes-to-these-terms"><a href="#changes-to-these-terms">14. Changes to these Terms</a></h2>
        <p>
          We may update these Terms from time to time. We will change the “Last
          updated” date and, for material changes, provide additional notice
          where appropriate. Continued use after changes become effective means
          you accept the updated Terms.
        </p>

        <h2 id="contact"><a href="#contact">15. Contact</a></h2>
        <p>
          Questions about these Terms:{' '}
          <a href="mailto:support@hirejudge.com?subject=HireJudge%20terms">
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
          with your company name in the subject line.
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
