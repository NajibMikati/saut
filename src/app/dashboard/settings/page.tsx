'use client'

import { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Users, Bell, CreditCard, X, Plus, Pencil, Camera, Trash2 } from 'lucide-react'
import { PageHeader, SectionHeader } from '@/components/dashboard/ui'

const INITIAL_TOPICS = ['Trust in Lebanese public institutions', 'Sentiment toward MITAI initiatives', 'Public opinion on electoral reform', 'Infrastructure spending priorities', 'Digital transformation readiness', 'Diaspora engagement and trust', 'Tech talent retention in Lebanon', 'Economic recovery sentiment']

interface TeamMember { email: string; role: 'admin' | 'viewer' }
const INITIAL_TEAM: TeamMember[] = [{ email: 'kamal@mitai.gov.lb', role: 'admin' }, { email: 'analyst1@mitai.gov.lb', role: 'viewer' }]

interface Notif { id: string; label: string; desc: string; enabled: boolean }
const INITIAL_NOTIFS: Notif[] = [
  { id: 'email', label: 'Email alerts', desc: 'When alert rules trigger', enabled: true },
  { id: 'digest', label: 'Weekly digest', desc: 'Summary every Monday', enabled: true },
  { id: 'velocity', label: 'Velocity alerts', desc: 'Instant alerts for spikes', enabled: false },
]

