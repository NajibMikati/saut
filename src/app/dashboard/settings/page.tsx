'use client'

import { useState } from 'react'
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
import { Users, Bell, CreditCard, X, Plus, Pencil } from 'lucide-react'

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

interface TeamMember { email: string; role: 'admin' | 'viewer' }

const INITIAL_TEAM: TeamMember[] = [
  { email: 'kamal@mitai.gov.lb', role: 'admin' },
  { email: 'analyst1@mitai.gov.lb', role: 'viewer' },
]

interface NotificationSetting { id: string; label: string; description: string; enabled: boolean }

const INITIAL_NOTIFICATIONS: NotificationSetting[] = [
  { id: 'email', label: 'Email alerts', description: 'Get notified when alert rules trigger', enabled: true },
  { id: 'digest', label: 'Weekly digest', description: 'Summary every Monday', enabled: true },
  { id: 'velocity', label: 'Velocity notifications', description: 'Instant alerts for spikes', enabled: false },
]

export default function SettingsPage(): React.ReactElement {
  const [topics, setTopics] = useState(INITIAL_TOPICS)
  const [newTopic, setNewTopic] = useState('')
  const [team] = useState(INITIAL_TEAM)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('viewer')
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)
  const [editingOrg, setEditingOrg] = useState(false)

  function addTopic() {
    const t = newTopic.trim()
    if (!t || topics.includes(t)) return
    setTopics((prev) => [...prev, t])
    setNewTopic('')
  }
  function removeTopic(topic: string) { setTopics((prev) => prev.filter((t) => t !== topic)) }
  function toggleNotification(id: string) { setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n))) }

  return (
    <div className="px-6 py-5 space-y-5">
      <h1 className="text-sm font-semibold text-[#111827]">Settings</h1>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Organization */}
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[13px] font-semibold text-[#111827]">Organization</span>
              <p className="text-[11px] text-[#9ca3af]">Workspace identity and region.</p>
            </div>
            <Button variant="outline" size="sm" className="rounded-lg text-[13px] h-7" onClick={() => setEditingOrg(!editingOrg)}>
              <Pencil className="size-3" />{editingOrg ? 'Done' : 'Edit'}
            </Button>
          </div>
          <div className="grid grid-cols-[80px_1fr] gap-y-2.5 gap-x-3 text-[13px]">
            <span className="text-[#9ca3af]">Name</span>
            {editingOrg ? <Input defaultValue="MITAI" className="rounded-lg text-[13px] h-7" /> : <span className="font-medium text-[#111827]">MITAI</span>}
            <span className="text-[#9ca3af]">Domain</span>
            {editingOrg ? <Input defaultValue="mitai.gov.lb" className="rounded-lg text-[13px] h-7" /> : <span className="font-medium text-[#111827]">mitai.gov.lb</span>}
            <span className="text-[#9ca3af]">Country</span>
            {editingOrg ? <Input defaultValue="Lebanon" className="rounded-lg text-[13px] h-7" /> : <span className="font-medium text-[#111827]">Lebanon</span>}
            <span className="text-[#9ca3af]">Regions</span>
            <div className="flex gap-1.5">
              {['Middle East', 'Diaspora'].map((r) => (
                <span key={r} className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-[11px] text-[#6b7280]">{r}</span>
              ))}
            </div>
          </div>
          {editingOrg && <div className="flex justify-end pt-1"><Button size="sm" className="rounded-lg text-[13px] h-7">Save</Button></div>}
        </div>

        {/* Topics */}
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-3">
          <div>
            <span className="text-[13px] font-semibold text-[#111827]">Tracked Topics</span>
            <p className="text-[11px] text-[#9ca3af]">{topics.length} topics monitored.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {topics.map((topic) => (
              <span key={topic} className="flex items-center gap-1 rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-[11px] text-[#6b7280]">
                {topic}
                <button onClick={() => removeTopic(topic)} className="rounded-full p-0.5 hover:bg-gray-200 transition-colors">
                  <X className="size-2.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2 pt-1 border-t border-[#e5e7eb]">
            <Input placeholder="New topic…" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTopic()} className="flex-1 rounded-lg text-[13px]" />
            <Button variant="outline" size="sm" className="rounded-lg text-[13px]" onClick={addTopic} disabled={!newTopic.trim()}>
              <Plus className="size-3.5" />Add
            </Button>
          </div>
        </div>

        {/* Team */}
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="size-3.5 text-[#9ca3af]" />
            <span className="text-[13px] font-semibold text-[#111827]">Team</span>
            <span className="text-[11px] text-[#9ca3af]">{team.length} members</span>
          </div>
          {team.map((m) => (
            <div key={m.email} className="flex items-center justify-between rounded-lg border border-[#e5e7eb] p-2.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f3f4f6] text-[10px] font-medium text-[#6b7280] uppercase">{m.email.charAt(0)}</div>
                <span className="text-[13px] text-[#111827]">{m.email}</span>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${m.role === 'admin' ? 'bg-[#111827] text-white' : 'bg-[#f3f4f6] text-[#6b7280]'}`}>
                {m.role}
              </span>
            </div>
          ))}
          <div className="pt-1 border-t border-[#e5e7eb] space-y-2">
            <Label className="text-[13px]">Invite Member</Label>
            <div className="flex gap-2">
              <Input placeholder="email@example.com" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="flex-1 rounded-lg text-[13px]" />
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger className="w-[100px] rounded-lg text-[13px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <Button className="rounded-lg text-[13px] shrink-0" disabled={!inviteEmail.trim()}>
                <Plus className="size-3.5" />Invite
              </Button>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 space-y-1">
          <div className="flex items-center gap-2 mb-2">
            <Bell className="size-3.5 text-[#9ca3af]" />
            <span className="text-[13px] font-semibold text-[#111827]">Notifications</span>
          </div>
          {notifications.map((n, i) => (
            <div key={n.id}>
              <div className="flex items-center justify-between py-2.5">
                <div className="pr-3">
                  <p className="text-[13px] font-medium text-[#111827]">{n.label}</p>
                  <p className="text-[11px] text-[#9ca3af]">{n.description}</p>
                </div>
                <button
                  role="switch"
                  aria-checked={n.enabled}
                  onClick={() => toggleNotification(n.id)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${n.enabled ? 'bg-emerald-500' : 'bg-gray-200'}`}
                >
                  <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${n.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                </button>
              </div>
              {i < notifications.length - 1 && <div className="border-b border-[#e5e7eb]" />}
            </div>
          ))}
        </div>
      </div>

      {/* Billing */}
      <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
        <div className="flex items-center gap-2 mb-3">
          <CreditCard className="size-3.5 text-[#9ca3af]" />
          <span className="text-[13px] font-semibold text-[#111827]">Billing</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-violet-100 text-violet-700 px-2.5 py-0.5 text-[11px] font-medium">Enterprise</span>
            <span className="text-[13px] text-[#6b7280]">Billed annually · Custom pricing</span>
          </div>
          <Button variant="outline" size="sm" className="rounded-lg text-[13px] h-8">
            <CreditCard className="size-3" />Manage
          </Button>
        </div>
      </div>
    </div>
  )
}
