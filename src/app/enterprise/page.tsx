import { Button } from '@/components/ui/Button'

export default function EnterprisePage(): React.ReactElement {
  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto max-w-4xl px-4 py-16 space-y-16">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-5xl">
            SAUT for <span className="text-enterprise">Enterprise</span>
          </h1>
          <p className="text-lg text-muted max-w-2xl mx-auto">
            Custom data sources, unlimited API access, white-label dashboards,
            and dedicated AI models for your organization.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {[
            { title: 'Private Data Sources', desc: 'Integrate internal surveys, CRM data, and proprietary sources' },
            { title: 'White-Label Dashboard', desc: 'Your brand, your colors, your domain' },
            { title: 'Dedicated AI Models', desc: 'Fine-tuned models trained on your industry' },
            { title: 'Unlimited API Access', desc: 'No rate limits, full programmatic access' },
            { title: 'Team Seats & SSO', desc: 'SAML/Okta SSO with multi-user team management' },
            { title: 'Compliance Exports', desc: 'PDF reports, audit trails, and data retention policies' },
            { title: 'SLA & Priority Support', desc: 'Guaranteed uptime and dedicated account manager' },
            { title: 'Historical Data', desc: 'Access trend data beyond 30 days — unlimited history' },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl bg-card border border-border p-6 space-y-2"
            >
              <h3 className="text-sm font-semibold text-text">{feature.title}</h3>
              <p className="text-sm text-muted">{feature.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Button variant="enterprise" size="lg">
            Contact Sales
          </Button>
        </div>
      </div>
    </div>
  )
}