export default function SettingsPage() {
  const [topics, setTopics] = useState(INITIAL_TOPICS)
  const [newTopic, setNewTopic] = useState('')
  const [team] = useState(INITIAL_TEAM)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState('viewer')
  const [notifs, setNotifs] = useState(INITIAL_NOTIFS)
  const [editingOrg, setEditingOrg] = useState(false)
  const [logoSrc, setLogoSrc] = useState<string | null>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setLogoSrc(localStorage.getItem('workspace-logo'))
  }, [])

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

  function addTopic() { const t = newTopic.trim(); if (!t || topics.includes(t)) return; setTopics((p) => [...p, t]); setNewTopic('') }

  return (
    <div className="flex flex-col h-full">
      <PageHeader title="Settings" />
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Org */}
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-gray-900">Organization</span>
              <button onClick={() => setEditingOrg(!editingOrg)} className="flex items-center gap-1 px-2 py-1 rounded-[8px] border border-gray-200 text-[11px] text-gray-500 hover:bg-gray-50 transition-colors"><Pencil size={11} />{editingOrg ? 'Done' : 'Edit'}</button>
            </div>

            {/* Workspace icon */}
            <div className="flex items-center gap-3 pb-2 border-b border-gray-100">
              <div className="relative group cursor-pointer" onClick={() => logoInputRef.current?.click()}>
                <div className="w-12 h-12 rounded-[12px] bg-emerald-700 flex items-center justify-center overflow-hidden shadow-sm">
                  {logoSrc ? (
                    <img src={logoSrc} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[16px] font-bold text-white tracking-tight">MI</span>
                  )}
                </div>
                <div className="absolute inset-0 bg-black/40 rounded-[12px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera size={16} className="text-white" />
                </div>
                <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={handleLogoUpload} className="hidden" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-gray-900">Workspace icon</p>
                <p className="text-[11px] text-gray-400">Shown in the sidebar and workspace header</p>
              </div>
              {logoSrc && (
                <button onClick={handleLogoRemove} className="flex items-center gap-1 px-2 py-1 rounded-[8px] border border-gray-200 text-[11px] text-gray-400 hover:text-red-500 hover:border-red-200 transition-colors">
                  <Trash2 size={11} />Remove
                </button>
              )}
            </div>

            <div className="grid grid-cols-[72px_1fr] gap-y-2.5 gap-x-3 text-[13px]">
              <span className="text-gray-400">Name</span>{editingOrg ? <Input defaultValue="MITAI" className="rounded-[10px] text-[13px] h-7" /> : <span className="font-medium text-gray-900">MITAI</span>}
              <span className="text-gray-400">Domain</span>{editingOrg ? <Input defaultValue="mitai.gov.lb" className="rounded-[10px] text-[13px] h-7" /> : <span className="font-medium text-gray-900">mitai.gov.lb</span>}
              <span className="text-gray-400">Country</span>{editingOrg ? <Input defaultValue="Lebanon" className="rounded-[10px] text-[13px] h-7" /> : <span className="font-medium text-gray-900">Lebanon</span>}
              <span className="text-gray-400">Regions</span>
              <div className="flex gap-1.5">{['Middle East', 'Diaspora'].map((r) => <span key={r} className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">{r}</span>)}</div>
            </div>
            {editingOrg && <div className="flex justify-end pt-1"><button className="px-3 py-[6px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 transition-colors">Save</button></div>}
          </div>

          {/* Topics */}
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
            <div><span className="text-[13px] font-semibold text-gray-900">Tracked Topics</span><p className="text-[11px] text-gray-400">{topics.length} topics monitored</p></div>
            <div className="flex flex-wrap gap-1.5">
              {topics.map((t) => <span key={t} className="flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-[10px] font-medium text-gray-500">{t}<button onClick={() => setTopics((p) => p.filter((x) => x !== t))} className="rounded-full p-0.5 hover:bg-gray-200 transition-colors"><X size={10} /></button></span>)}
            </div>
            <div className="flex gap-2 pt-1 border-t border-gray-100">
              <Input placeholder="New topic…" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTopic()} className="flex-1 rounded-[10px] text-[13px]" />
              <button onClick={addTopic} disabled={!newTopic.trim()} className="flex items-center gap-1 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition-colors"><Plus size={13} />Add</button>
            </div>
          </div>

          {/* Team */}
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
            <div className="flex items-center gap-2"><Users size={14} className="text-gray-400" /><span className="text-[13px] font-semibold text-gray-900">Team</span><span className="text-[11px] text-gray-400">{team.length}</span></div>
            {team.map((m) => (
              <div key={m.email} className="flex items-center justify-between rounded-[10px] border border-gray-200 p-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-medium text-gray-500 uppercase">{m.email[0]}</div>
                  <span className="text-[13px] text-gray-900">{m.email}</span>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${m.role === 'admin' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'}`}>{m.role}</span>
              </div>
            ))}
            <div className="pt-1 border-t border-gray-100 space-y-2">
              <Label className="text-[13px]">Invite</Label>
              <div className="flex gap-2">
                <Input placeholder="email@example.com" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="flex-1 rounded-[10px] text-[13px]" />
                <Select value={inviteRole} onValueChange={setInviteRole}><SelectTrigger className="w-[90px] rounded-[10px] text-[13px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="viewer">Viewer</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent></Select>
                <button disabled={!inviteEmail.trim()} className="flex items-center gap-1.5 px-3 py-[6px] rounded-[10px] bg-gray-900 text-white text-[13px] font-medium hover:bg-gray-800 disabled:opacity-40 transition-colors shrink-0"><Plus size={14} />Invite</button>
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="rounded-[12px] border border-gray-100 p-4 space-y-1">
            <div className="flex items-center gap-2 mb-2"><Bell size={14} className="text-gray-400" /><span className="text-[13px] font-semibold text-gray-900">Notifications</span></div>
            {notifs.map((n, i) => (
              <div key={n.id}>
                <div className="flex items-center justify-between py-2.5">
                  <div className="pr-3"><p className="text-[13px] font-medium text-gray-900">{n.label}</p><p className="text-[11px] text-gray-400">{n.desc}</p></div>
                  <button role="switch" aria-checked={n.enabled} onClick={() => setNotifs((p) => p.map((x) => x.id === n.id ? { ...x, enabled: !x.enabled } : x))}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${n.enabled ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                    <span className={`block size-4 rounded-full bg-white shadow-sm transition-transform ${n.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
                  </button>
                </div>
                {i < notifs.length - 1 && <div className="border-b border-gray-100" />}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[12px] border border-gray-100 p-4">
          <div className="flex items-center gap-2 mb-3"><CreditCard size={14} className="text-gray-400" /><span className="text-[13px] font-semibold text-gray-900">Billing</span></div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-violet-50 text-violet-600 px-2.5 py-0.5 text-[10px] font-semibold">Enterprise</span>
              <span className="text-[13px] text-gray-500">Billed annually · Custom pricing</span>
            </div>
            <button className="flex items-center gap-1 px-3 py-[6px] rounded-[10px] border border-gray-200 text-[12px] font-medium text-gray-600 hover:bg-gray-50 transition-colors"><CreditCard size={13} />Manage</button>
          </div>
        </div>
      </div>
    </div>
  )
}
