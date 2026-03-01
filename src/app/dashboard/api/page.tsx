'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Key, Copy, Plus, ExternalLink, RefreshCw, Trash2 } from 'lucide-react'

const API_KEY_DISPLAY = 'sk_live_****************************mK7x'

const MOCK_RESPONSE = `{
  "data": [
    {
      "id": "poll_9f2a1b3c",
      "topic": "Trust in Lebanese public institutions",
      "status": "active",
      "results": [
        { "option": "High trust", "percentage": 18.4, "delta_24h": -1.2 },
        { "option": "Moderate trust", "percentage": 34.7, "delta_24h": 0.8 },
        { "option": "Low trust", "percentage": 46.9, "delta_24h": 0.4 }
      ],
      "total_posts": 1240,
      "updated_at": "2026-02-28T14:30:00Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 8 }
}`

const CURL_COMMAND = `curl -X GET "https://api.saut.ai/v1/polls" \\
  -H "Authorization: Bearer sk_live_...mK7x" \\
  -H "Content-Type: application/json"`

export default function ApiKeysPage(): React.ReactElement {
  const [copied, setCopied] = useState<'curl' | 'key' | null>(null)
  const [keyName, setKeyName] = useState('')

  function handleCopy(text: string, type: 'curl' | 'key') {
    navigator.clipboard.writeText(text)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="px-6 py-5 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold text-[#111827]">API Keys</h1>
        <Button variant="outline" size="sm" className="rounded-lg text-[13px] h-8" asChild>
          <a href="https://docs.saut.ai" target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-3" />
            Docs
          </a>
        </Button>
      </div>

      {/* Current key */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-4">
        <div>
          <span className="text-[13px] font-semibold text-[#111827]">Your API Keys</span>
          <p className="text-[11px] text-[#9ca3af]">Active keys for authenticating with SAUT.</p>
        </div>

        <div className="rounded-lg border border-[#e5e7eb] p-3 space-y-3">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="rounded-full text-[10px] uppercase">Live</Badge>
            <span className="text-[13px] font-medium text-[#111827]">Production Key</span>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 rounded-lg border border-[#e5e7eb] bg-[#fafafa] px-3 py-1.5 text-[13px] font-mono truncate">
              {API_KEY_DISPLAY}
            </code>
            <Button variant="outline" size="sm" className="rounded-lg h-8" onClick={() => handleCopy(API_KEY_DISPLAY, 'key')}>
              <Copy className="size-3" />
              {copied === 'key' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[#9ca3af]">
            <span>Created <span className="text-[#6b7280]">Feb 15, 2026</span></span>
            <span>Last used <span className="text-[#6b7280]">2 min ago</span></span>
            <span>Rate limit <span className="text-[#6b7280]">Unlimited (Enterprise)</span></span>
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-[#e5e7eb]">
            <Button variant="outline" size="sm" className="rounded-lg text-[13px] h-8"><RefreshCw className="size-3" />Regenerate</Button>
            <Button variant="outline" size="sm" className="rounded-lg text-[13px] h-8 text-red-500 hover:text-red-600"><Trash2 className="size-3" />Revoke</Button>
          </div>
        </div>

        <div className="rounded-lg border border-dashed border-[#e5e7eb] p-3">
          <div className="flex gap-2 items-end">
            <div className="flex-1 space-y-1">
              <label className="text-[13px] font-medium text-[#111827]">Key Name</label>
              <Input placeholder="e.g. staging-server" value={keyName} onChange={(e) => setKeyName(e.target.value)} className="rounded-lg text-[13px]" />
            </div>
            <Button className="rounded-lg text-[13px] shrink-0"><Plus className="size-3.5" />Generate</Button>
          </div>
        </div>
      </div>

      {/* Quick Test */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-3">
        <div>
          <span className="text-[13px] font-semibold text-[#111827]">Quick Test</span>
          <p className="text-[11px] text-[#9ca3af]">Try the API with a sample request.</p>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Request</span>
            <button onClick={() => handleCopy(CURL_COMMAND, 'curl')} className="text-[11px] text-[#9ca3af] hover:text-[#6b7280]">
              {copied === 'curl' ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <div className="rounded-lg border border-[#e5e7eb] bg-[#fafafa] p-3 overflow-x-auto">
            <pre className="text-[12px] font-mono text-[#111827] whitespace-pre leading-relaxed">{CURL_COMMAND}</pre>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">Response</span>
            <Badge variant="secondary" className="rounded-full text-[10px] tabular-nums">200 OK</Badge>
          </div>
          <div className="rounded-lg border border-[#e5e7eb] bg-[#fafafa] p-3 overflow-x-auto max-h-60">
            <pre className="text-[12px] font-mono text-[#111827] whitespace-pre leading-relaxed">{MOCK_RESPONSE}</pre>
          </div>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-[#9ca3af]">
          <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Operational</span>
          <span>Latency: 42ms</span>
          <span>Rate: 0 / ∞</span>
        </div>
      </div>
    </div>
  )
}
