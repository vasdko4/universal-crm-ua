'use client'

import { useRef, useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import Image from 'next/image'
import { toast } from '@/lib/admin-toast'
import {
  Store,
  Share2,
  Mail,
  BarChart3,
  ImageIcon,
  Loader2,
  Save,
  Palette,
  Check,
  Globe,
  Phone,
  Plus,
  Trash2,
  Clock,
  MapPin,
  MessageCircle,
  Power,
  Search,
  Bell,
  Send,
  Upload,
  X,
  KeyRound,
  Eye,
  EyeOff,
  LayoutTemplate,
} from 'lucide-react'
import { TEMPLATES } from '@/lib/shop/templates'
import { cn } from '@/lib/utils'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { SecretClear } from './secret-clear'
import type { AdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { useClientOrigin } from '@/lib/hooks/use-client-only'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  clearSiteCache,
  updateStoreSettings,
  type HomeHeroLocaleContent,
  type HomeBenefitItem,
  type StoreSettingsData,
  type WeekDay,
  type WidgetChannelKey,
} from '@/app/actions/settings-store'
import type { SectionProps } from './settings-types'

const PROVIDER_HOSTS: Record<string, string> = { gmail: 'smtp.gmail.com', sendgrid: 'smtp.sendgrid.net' }

export function EmailSection({ data, setData, t, unsaved }: SectionProps & { unsaved: boolean }) {
  const { canWrite } = useAdminI18n()
  const canEdit = canWrite('settings')
  const e = data.emailSettings
  const set = (patch: Partial<StoreSettingsData['emailSettings']>) =>
    setData((d) => ({ ...d, emailSettings: { ...d.emailSettings, ...patch } }))
  const [testEmail, setTestEmail] = useState('')
  const [sending, setSending] = useState(false)

  async function handleTestEmail() {
    if (!testEmail.trim()) {
      toast.error(t.emailTestEmpty)
      return
    }
    // The server sends with the saved settings, not with the form.
    if (unsaved) {
      toast.error(t.emailTestSaveFirst)
      return
    }
    setSending(true)
    try {
      const { sendTestEmail } = await import('@/app/actions/settings-store')
      const result = await sendTestEmail(testEmail.trim())
      if (result.success) toast.success(result.message)
      else toast.error(result.message)
    } catch {
      toast.error(t.emailTestError)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <div className="flex items-center justify-between rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.emailToggleTitle}</p>
          <p className="text-xs text-muted-foreground">{t.emailToggleDesc}</p>
        </div>
        <Switch aria-label={t.emailToggleTitle} checked={e.enabled} disabled={!canEdit} onCheckedChange={(v) => set({ enabled: v })} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label>{t.providerLabel}</Label>
          <Select
            value={e.provider}
            onValueChange={(v) => {
              // The letters go through the host below, so it has to follow the choice.
              const host = PROVIDER_HOSTS[v]
              set(host ? { provider: v, smtpHost: host, smtpPort: '587' } : { provider: v })
            }}
          >
            <SelectTrigger aria-label={t.providerLabel}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gmail">Gmail</SelectItem>
              <SelectItem value="smtp">SMTP</SelectItem>
              <SelectItem value="sendgrid">SendGrid</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email-tab-fromNameLabel">{t.fromNameLabel}</Label>
          <Input id="email-tab-fromNameLabel" value={e.fromName} onChange={(ev) => set({ fromName: ev.target.value })} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="email-tab-fromEmailLabel">{t.fromEmailLabel}</Label>
        <Input id="email-tab-fromEmailLabel"
          type="email"
          value={e.fromEmail}
          onChange={(ev) => set({ fromEmail: ev.target.value })}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email-tab-smtpHostLabel">{t.smtpHostLabel}</Label>
          <Input id="email-tab-smtpHostLabel" value={e.smtpHost} onChange={(ev) => set({ smtpHost: ev.target.value })} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email-tab-smtpPortLabel">{t.smtpPortLabel}</Label>
          <Input id="email-tab-smtpPortLabel" value={e.smtpPort} onChange={(ev) => set({ smtpPort: ev.target.value })} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email-tab-smtpUserLabel">{t.smtpUserLabel}</Label>
          <Input id="email-tab-smtpUserLabel"
            name="smtp-username"
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            data-bwignore
            data-form-type="other"
            value={e.smtpUser}
            onChange={(ev) => set({ smtpUser: ev.target.value })}
          />
          <SecretClear value={e.smtpUser} onChange={(smtpUser) => set({ smtpUser })} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email-tab-smtpPasswordLabel">{t.smtpPasswordLabel}</Label>
          <Input id="email-tab-smtpPasswordLabel"
            type="password"
            name="smtp-password"
            autoComplete="new-password"
            data-1p-ignore
            data-lpignore="true"
            data-bwignore
            data-form-type="other"
            value={e.smtpPassword}
            onChange={(ev) => set({ smtpPassword: ev.target.value })}
          />
          <SecretClear value={e.smtpPassword} onChange={(smtpPassword) => set({ smtpPassword })} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t.smtpTip}</p>

      <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.dkimTitle}</p>
          <p className="text-xs text-muted-foreground">{t.dkimDesc}</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email-tab-dkimSelectorLabel">{t.dkimSelectorLabel}</Label>
            <Input id="email-tab-dkimSelectorLabel"
              placeholder="mail"
              value={e.dkimSelector}
              onChange={(ev) => set({ dkimSelector: ev.target.value })}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email-tab-dkimKeyLabel">{t.dkimKeyLabel}</Label>
            <Input id="email-tab-dkimKeyLabel"
              type="password"
              name="dkim-private-key"
              autoComplete="new-password"
              data-1p-ignore
              data-lpignore="true"
              data-bwignore
              data-form-type="other"
              placeholder="-----BEGIN PRIVATE KEY-----"
              value={e.dkimPrivateKey}
              onChange={(ev) => set({ dkimPrivateKey: ev.target.value })}
            />
            <SecretClear value={e.dkimPrivateKey} onChange={(dkimPrivateKey) => set({ dkimPrivateKey })} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4">
        <p className="text-sm font-medium text-foreground">{t.dnsBoxTitle}</p>
        <ul className="flex flex-col gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <li>
            <span className="font-semibold text-foreground">SPF</span> — {t.dnsSpf}
          </li>
          <li>
            <span className="font-semibold text-foreground">DKIM</span> — {t.dnsDkim}
          </li>
          <li>
            <span className="font-semibold text-foreground">DMARC</span> — {t.dnsDmarc}
          </li>
          <li>
            <span className="font-semibold text-foreground">{t.dnsImportantLabel}</span> — {t.dnsImportant}
          </li>
        </ul>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <p className="text-sm font-medium text-foreground">{t.emailTestTitle}</p>
        <p className="text-xs text-muted-foreground">
          {t.emailTestDesc}
        </p>
        <div className="flex gap-2">
          <Input
            type="email"
            placeholder="email@example.com"
            aria-label="Email"
            value={testEmail}
            onChange={(ev) => setTestEmail(ev.target.value)}
            className="flex-1"
          />
          <Button onClick={handleTestEmail} disabled={sending || !canEdit} variant="outline">
            {sending ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
            <span className="ml-2">{t.emailTestButton}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
