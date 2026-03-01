'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, X, ArrowRight, ArrowLeft, Check, Camera, Trash2 } from 'lucide-react'

const STEPS = ['Organization', 'Topics', 'Monitors', 'Alerts'] as const

const DOMAIN_OPTIONS = [
  'Government & Public Sector',
  'Media & News',
  'Financial Services',
  'Corporate & Brand',
  'Research & Academia',
  'NGO & Policy',
] as const

const SUGGESTED_TOPICS = [
  { label: 'Public trust in government institutions', defaultChecked: true },
  { label: 'Digital transformation & e-government', defaultChecked: true },
  { label: 'Economic recovery & reform', defaultChecked: true },
  { label: 'Infrastructure & public services', defaultChecked: true },
  { label: 'Security & defense', defaultChecked: false },
  { label: 'Elections & political figures', defaultChecked: false },
  { label: 'Diaspora relations', defaultChecked: false },
  { label: 'Education & youth', defaultChecked: false },
] as const

interface MonitorDraft {
  id: string
  topic: string
  platforms: string[]
  region: string
}

const DEFAULT_MONITORS: MonitorDraft[] = [
  {
    id: 'draft-1',
    topic: "Public confidence in Lebanon's digital transformation",
    platforms: ['Reddit', 'X', 'News', 'Forums'],
    region: 'Lebanon, Diaspora',
  },
  {
    id: 'draft-2',
    topic: 'Sentiment toward MITAI and government tech initiatives',
    platforms: ['X', 'News'],
    region: 'Lebanon, Middle East',
  },
  {
    id: 'draft-3',
    topic: 'Trust in Lebanese public institutions',
    platforms: ['Reddit', 'X', 'News', 'Forums'],
    region: 'Lebanon',
  },
]

