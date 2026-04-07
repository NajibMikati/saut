import { MinimalNav } from '@/components/layout/MinimalNav'

const h2 = 'text-[22px] font-semibold text-text mt-12 mb-4'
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

        <h2 className={h2}>Monitoring and Incident Response</h2>
        <div className={`${p} space-y-4`}>
          <ul className="list-disc pl-6 space-y-2">
            <li>24/7 uptime monitoring with sub-minute alerting</li>
            <li>Anomaly detection on API usage patterns and authentication attempts</li>
            <li>Automated dependency auditing for supply chain security</li>
            <li>Automated vulnerability scanning on every deployment</li>
            <li>Documented incident response plan with defined severity levels and escalation paths</li>
          </ul>
        </div>

        <h2 className={h2}>Responsible Disclosure</h2>
        <div className={`${p} space-y-4 mb-4`}>
          <p>
            If you discover a security vulnerability in Saut, we ask that you report it responsibly. Please
            send details to <a href="mailto:security@saut.app" className="text-accent">security@saut.app</a>.
            We take all reports seriously and will acknowledge receipt within 24 hours and provide an initial
            assessment within 48 hours. We will not take legal action against security researchers who act
            in good faith and follow responsible disclosure practices.
          </p>
        </div>
      </main>
    </div>
  )
}
