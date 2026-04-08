import type { Metadata } from 'next'
import { MinimalNav } from '@/components/layout/MinimalNav'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Saut Privacy Policy. Learn how we collect, use, and protect your data when you use the Saut platform.',
  alternates: { canonical: 'https://saut.app/privacy' },
}

const h2 = 'text-[22px] font-semibold text-text mt-12 mb-4'
const h3 = 'text-[17px] font-semibold text-text mt-8 mb-3'
const p = 'text-[15px] leading-[1.85] text-text-secondary'

export default function PrivacyPage() {
  return (
    <div className="bg-bg min-h-screen">
      <MinimalNav />
      <main className="mx-auto max-w-[720px] px-5 pt-12 pb-32">
        <h1 className="text-[32px] font-bold text-text">Privacy Policy</h1>
        <p className="text-[13px] text-text-secondary mt-2 mb-10">Effective date: February 23, 2026</p>

        <div className={`${p} space-y-5`}>
          <p>
            Saut Technologies Ltd. (&ldquo;Saut,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) is committed to protecting your privacy. This Privacy Policy describes how we collect, use, disclose, and safeguard your information when you access or use the Saut platform, including the website at saut.app, its subdomains, APIs, and all related services (the &ldquo;Service&rdquo;).
          </p>
          <p>
            By using the Service, you consent to the data practices described in this Privacy Policy. If you do not agree, please do not access or use the Service. This Policy should be read in conjunction with our <Link href="/terms" className="text-accent underline underline-offset-2">Terms of Service</Link> and <Link href="/cookies" className="text-accent underline underline-offset-2">Cookie Policy</Link>.
          </p>
        </div>

        <h2 className={h2}>1. Information We Collect</h2>

        <h3 className={h3}>1.1 Information You Provide Directly</h3>
        <div className={`${p} space-y-4`}>
          <p><strong className="text-text">Account Information.</strong> When you create a Saut account, we collect your name, email address, and profile information through our identity provider, Clerk. If you sign in via OAuth (Google, GitHub, Microsoft), we receive the profile information authorized by you on that platform.</p>
          <p><strong className="text-text">User Content.</strong> Polls you create, votes you cast, search queries you perform, and any other content you submit to the Service.</p>
          <p><strong className="text-text">Communications.</strong> When you contact us for support, provide feedback, or communicate with us by email, we collect the content of those communications along with associated metadata (timestamps, subject lines).</p>
          <p><strong className="text-text">Payment Information.</strong> If you subscribe to a paid plan, payment information (credit card number, billing address) is collected and processed by our third-party payment processor (Stripe). Saut does not store full payment card details on its servers.</p>
        </div>

        <h3 className={h3}>1.2 Information Collected Automatically</h3>
        <div className={`${p} space-y-4`}>
          <p><strong className="text-text">Usage Data.</strong> We automatically collect information about your interactions with the Service, including pages viewed, features accessed, polls created or voted on, time spent on pages, click patterns, and navigation paths.</p>
          <p><strong className="text-text">Device and Connection Information.</strong> We collect your browser type and version, operating system, device type, screen resolution, IP address, referring URL, and general geographic location (derived from IP address, typically at the city or region level).</p>
          <p><strong className="text-text">Cookies and Similar Technologies.</strong> We use essential cookies for authentication and session management. We may use analytics cookies to understand how the Service is used. See our <Link href="/cookies" className="text-accent underline underline-offset-2">Cookie Policy</Link> for full details.</p>
        </div>

        <h3 className={h3}>1.3 Publicly Available Social Data</h3>
        <div className={`${p} space-y-4`}>
          <p>
            The core function of Saut is to aggregate and analyze publicly available content from social media platforms and other public sources, including X (formerly Twitter), Reddit, Hacker News, YouTube comments, and public forums. This data includes:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Public post text, comments, and replies</li>
            <li>Publicly displayed usernames, handles, and profile identifiers</li>
            <li>Public engagement metrics (likes, upvotes, shares, reply counts)</li>
            <li>Post timestamps and platform metadata</li>
          </ul>
          <p>
            We do not access or collect private messages, direct messages, non-public posts, or any content behind privacy settings or login walls. We process only content that the original author voluntarily made available to the general public on their platform of choice.
          </p>
        </div>

        <h2 className={h2}>2. How We Use Your Information</h2>
        <div className={`${p} space-y-4`}>
          <p>We use the information we collect for the following purposes:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">Providing the Service:</strong> To operate, maintain, and deliver the features and functionality of Saut, including sentiment analysis, velocity tracking, AI-generated insights, alerts, and dashboards</li>
            <li><strong className="text-text">Authentication and Security:</strong> To verify your identity, protect your account, and detect and prevent fraud, unauthorized access, and other security incidents</li>
            <li><strong className="text-text">Personalization:</strong> To tailor your experience, including displaying relevant polls, adjusting content recommendations, and remembering your preferences</li>
            <li><strong className="text-text">Analytics and Improvement:</strong> To understand how users interact with the Service, identify usage trends, diagnose technical problems, and improve the platform</li>
            <li><strong className="text-text">Communication:</strong> To send you account-related notifications (security alerts, billing confirmations, policy updates). We do not send unsolicited marketing emails without your consent</li>
            <li><strong className="text-text">AI Processing:</strong> To train, evaluate, and improve our sentiment classification models, natural language processing systems, and AI-generated insight capabilities using aggregated and anonymized data</li>
            <li><strong className="text-text">Legal Compliance:</strong> To comply with applicable laws, regulations, legal processes, or enforceable governmental requests</li>
          </ul>
        </div>

        <h2 className={h2}>3. Legal Bases for Processing (GDPR)</h2>
        <div className={`${p} space-y-4`}>
          <p>If you are in the European Economic Area (EEA), United Kingdom, or Switzerland, we process your personal data on the following legal bases under the EU General Data Protection Regulation (GDPR) and the UK General Data Protection Regulation (UK GDPR):</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">Contract Performance (Art. 6(1)(b)):</strong> Processing necessary to provide you with the Service as described in our Terms of Service (account management, core functionality)</li>
            <li><strong className="text-text">Legitimate Interests (Art. 6(1)(f)):</strong> Processing necessary for our legitimate interests, including platform security, fraud prevention, analytics, and product improvement, provided such interests are not overridden by your data protection rights. We conduct balancing tests for each legitimate interest processing activity</li>
            <li><strong className="text-text">Consent (Art. 6(1)(a)):</strong> Where you have given explicit consent to specific processing activities (e.g., marketing communications, optional analytics cookies). You may withdraw consent at any time without affecting the lawfulness of processing based on consent before its withdrawal</li>
            <li><strong className="text-text">Legal Obligation (Art. 6(1)(c)):</strong> Processing necessary to comply with a legal obligation to which Saut is subject</li>
          </ul>
        </div>

        <h2 className={h2}>4. Automated Decision-Making and Profiling</h2>
        <div className={`${p} space-y-4`}>
          <p>
            Saut uses automated systems, including artificial intelligence and machine learning models, to process publicly available social data for sentiment classification, topic categorization, stance detection, and trend analysis. These automated processes are applied to public content — not to individual user profiles — and do not produce legal or similarly significant effects on individuals.
          </p>
          <p>
            We do not use automated decision-making (as defined under GDPR Article 22) to make decisions based solely on automated processing that produce legal effects or similarly significant effects concerning you. If we ever introduce such features, we will provide you with meaningful information about the logic involved, the significance, and the envisaged consequences, as well as the right to obtain human intervention, express your point of view, and contest the decision.
          </p>
        </div>

        <h2 className={h2}>5. Data Sharing and Disclosure</h2>
        <div className={`${p} space-y-4`}>
          <p>
            Saut does not sell, rent, or trade your personal information. We may share information in the following circumstances:
          </p>
          <p><strong className="text-text">Service Providers (Sub-processors).</strong> We engage third-party companies and individuals to perform services on our behalf. These providers are contractually obligated to use your information only as necessary to provide services to us and are bound by data processing agreements that include confidentiality and security obligations. Our current sub-processors include:</p>
          <ul className="list-disc pl-6 space-y-2 mt-2 mb-4">
            <li><strong className="text-text">Clerk</strong> — Authentication and identity management (United States)</li>
            <li><strong className="text-text">Vercel</strong> — Application hosting and edge compute (United States, global edge network)</li>
            <li><strong className="text-text">Supabase</strong> — Database hosting and storage (United States)</li>
            <li><strong className="text-text">Stripe</strong> — Payment processing (United States)</li>
            <li><strong className="text-text">OpenAI</strong> — AI/ML processing for sentiment analysis and insight generation (United States)</li>
          </ul>
          <p>
            We maintain an up-to-date list of sub-processors, and enterprise customers may subscribe to receive notifications of changes. You may request the current sub-processor list at <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>.
          </p>
          <p><strong className="text-text">Enterprise Workspaces.</strong> If you are part of an enterprise organization on Saut, certain usage data and activity within the workspace may be visible to your organization&apos;s administrator. Administrators may have access to aggregate analytics for their workspace. Individual voting data is never exposed to other users.</p>
          <p><strong className="text-text">Legal Requirements.</strong> We may disclose your information if we are required to do so by law, regulation, legal process, or governmental request, or if we believe in good faith that disclosure is necessary to (a) comply with a legal obligation, (b) protect and defend the rights or property of Saut, (c) prevent or investigate possible wrongdoing in connection with the Service, (d) protect the personal safety of users of the Service or the public, or (e) protect against legal liability.</p>
          <p><strong className="text-text">Business Transfers.</strong> In connection with a merger, acquisition, reorganization, or sale of assets, your information may be transferred to the acquiring entity. We will provide notice before your information becomes subject to a different privacy policy.</p>
          <p><strong className="text-text">Aggregated and Anonymized Data.</strong> We may share aggregated or de-identified information that cannot reasonably be used to identify you for research, analytics, or other purposes.</p>
        </div>

        <h2 className={h2}>6. Data Retention</h2>
        <div className={`${p} space-y-4`}>
          <p>We retain your information for as long as necessary to provide the Service, comply with our legal obligations, resolve disputes, and enforce our agreements. Specific retention periods include:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">Account Data:</strong> Retained for the duration of your active account plus 30 days following deletion to allow for account recovery. After this period, account data is permanently deleted or anonymized</li>
            <li><strong className="text-text">Usage Logs:</strong> Retained for up to 24 months for analytics and security purposes, then aggregated or deleted</li>
            <li><strong className="text-text">Public Social Data:</strong> Retained in accordance with the source platform&apos;s terms and applicable law. Content that has been deleted from the original platform is removed from Saut within a reasonable timeframe</li>
            <li><strong className="text-text">Aggregated Analytics:</strong> Anonymized, aggregated data may be retained indefinitely as it cannot be linked to any individual</li>
            <li><strong className="text-text">Legal and Compliance Records:</strong> Retained as required by applicable law, which may extend beyond the periods above</li>
          </ul>
        </div>

        <h2 className={h2}>7. Data Security</h2>
        <div className={`${p} space-y-4`}>
          <p>We implement and maintain reasonable administrative, technical, and physical safeguards designed to protect the confidentiality, integrity, and availability of your information. These measures include:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Encryption of data in transit using TLS 1.3 for all connections</li>
            <li>Encryption of data at rest using AES-256</li>
            <li>Authentication via Clerk with support for multi-factor authentication (MFA) and enterprise SSO</li>
            <li>Row-level security (RLS) in our database ensuring workspace isolation for enterprise customers</li>
            <li>Regular security audits and automated vulnerability scanning</li>
            <li>Access controls limiting employee access to personal data on a need-to-know basis</li>
            <li>Incident response procedures for detecting, reporting, and addressing security breaches</li>
          </ul>
          <p>
            While we strive to use commercially acceptable means to protect your personal data, no method of transmission over the Internet or method of electronic storage is 100% secure. We cannot guarantee absolute security. For more information, see our <Link href="/security" className="text-accent underline underline-offset-2">Security page</Link>.
          </p>
        </div>

        <h2 className={h2}>8. Your Rights and Choices</h2>
        <div className={`${p} space-y-4`}>
          <p>
            Depending on your location and applicable law, you may have the following rights regarding your personal data:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">Right of Access:</strong> Request a copy of the personal data we hold about you</li>
            <li><strong className="text-text">Right to Rectification:</strong> Request correction of inaccurate or incomplete personal data</li>
            <li><strong className="text-text">Right to Erasure:</strong> Request deletion of your personal data (subject to certain exceptions required by law)</li>
            <li><strong className="text-text">Right to Restriction:</strong> Request restriction of processing of your personal data under certain circumstances</li>
            <li><strong className="text-text">Right to Data Portability:</strong> Request transfer of your personal data to another service in a structured, commonly used, machine-readable format</li>
            <li><strong className="text-text">Right to Object:</strong> Object to processing based on legitimate interests or for direct marketing purposes</li>
            <li><strong className="text-text">Right to Withdraw Consent:</strong> Where processing is based on consent, withdraw that consent at any time without affecting the lawfulness of processing based on consent before its withdrawal</li>
            <li><strong className="text-text">Right Not to Be Subject to Automated Decision-Making:</strong> Right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects or similarly significant effects concerning you</li>
            <li><strong className="text-text">Right to Lodge a Complaint:</strong> Lodge a complaint with a supervisory authority in your jurisdiction. For the EU, a list of supervisory authorities is available at <a href="https://edpb.europa.eu/about-edpb/about-edpb/members_en" className="text-accent" target="_blank" rel="noopener noreferrer">edpb.europa.eu</a>. For the UK, you may contact the Information Commissioner&apos;s Office (ICO) at <a href="https://ico.org.uk" className="text-accent" target="_blank" rel="noopener noreferrer">ico.org.uk</a></li>
          </ul>
          <p>
            To exercise any of these rights, contact us at <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>. We will respond to your request within 30 days (or sooner if required by applicable law). We may request verification of your identity before processing your request. We will not charge a fee for processing your request unless the request is manifestly unfounded or excessive.
          </p>
        </div>

        <h3 className={h3}>8.1 California Privacy Rights (CCPA/CPRA)</h3>
        <div className={`${p} space-y-4`}>
          <p>
            If you are a California resident, the California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA) provide you with specific rights regarding your personal information. In the preceding 12 months, we have collected the categories of personal information described in Section 1. We do not sell or share personal information as defined under the CCPA/CPRA. We do not use or disclose sensitive personal information for purposes other than those permitted under the CPRA.
          </p>
          <p>California residents have the right to:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Know what personal information is collected, used, shared, or sold</li>
            <li>Delete personal information held by us and by extension our service providers</li>
            <li>Correct inaccurate personal information</li>
            <li>Opt out of the sale or sharing of personal information (we do not sell or share personal information)</li>
            <li>Limit the use of sensitive personal information</li>
            <li>Non-discrimination for exercising their privacy rights</li>
          </ul>
          <p>
            To exercise your rights, contact us at <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>. We will not discriminate against you for exercising your CCPA/CPRA rights.
          </p>
        </div>

        <h3 className={h3}>8.2 Additional U.S. State Privacy Rights</h3>
        <div className={`${p} space-y-4`}>
          <p>
            Residents of Virginia (VCDPA), Colorado (CPA), Connecticut (CTDPA), Utah (UCPA), Oregon (OCPA), Texas (TDPSA), Montana (MCDPA), and other states with comprehensive privacy legislation may have additional rights, including the right to access, correct, delete, and obtain a copy of personal data, as well as the right to opt out of targeted advertising, the sale of personal data, and profiling in furtherance of decisions that produce legal or similarly significant effects. To exercise these rights, contact us at <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>.
          </p>
          <p>
            If we deny your request, you may appeal the decision by contacting us at the same email address. We will respond to your appeal within the timeframe required by applicable state law.
          </p>
        </div>

        <h2 className={h2}>9. Do Not Track Signals</h2>
        <div className={`${p} space-y-4`}>
          <p>
            Some web browsers transmit &ldquo;Do Not Track&rdquo; (DNT) signals to the websites and other online services you visit. There is currently no universally accepted standard for how to respond to DNT signals. At this time, we do not respond to DNT signals. However, we do not engage in cross-site tracking of our users. When a Global Privacy Control (GPC) signal is detected, we treat it as a valid opt-out request for the sale or sharing of personal information under applicable state laws.
          </p>
        </div>

        <h2 className={h2}>10. Cookies and Tracking Technologies</h2>
        <div className={`${p} space-y-4`}>
          <p>We use the following categories of cookies:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">Strictly Necessary Cookies:</strong> Required for the Service to function (authentication sessions, CSRF protection, load balancing). These cannot be disabled</li>
            <li><strong className="text-text">Analytics Cookies:</strong> Help us understand how users interact with the Service so we can improve it. These collect aggregated, anonymous usage data</li>
          </ul>
          <p>
            We do not use advertising cookies or third-party tracking pixels. For full details on the specific cookies we use, their purposes, and how to manage them, please see our <Link href="/cookies" className="text-accent underline underline-offset-2">Cookie Policy</Link>. You can also control cookies through your browser settings, but disabling strictly necessary cookies may impair the functionality of the Service.
          </p>
        </div>

        <h2 className={h2}>11. International Data Transfers</h2>
        <div className={`${p} space-y-4`}>
          <p>
            Saut operates globally and your information may be transferred to and processed in countries other than your country of residence, including the United States, where data protection laws may differ from those of your jurisdiction. Where we transfer personal data outside the EEA, UK, or Switzerland, we implement appropriate safeguards, including:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Standard Contractual Clauses (SCCs) approved by the European Commission (Decision 2021/914)</li>
            <li>The UK International Data Transfer Addendum to the EU SCCs</li>
            <li>Adequacy decisions of the relevant authority where applicable</li>
            <li>The EU-U.S. Data Privacy Framework where certified by the receiving party</li>
          </ul>
          <p>
            You may request a copy of the relevant transfer safeguards by contacting <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>.
          </p>
        </div>

        <h2 className={h2}>12. Children&apos;s Privacy</h2>
        <div className={`${p} space-y-4`}>
          <p>
            The Service is not directed at individuals under the age of 16. We do not knowingly collect personal information from children under 16. If we learn that we have inadvertently collected personal information from a child under 16, we will take steps to delete such information promptly. If you believe that a child under 16 has provided us with personal information, please contact us at <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>.
          </p>
        </div>

        <h2 className={h2}>13. Third-Party Links and Services</h2>
        <div className={`${p} space-y-4`}>
          <p>
            The Service may contain links to third-party websites, services, or platforms that are not operated or controlled by Saut. This Privacy Policy does not apply to third-party services. We are not responsible for the content, privacy policies, or practices of any third-party services. We encourage you to review the privacy policies of any third-party services you access through the Service.
          </p>
        </div>

        <h2 className={h2}>14. Changes to This Privacy Policy</h2>
        <div className={`${p} space-y-4`}>
          <p>
            We may update this Privacy Policy from time to time. We will notify you of material changes by posting the updated Privacy Policy on this page and updating the &ldquo;Effective date&rdquo; above. For material changes that reduce your rights or expand our use of your data, we will provide at least 30 days&apos; notice via email or a prominent notice on the Service before the changes take effect. Your continued use of the Service after the effective date of the revised Privacy Policy constitutes your acceptance of the changes.
          </p>
        </div>

        <h2 className={h2}>15. Contact Information</h2>
        <div className={`${p} space-y-4 mb-4`}>
          <p>If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:</p>
          <ul className="list-none space-y-1">
            <li>Email: <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a></li>
            <li>Website: <a href="https://saut.app" className="text-accent">saut.app</a></li>
          </ul>
          <p>
            For data protection inquiries from the EEA, UK, or Switzerland, you may also contact our Data Protection Officer at <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>.
          </p>
          <p>
            If you are not satisfied with our response, you have the right to lodge a complaint with the relevant supervisory authority in your jurisdiction.
          </p>
        </div>
      </main>
    </div>
  )
}
