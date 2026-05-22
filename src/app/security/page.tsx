import type { Metadata } from 'next'
import { MinimalNav } from '@/components/layout/MinimalNav'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Security',
  description: 'How Saut protects your data. Infrastructure security, encryption, access controls, compliance, and responsible disclosure.',
  alternates: { canonical: 'https://www.saut.app/security' },
}

const h2 = 'text-[22px] font-semibold text-text mt-12 mb-4'
const h3 = 'text-[17px] font-semibold text-text mt-8 mb-3'
const p = 'text-[15px] leading-[1.85] text-text-secondary'

export default function SecurityPage() {
  return (
    <div className="bg-bg min-h-screen">
      <MinimalNav />
      <main className="mx-auto max-w-[720px] px-5 pt-12 pb-32">
        <h1 className="text-[32px] font-bold text-text">Security</h1>
        <p className="text-[13px] text-text-secondary mt-2 mb-10">How we protect your data</p>

        <div className={`${p} space-y-5`}>
          <p>
            Security is foundational to everything we build at Saut. We handle sensitive sentiment data
            for enterprises, governments, and financial institutions. Every system, process, and decision
            is designed with data protection at its core.
          </p>
        </div>

        <h2 className={h2}>Infrastructure</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>Hosted on Vercel (compute) and Supabase (database) with enterprise-grade infrastructure</li>
            <li>All data encrypted in transit using TLS 1.3 and at rest using AES-256</li>
            <li>Automatic daily database backups with point-in-time recovery</li>
            <li>Edge network with DDoS protection and Web Application Firewall (WAF)</li>
            <li>Automatic failover and multi-region redundancy</li>
            <li>Infrastructure-as-code with reproducible, auditable deployments</li>
          </ul>
        </div>

        <h2 className={h2}>Authentication and Access Control</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>Powered by Clerk with enterprise Single Sign-On (SSO) support</li>
            <li>Multi-factor authentication (MFA) available for all accounts</li>
            <li>OAuth 2.0 integration with Google, GitHub, and Microsoft identity providers</li>
            <li>Automatic session expiration and rotation</li>
            <li>Organization-level role-based access controls (RBAC) for enterprise plans</li>
            <li>Principle of least privilege applied to all internal systems access</li>
          </ul>
        </div>

        <h2 className={h2}>API Security</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>Scoped API keys with granular, per-resource permissions</li>
            <li>Rate limiting and throttling to prevent abuse</li>
            <li>Request signing and validation for webhook deliveries</li>
            <li>Comprehensive audit logs for all API access</li>
            <li>Separate production and staging environments with isolated credentials</li>
          </ul>
        </div>

        <h2 className={h2}>Data Handling</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>Saut only processes publicly available social media data</li>
            <li>No private messages, DMs, or non-public content is ever accessed or stored</li>
            <li>Enterprise workspace data is isolated with row-level security (RLS) at the database layer</li>
            <li>Data retention policies configurable per enterprise plan</li>
            <li>Full data export and account deletion available on request</li>
            <li>Individual voting data is never exposed to other users or workspace administrators</li>
          </ul>
        </div>

        <h2 className={h2}>Data Processing Locations</h2>
        <div className={`${p} space-y-4`}>
          <p>Saut processes and stores data using the following infrastructure providers:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">Application Hosting:</strong> Vercel — primary compute in the United States (US-East) with global edge distribution</li>
            <li><strong className="text-text">Database:</strong> Supabase — United States (US-East). All customer data, including poll data, votes, and workspace configurations, is stored in Supabase-managed PostgreSQL databases</li>
            <li><strong className="text-text">Authentication:</strong> Clerk — United States. Identity and session data processed by Clerk&apos;s infrastructure</li>
            <li><strong className="text-text">AI Processing:</strong> OpenAI — United States. Public social data is sent to OpenAI for sentiment classification and insight generation; no user account data is shared with OpenAI</li>
          </ul>
          <p>
            Enterprise customers requiring data residency in specific regions should contact us to discuss available options. For details on international data transfers and safeguards, see our <Link href="/privacy" className="text-accent underline underline-offset-2">Privacy Policy</Link>.
          </p>
        </div>

        <h2 className={h2}>Employee Security</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>Background checks conducted on all employees and contractors with access to production systems or customer data</li>
            <li>Security awareness training required upon onboarding and annually thereafter</li>
            <li>All employee devices require full-disk encryption and screen lock policies</li>
            <li>Access to production environments is restricted, time-limited, and logged</li>
            <li>Mandatory multi-factor authentication for all internal tools and systems</li>
            <li>Immediate access revocation upon employee offboarding</li>
          </ul>
        </div>

        <h2 className={h2}>Vendor Security Management</h2>
        <div className={`${p} space-y-4`}>
          <p>
            We evaluate the security posture of all third-party vendors before integration and on an ongoing basis. Our vendor assessment process includes:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Review of SOC 2 Type II reports, ISO 27001 certifications, or equivalent compliance evidence</li>
            <li>Data processing agreements (DPAs) with all vendors that process personal data</li>
            <li>Assessment of data encryption, access controls, and incident response capabilities</li>
            <li>Regular review of vendor security practices (at least annually)</li>
            <li>Contractual obligations for prompt notification of security incidents</li>
          </ul>
        </div>

        <h2 className={h2}>Monitoring and Incident Response</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>24/7 uptime monitoring with sub-minute alerting</li>
            <li>Anomaly detection on API usage patterns and authentication attempts</li>
            <li>Automated dependency auditing for supply chain security</li>
            <li>Automated vulnerability scanning on every deployment</li>
            <li>Documented incident response plan with defined severity levels and escalation paths</li>
            <li>Post-incident reviews and root-cause analysis for all security events</li>
          </ul>
        </div>

        <h2 className={h2}>Business Continuity and Disaster Recovery</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>Automated daily database backups retained for 30 days, with point-in-time recovery</li>
            <li>Multi-region infrastructure with automatic failover to minimize downtime</li>
            <li>Defined Recovery Point Objective (RPO) and Recovery Time Objective (RTO) targets</li>
            <li>Disaster recovery procedures tested periodically</li>
            <li>Version-controlled infrastructure-as-code enabling rapid environment reconstruction</li>
            <li>Status page available at <a href="https://status.saut.app" className="text-accent" target="_blank" rel="noopener noreferrer">status.saut.app</a> for real-time service health</li>
          </ul>
        </div>

        <h2 className={h2}>Penetration Testing and Audits</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>Regular third-party penetration testing of application and infrastructure</li>
            <li>Automated static application security testing (SAST) integrated into the CI/CD pipeline</li>
            <li>Dependency vulnerability scanning with automated alerts for critical and high severity CVEs</li>
            <li>Code reviews required for all changes to production code, with security-focused review for sensitive areas</li>
            <li>Findings from security assessments are tracked, prioritized, and remediated on defined timelines</li>
          </ul>
        </div>

        <h2 className={h2}>Compliance</h2>
        <div className={`${p} space-y-4`}>
          <p>Saut is committed to meeting the compliance requirements of our enterprise customers:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-text">GDPR:</strong> Compliant with the EU General Data Protection Regulation and UK GDPR. Data Processing Addenda available for enterprise customers</li>
            <li><strong className="text-text">CCPA/CPRA:</strong> Compliant with the California Consumer Privacy Act and California Privacy Rights Act</li>
            <li><strong className="text-text">SOC 2 Type II:</strong> Audit in progress — estimated completion Q3 2026</li>
          </ul>
          <p>
            Enterprise customers requiring specific compliance documentation or attestations should contact <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>.
          </p>
        </div>

        <h2 className={h2}>Responsible Disclosure</h2>
        <div className={`${p} space-y-4 mb-4`}>
          <p>
            If you discover a security vulnerability in Saut, we ask that you report it responsibly. Please
            send details to <a href="mailto:support@saut.app" className="text-accent">support@saut.app</a>.
            We take all reports seriously and will:
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Acknowledge receipt within 24 hours</li>
            <li>Provide an initial assessment within 48 hours</li>
            <li>Keep you informed of remediation progress</li>
            <li>Credit you in our security acknowledgments (if desired)</li>
          </ul>
          <p>
            We will not take legal action against security researchers who act in good faith and follow responsible disclosure practices. We ask that you do not access or modify other users&apos; data, disrupt the Service, or publicly disclose the vulnerability before we have had a reasonable opportunity to address it.
          </p>
        </div>
      </main>
    </div>
  )
}
