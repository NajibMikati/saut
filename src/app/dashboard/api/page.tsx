'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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

  function handleCopy(text: string, type: 'curl' | 'key'): void {
    navigator.clipboard.writeText(text)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="space-y-8 p-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Key className="size-5 text-muted-foreground" />
            <h1 className="text-2xl font-semibold tracking-tight">API Keys</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1 ml-8">
            Manage API keys for programmatic access to SAUT data.
          </p>
        </div>
        <div className="flex items-center gap-2 ml-8 sm:ml-0">
          <Button variant="outline" size="sm" asChild>
            <a href="https://docs.saut.ai" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3.5" />
              API Documentation
            </a>
          </Button>
        </div>
      </div>

      {/* Current API Key */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your API Keys</CardTitle>
          <CardDescription>Active keys for authenticating with the SAUT API.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border p-4 space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-3 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
                    Live
                  </Badge>
                  <span className="text-sm font-medium">Production Key</span>
                </div>

                <div className="flex items-center gap-2">
                  <code className="flex-1 min-w-0 rounded-md border bg-muted/50 px-3 py-2 text-sm font-mono tracking-wider truncate">
                    {API_KEY_DISPLAY}
                  </code>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleCopy(API_KEY_DISPLAY, 'key')}
                    className="shrink-0"
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                  <span>Created <span className="text-foreground">Feb 15, 2026</span></span>
                  <span>Last used <span className="text-foreground">2 minutes ago</span></span>
                  <span>Rate limit <span className="text-foreground">Unlimited (Enterprise)</span></span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t">
              <Button variant="outline" size="sm">
                <RefreshCw className="size-3.5" />
                Regenerate
              </Button>
              <Button variant="outline" size="sm" className="text-red-500 hover:text-red-600 hover:border-red-200">
                <Trash2 className="size-3.5" />
                Revoke
              </Button>
            </div>
          </div>

          {/* Generate new key */}
          <div className="rounded-lg border border-dashed p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <label htmlFor="key-name" className="text-sm font-medium">
                  Key Name
                </label>
                <Input
                  id="key-name"
                  placeholder="e.g. staging-server, analytics-pipeline"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                />
              </div>
              <Button className="shrink-0">
                <Plus className="size-4" />
                Generate New Key
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Test */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick Test</CardTitle>
          <CardDescription>Try the API with a sample request and see the response format.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Request
              </span>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => handleCopy(CURL_COMMAND, 'curl')}
              >
                <Copy className="size-3" />
                {copied === 'curl' ? 'Copied!' : 'Copy'}
              </Button>
            </div>
            <div className="rounded-lg border bg-muted/30 p-4 overflow-x-auto">
              <pre className="text-sm font-mono text-foreground whitespace-pre leading-relaxed">
                {CURL_COMMAND}
              </pre>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Response
              </span>
              <Badge variant="secondary" className="text-[10px] tabular-nums">
                200 OK
              </Badge>
            </div>
            <div className="rounded-lg border bg-muted/30 p-4 overflow-x-auto max-h-80">
              <pre className="text-sm font-mono text-foreground whitespace-pre leading-relaxed">
                {MOCK_RESPONSE}
              </pre>
            </div>
          </div>

          <div className="flex items-center gap-4 pt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              API Status: Operational
            </span>
            <span>Latency: 42ms</span>
            <span>Rate: 0 / ∞ used</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
