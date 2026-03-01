'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Settings, Users, Bell, CreditCard, Hash, X, Plus, Pencil } from 'lucide-react'

const INITIAL_TOPICS = [
  'Trust in Lebanese public institutions',
  'Sentiment toward MITAI initiatives',
  'Public opinion on electoral reform',
  'Infrastructure spending priorities',
  'Digital transformation readiness',
  'Diaspora engagement and trust',
  'Tech talent retention in Lebanon',
  'Economic recovery sentiment',
]

interface TeamMember {
  email: string
  role: 'admin' | 'viewer'
}

const INITIAL_TEAM: TeamMember[] = [
  { email: 'kamal@mitai.gov.lb', role: 'admin' },
  { email: 'analyst1@mitai.gov.lb', role: 'viewer' },
]

interface NotificationSetting {
  id: string
  label: string
  description: string
  enabled: boolean
}

const INITIAL_NOTIFICATIONS: NotificationSetting[] = [
  { id: 'email', label: 'Email alerts', description: 'Get notified when alert rules trigger', enabled: true },
  { id: 'digest', label: 'Weekly digest', description: 'Summary of all monitored topics every Monday', enabled: true },
  { id: 'velocity', label: 'Velocity notifications', description: 'Instant alerts for sentiment spikes above threshold', enabled: false },
]

function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }): React.ReactElement {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={`
        relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full
        transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2
        focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background
        ${enabled ? 'bg-emerald-500' : 'bg-muted'}
      `}
    >
      <span
        className={`
          pointer-events-none block size-4 rounded-full bg-white shadow-sm transition-transform duration-200
          ${enabled ? 'translate-x-[18px]' : 'translate-x-0.5'}
        `}
      />
    </button>
  )
}

export default function SettingsPage(): React.ReactElement {
  const [topics, setTopics] = useState(INITIAL_TOPICS)
  const [newTopic, setNewTopic] = useState('')
  const [team] = useState(INITIAL_TEAM)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('viewer')
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)
  const [editingOrg, setEditingOrg] = useState(false)

  function addTopic(): void {
    const trimmed = newTopic.trim()
    if (!trimmed || topics.includes(trimmed)) return
    setTopics((prev) => [...prev, trimmed])
    setNewTopic('')
  }

  function removeTopic(topic: string): void {
    setTopics((prev) => prev.filter((t) => t !== topic))
  }

  function toggleNotification(id: string): void {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n))
    )
  }

  return (
    <div className="space-y-8 p-6">
      {/* Page header */}
      <div>
        <div className="flex items-center gap-3">
          <Settings className="size-5 text-muted-foreground" />
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        </div>
        <p className="text-sm text-muted-foreground mt-1 ml-8">
          Manage your workspace, team, and preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Organization */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Organization</CardTitle>
                <CardDescription>Your workspace identity and region settings.</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingOrg(!editingOrg)}
              >
                <Pencil className="size-3.5" />
                {editingOrg ? 'Done' : 'Edit'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-[100px_1fr] gap-y-3 gap-x-4 text-sm">
                <span className="text-muted-foreground">Name</span>
                {editingOrg ? (
                  <Input defaultValue="MITAI" className="h-8" />
                ) : (
                  <span className="font-medium">MITAI</span>
                )}

                <span className="text-muted-foreground">Domain</span>
                {editingOrg ? (
                  <Input defaultValue="mitai.gov.lb" className="h-8" />
                ) : (
                  <span className="font-medium">mitai.gov.lb</span>
                )}

                <span className="text-muted-foreground">Country</span>
                {editingOrg ? (
                  <Input defaultValue="Lebanon" className="h-8" />
                ) : (
                  <span className="font-medium">Lebanon</span>
                )}

                <span className="text-muted-foreground">Regions</span>
                <div className="flex flex-wrap gap-1.5">
                  {['Middle East', 'Diaspora'].map((region) => (
                    <Badge key={region} variant="secondary" className="text-xs">
                      {region}
                    </Badge>
                  ))}
                </div>
              </div>

              {editingOrg && (
                <div className="flex justify-end pt-2">
                  <Button size="sm">Save Changes</Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Topics */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Hash className="size-4 text-muted-foreground" />
              Tracked Topics
            </CardTitle>
            <CardDescription>{topics.length} topics monitored across all sources.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {topics.map((topic) => (
                <Badge
                  key={topic}
                  variant="secondary"
                  className="gap-1.5 pr-1.5 text-xs"
                >
                  {topic}
                  <button
                    type="button"
                    onClick={() => removeTopic(topic)}
                    className="rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ))}
            </div>

            <Separator />

            <div className="flex gap-2">
              <Input
                placeholder="Add a new topic..."
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTopic()}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="default"
                onClick={addTopic}
                disabled={!newTopic.trim()}
              >
                <Plus className="size-4" />
                Add
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Team */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              Team
            </CardTitle>
            <CardDescription>{team.length} members in your workspace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {team.map((member) => (
                <div
                  key={member.email}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium uppercase">
                      {member.email.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{member.email}</p>
                    </div>
                  </div>
                  <Badge
                    variant={member.role === 'admin' ? 'default' : 'secondary'}
                    className="text-[10px] uppercase tracking-wider shrink-0"
                  >
                    {member.role}
                  </Badge>
                </div>
              ))}
            </div>

            <Separator />

            <div className="space-y-3">
              <Label className="text-sm font-medium">Invite Member</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  placeholder="email@example.com"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="flex-1"
                />
                <Select value={inviteRole} onValueChange={setInviteRole}>
                  <SelectTrigger className="w-full sm:w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="viewer">Viewer</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  className="shrink-0"
                  disabled={!inviteEmail.trim()}
                >
                  <Plus className="size-4" />
                  Invite
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="size-4 text-muted-foreground" />
              Notifications
            </CardTitle>
            <CardDescription>Configure how you receive updates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            {notifications.map((notif, i) => (
              <div key={notif.id}>
                <div className="flex items-center justify-between py-3">
                  <div className="space-y-0.5 pr-4">
                    <p className="text-sm font-medium">{notif.label}</p>
                    <p className="text-xs text-muted-foreground">{notif.description}</p>
                  </div>
                  <Toggle
                    enabled={notif.enabled}
                    onToggle={() => toggleNotification(notif.id)}
                  />
                </div>
                {i < notifications.length - 1 && <Separator />}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Billing — full width */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="size-4 text-muted-foreground" />
                Billing
              </CardTitle>
              <CardDescription>Manage your subscription and payment method.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Badge className="bg-violet-600 hover:bg-violet-600 text-white text-xs px-2.5 py-1">
                Enterprise
              </Badge>
              <div className="text-sm">
                <span className="text-muted-foreground">Billed annually · </span>
                <span className="font-medium">Custom pricing</span>
              </div>
            </div>
            <Button variant="outline">
              <CreditCard className="size-4" />
              Manage Subscription
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
