'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Copy, Plus, ExternalLink, RefreshCw, Trash2 } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/dashboard/ui'

const API_KEY = 'sk_live_****************************mK7x'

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

const CURL = `curl -X GET "https://api.saut.ai/v1/polls" \\
  -H "Authorization: Bearer sk_live_...mK7x" \\
  -H "Content-Type: application/json"`

export default function ApiKeysPage() {
  const [copied, setCopied] = useState<string | null>(null)
  const [keyName, setKeyName] = useState('')

  function copy(text: string, id: string) { navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(null), 2000) }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="API Keys">
        <a href="https://docs.saut.ai" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
          <ExternalLink size={13} /> Docs
        </a>
      </PageHeader>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <div className="rounded-[12px] border border-gray-100 p-4 space-y-4">
          <div>
            <div className="flex items-center flex-wrap gap-x-0">
              <span className="text-[13px] font-semibold text-gray-900">Your API Keys</span>
              <span className="ml-2 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">Coming soon</span>
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Preview — demo content only. Production API keys will appear here when the feature launches.</p>
          </div>
          <div className="rounded-[10px] border border-gray-200 p-3 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-600">Live</span>
              <span className="text-[13px] font-medium text-gray-900">Production Key</span>
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-[8px] border border-gray-200 bg-gray-50 px-3 py-1.5 text-[12px] font-mono truncate text-gray-700">{API_KEY}</code>
              <button onClick={() => copy(API_KEY, 'key')} className="flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-gray-200 text-[11px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                <Copy size={12} />{copied === 'key' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="flex flex-wrap gap-x-5 text-[11px] text-gray-400">
              <span>Created <span className="text-gray-600">Feb 15, 2026</span></span>
              <span>Last used <span className="text-gray-600">2 min ago</span></span>
              <span>Rate <span className="text-gray-600">Unlimited</span></span>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
              <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-gray-200 text-[11px] font-medium text-gray-600 hover:bg-gray-50 transition-colors"><RefreshCw size={12} />Regenerate</button>
              <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-gray-200 text-[11px] font-medium text-red-500 hover:bg-red-50 transition-colors"><Trash2 size={12} />Revoke</button>
            </div>
          </div>
          <div className="rounded-[10px] border border-dashed border-gray-200 p-3">
            <div className="flex gap-2 items-end">
              <div className="flex-1 space-y-1"><label className="text-[13px] font-medium text-gray-900">Key Name</label><Input placeholder="e.g. staging-server" value={keyName} onChange={(e) => setKeyName(e.target.value)} className="rounded-[10px] text-[13px]" /></div>
              <button className="flex items-center gap-1.5 px-4 py-[8px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors shrink-0"><Plus size={14} />Generate</button>
            </div>
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
          <div><span className="text-[13px] font-semibold text-gray-900">Quick Test</span><p className="text-[11px] text-gray-400">Try the API.</p></div>
          <div>
            <div className="flex items-center justify-between mb-1"><span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Request</span><button onClick={() => copy(CURL, 'curl')} className="text-[11px] text-gray-400 hover:text-gray-600">{copied === 'curl' ? 'Copied!' : 'Copy'}</button></div>
            <div className="rounded-[8px] border border-gray-200 bg-gray-50 p-3 overflow-x-auto"><pre className="text-[12px] font-mono text-gray-700 whitespace-pre leading-relaxed">{CURL}</pre></div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1"><span className="text-[10px] font-semibold text-gray-400 uppercase tracking-[0.08em]">Response</span><span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">200 OK</span></div>
            <div className="rounded-[8px] border border-gray-200 bg-gray-50 p-3 overflow-x-auto max-h-56"><pre className="text-[12px] font-mono text-gray-700 whitespace-pre leading-relaxed">{MOCK_RESPONSE}</pre></div>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-gray-400">
            <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Operational</span>
            <span>Latency: 42ms</span><span>Rate: 0 / ∞</span>
          </div>
        </div>
      </div>
    </div>
  )
}