function StepIndicator({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center justify-center gap-3">
      {STEPS.map((label, i) => {
        const step = i + 1
        const isActive = step === currentStep
        const isCompleted = step < currentStep
        return (
          <div key={label} className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : isCompleted
                      ? 'bg-primary/10 text-primary'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : step}
              </div>
              <span
                className={`hidden text-sm sm:inline ${
                  isActive
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`h-px w-8 ${
                  isCompleted ? 'bg-primary/30' : 'bg-border'
                }`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function SetupPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)

  const [orgName, setOrgName] = useState('Ministry of Technology & AI (MITAI)')
  const [domain, setDomain] = useState('')
  const [country, setCountry] = useState('Lebanon')
  const [secondaryRegions, setSecondaryRegions] = useState('Middle East, Global')
  const [logoSrc, setLogoSrc] = useState<string | null>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string
      localStorage.setItem('workspace-logo', dataUrl)
      setLogoSrc(dataUrl)
      window.dispatchEvent(new Event('workspace-logo-changed'))
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  function handleLogoRemove() {
    localStorage.removeItem('workspace-logo')
    setLogoSrc(null)
    window.dispatchEvent(new Event('workspace-logo-changed'))
  }

  const [selectedTopics, setSelectedTopics] = useState<Set<string>>(
    () => new Set(SUGGESTED_TOPICS.filter((t) => t.defaultChecked).map((t) => t.label))
  )
  const [customTopicInput, setCustomTopicInput] = useState('')
  const [customTopics, setCustomTopics] = useState<string[]>([])

  const [monitors, setMonitors] = useState<MonitorDraft[]>(DEFAULT_MONITORS)

  const [alertVelocity, setAlertVelocity] = useState(true)
  const [alertWebhook, setAlertWebhook] = useState(false)
  const [alertDigest, setAlertDigest] = useState(false)

  function handleTopicToggle(topic: string) {
    setSelectedTopics((prev) => {
      const next = new Set(prev)
      if (next.has(topic)) {
        next.delete(topic)
      } else {
        next.add(topic)
      }
      return next
    })
  }

  function handleAddCustomTopic() {
    const trimmed = customTopicInput.trim()
    if (!trimmed || selectedTopics.has(trimmed) || customTopics.includes(trimmed)) return
    setCustomTopics((prev) => [...prev, trimmed])
    setSelectedTopics((prev) => new Set([...prev, trimmed]))
    setCustomTopicInput('')
  }

  function handleRemoveCustomTopic(topic: string) {
    setCustomTopics((prev) => prev.filter((t) => t !== topic))
    setSelectedTopics((prev) => {
      const next = new Set(prev)
      next.delete(topic)
      return next
    })
  }

  function handleAddMonitor() {
    setMonitors((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}`,
        topic: '',
        platforms: ['X', 'News'],
        region: country || 'Lebanon',
      },
    ])
  }

  function handleRemoveMonitor(id: string) {
    setMonitors((prev) => prev.filter((m) => m.id !== id))
  }

  function handleMonitorChange(id: string, field: keyof MonitorDraft, value: string | string[]) {
    setMonitors((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    )
  }

  function handleComplete() {
    router.push('/dashboard')
  }

  function handleNext() {
    if (currentStep < 4) setCurrentStep((s) => s + 1)
  }

  function handleBack() {
    if (currentStep > 1) setCurrentStep((s) => s - 1)
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b px-6 py-4">
        <StepIndicator currentStep={currentStep} />
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-10">
        <div className="w-full max-w-2xl">
          {currentStep === 1 && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Welcome to SAUT Enterprise
                </h1>
                <p className="mt-1 text-muted-foreground">
                  Let&apos;s set up your workspace.
                </p>
              </div>

              <div className="space-y-5">
                {/* Workspace icon */}
                <div className="space-y-2">
                  <Label>Workspace icon <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <div className="flex items-center gap-4">
                    <div className="relative group cursor-pointer" onClick={() => logoInputRef.current?.click()}>
                      <div className="w-16 h-16 rounded-[14px] bg-emerald-700 flex items-center justify-center overflow-hidden shadow-sm">
                        {logoSrc ? (
                          <img src={logoSrc} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Camera size={20} className="text-white/60" />
                        )}
                      </div>
                      <div className="absolute inset-0 bg-black/40 rounded-[14px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Camera size={18} className="text-white" />
                      </div>
                      <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={handleLogoUpload} className="hidden" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground">Upload a logo or icon. It will appear in the sidebar.</p>
                      {logoSrc && (
                        <button type="button" onClick={handleLogoRemove} className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-red-500 transition-colors">
                          <Trash2 size={12} />Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="org-name">Organization name</Label>
                  <Input
                    id="org-name"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Your organization"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="domain">Domain</Label>
                  <Select value={domain} onValueChange={setDomain}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a domain" />
                    </SelectTrigger>
                    <SelectContent>
                      {DOMAIN_OPTIONS.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="country">Country / Region</Label>
                  <Input
                    id="country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country or region"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="secondary-regions">
                    Secondary regions{' '}
                    <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <Input
                    id="secondary-regions"
                    value={secondaryRegions}
                    onChange={(e) => setSecondaryRegions(e.target.value)}
                    placeholder="e.g. Middle East, Global"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                  What do you monitor?
                </h1>
                <p className="mt-1 text-muted-foreground">
                  Select or define the topics your organization tracks.
                </p>
              </div>

              <div className="space-y-3">
                {SUGGESTED_TOPICS.map((topic) => (
                  <label
                    key={topic.label}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:bg-accent/50"
                  >
                    <Checkbox
                      checked={selectedTopics.has(topic.label)}
                      onCheckedChange={() => handleTopicToggle(topic.label)}
                    />
                    <span className="text-sm">{topic.label}</span>
                  </label>
                ))}

                {customTopics.map((topic) => (
                  <div
                    key={topic}
                    className="flex items-center gap-3 rounded-lg border px-4 py-3"
                  >
                    <Checkbox
                      checked={selectedTopics.has(topic)}
                      onCheckedChange={() => handleTopicToggle(topic)}
                    />
                    <span className="flex-1 text-sm">{topic}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomTopic(topic)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  value={customTopicInput}
                  onChange={(e) => setCustomTopicInput(e.target.value)}
                  placeholder="Add custom topic"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddCustomTopic()
                    }
                  }}
                />
                <Button
                  variant="outline"
                  onClick={handleAddCustomTopic}
                  disabled={!customTopicInput.trim()}
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Set up your first monitors
                </h1>
                <p className="mt-1 text-muted-foreground">
                  A monitor tracks a specific question or topic across platforms.
                </p>
              </div>

              <div className="space-y-4">
                {monitors.map((monitor, index) => (
                  <Card key={monitor.id} className="relative">
                    <CardContent className="space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            Monitor {index + 1}
                          </Label>
                          <Input
                            value={monitor.topic}
                            onChange={(e) =>
                              handleMonitorChange(monitor.id, 'topic', e.target.value)
                            }
                            placeholder="What do you want to track?"
                            className="font-medium"
                          />
                        </div>
                        {monitors.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMonitor(monitor.id)}
                            className="mt-6 text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Platforms
                          </Label>
                          <div className="flex flex-wrap gap-1.5">
                            {monitor.platforms.map((p) => (
                              <Badge
                                key={p}
                                variant="secondary"
                                className="text-xs"
                              >
                                {p}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs text-muted-foreground">
                            Region
                          </Label>
                          <Input
                            value={monitor.region}
                            onChange={(e) =>
                              handleMonitorChange(monitor.id, 'region', e.target.value)
                            }
                            placeholder="Region"
                            className="h-8 w-48 text-sm"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <Button variant="outline" onClick={handleAddMonitor} className="w-full">
                <Plus className="h-4 w-4" />
                Add another monitor
              </Button>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Set up alerts
                </h1>
                <p className="mt-1 text-muted-foreground">
                  You can always configure these later from the dashboard.
                </p>
              </div>

              <div className="space-y-3">
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:bg-accent/50">
                  <Checkbox
                    checked={alertVelocity}
                    onCheckedChange={(v) => setAlertVelocity(v === true)}
                  />
                  <div>
                    <span className="text-sm font-medium">
                      Email alerts for velocity spikes
                    </span>
                    <p className="text-xs text-muted-foreground">
                      Triggered when volume exceeds 2&times; the baseline
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:bg-accent/50">
                  <Checkbox
                    checked={alertWebhook}
                    onCheckedChange={(v) => setAlertWebhook(v === true)}
                  />
                  <div>
                    <span className="text-sm font-medium">Webhook alerts</span>
                    <p className="text-xs text-muted-foreground">
                      Configure webhook URL later in settings
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:bg-accent/50">
                  <Checkbox
                    checked={alertDigest}
                    onCheckedChange={(v) => setAlertDigest(v === true)}
                  />
                  <div>
                    <span className="text-sm font-medium">
                      Daily digest email
                    </span>
                    <p className="text-xs text-muted-foreground">
                      Summary of all monitored topics sent every morning
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t px-6 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          {currentStep > 1 ? (
            <Button variant="ghost" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          ) : (
            <div />
          )}

          {currentStep < 4 ? (
            <Button onClick={handleNext}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleComplete}>
              Complete Setup
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </footer>
    </div>
  )
}
