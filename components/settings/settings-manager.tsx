'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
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
  Phone,
  MessageCircle,
  MessagesSquare,
  Power,
  Search,
  Bell,
  KeyRound,
  LayoutTemplate,
  RefreshCw,
  HardDrive,
  Receipt,
} from 'lucide-react'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { CLEAR_SECRET } from './secret-clear'
import type { AdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  updateStoreSettings,
  type StoreSettingsData,
} from '@/app/actions/settings-store'

import { SystemSection } from './system-tab'
import { GeneralSection } from './general-tab'
import { HomepageSection } from './homepage-tab'
import { SeoSection } from './seo-tab'
import { DesignSection } from './design-tab'
import { BrandingSection } from './branding-tab'
import { ContactsSection } from './contacts-tab'
import { WidgetSection } from './widget-tab'
import { ChatSection } from './chat-tab'
import { SocialSection } from './social-tab'
import { EmailSection } from './email-tab'
import { NotificationsSection } from './notifications-tab'
import { AdsSection } from './ads-tab'
import { GoogleAuthSection } from './google-auth-tab'
import { PromSection } from './prom-tab'
import { StorageSection } from './storage-tab'
import { CheckboxSection } from './checkbox-tab'

type Section =
  | 'general'
  | 'homepage'
  | 'seo'
  | 'design'
  | 'branding'
  | 'contacts'
  | 'widget'
  | 'chat'
  | 'social'
  | 'email'
  | 'notifications'
  | 'ads'
  | 'googleAuth'
  | 'prom'
  | 'storage'
  | 'checkbox'
  | 'system'

type SectionItem = { key: Section; label: string; icon: typeof Store }

// 15 tabs grouped under six headings so a setting is found by meaning,
// not by scanning a flat list.
function getSectionGroups(
  t: AdminDictionary['settings'],
): { label: string; items: SectionItem[] }[] {
  return [
    {
      label: t.groupStore,
      items: [
        { key: 'general', label: t.navGeneral, icon: Store },
        { key: 'homepage', label: t.navHomepage, icon: LayoutTemplate },
      ],
    },
    {
      label: t.groupAppearance,
      items: [
        { key: 'design', label: t.navDesign, icon: Palette },
        { key: 'branding', label: t.navBranding, icon: ImageIcon },
      ],
    },
    {
      label: t.groupContacts,
      items: [
        { key: 'contacts', label: t.navContacts, icon: Phone },
        { key: 'widget', label: t.navWidget, icon: MessageCircle },
        { key: 'chat', label: t.navChat, icon: MessagesSquare },
        { key: 'social', label: t.navSocial, icon: Share2 },
      ],
    },
    {
      label: t.groupMarketing,
      items: [
        { key: 'seo', label: t.navSeo, icon: Search },
        { key: 'ads', label: t.navAds, icon: BarChart3 },
        { key: 'prom', label: t.navProm, icon: RefreshCw },
      ],
    },
    {
      label: t.groupIntegrations,
      items: [
        { key: 'email', label: t.navEmail, icon: Mail },
        { key: 'notifications', label: t.navNotifications, icon: Bell },
        { key: 'googleAuth', label: t.navGoogleAuth, icon: KeyRound },
        { key: 'storage', label: t.navStorage, icon: HardDrive },
        { key: 'checkbox', label: t.navCheckbox, icon: Receipt },
      ],
    },
    {
      label: t.groupSystem,
      items: [{ key: 'system', label: t.navSystem, icon: Power }],
    },
  ]
}

function secretStored(sent: string, before: boolean | undefined): boolean {
  return sent === CLEAR_SECRET ? false : before === true || Boolean(sent.trim())
}

/** What the form shows after a save. The SMTP login is not hidden: an empty field looked like a lost one. */
export function withoutSecrets(d: StoreSettingsData, savedUser: string): StoreSettingsData {
  const { smtpUser } = d.emailSettings
  const login = smtpUser === CLEAR_SECRET ? '' : smtpUser.trim() ? smtpUser : savedUser
  return {
    ...d,
    emailSettings: { ...d.emailSettings, smtpUser: login, smtpPassword: '', dkimPrivateKey: '' },
    notifications: { ...d.notifications, telegramBotToken: '', telegramChatId: '' },
    googleAuth: { ...d.googleAuth, clientSecret: '' },
    prom: { ...d.prom, apiToken: '' },
    storage: { ...d.storage, secretAccessKey: '' },
    checkbox: { ...d.checkbox, licenseKey: '', pinCode: '' },
  }
}

export function SettingsManager({ initial }: { initial: StoreSettingsData }) {
  const { dict, canWrite } = useAdminI18n()
  const t = dict.settings
  const canEdit = canWrite('settings')
  const [data, setData] = useState<StoreSettingsData>(initial)
  const [saved, setSaved] = useState<StoreSettingsData>(initial)
  const [pending, startTransition] = useAdminTransition()
  const SECTION_GROUPS = getSectionGroups(t)
  // Other screens link to one section: /admin/settings?tab=homepage
  const asked = useSearchParams().get('tab')
  const [section, setSection] = useState<Section>(() => SECTION_GROUPS.flatMap((g) => g.items).find((i) => i.key === asked)?.key ?? 'general')

  function save() {
    startTransition(async () => {
      // Only what was edited here: a tab opened earlier must not write its old
      // copy of the other sections over newer changes.
      const changed = Object.fromEntries(
        Object.entries(data).filter(
          ([key, value]) => key !== 'secretsSaved' && JSON.stringify(value) !== JSON.stringify(saved[key as keyof StoreSettingsData]),
        ),
      ) as Partial<StoreSettingsData>
      const res = await updateStoreSettings(changed)
      if (res.success) {
        // The secrets are stored now: empty the fields, so that the next save
        // does not write (or erase) them again.
        const savedUser = saved.emailSettings.smtpUser
        setSaved(withoutSecrets(data, savedUser))
        setData((d) => ({
          ...withoutSecrets(d, savedUser),
          secretsSaved: {
            googleAuth: secretStored(data.googleAuth.clientSecret, d.secretsSaved?.googleAuth),
            prom: secretStored(data.prom.apiToken, d.secretsSaved?.prom),
          },
        }))
        toast.success(t.toastSettingsSaved)
      }
      else if ('needsMigration' in res && res.needsMigration) toast.error(t.toastNeedsMigration, { duration: 8000 })
      else toast.error(('error' in res && res.error) || t.toastSettingsSaveError)
    })
  }

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      {/*
        Decoy username/password pair. Chrome/Firefox/password managers pattern-match
        "a text field followed by a password field" as a login form and silently
        autofill it with the admin's own saved site credentials — which is exactly
        what happened to the Google OAuth Client ID/Secret and SMTP login/password
        fields below, despite them having autoComplete="off". Giving the browser a
        decoy pair to latch onto first stops it from touching the real fields.
      */}
      <div
        style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0, pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <input type="text" name="username" autoComplete="username" tabIndex={-1} readOnly />
        <input type="password" name="password" autoComplete="current-password" tabIndex={-1} readOnly />
      </div>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.pageTitle}</h1>
            {!canEdit && <Badge variant="secondary">{dict.common.readOnly}</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{t.pageSubtitle}</p>
        </div>
        <Button onClick={save} disabled={pending || !canEdit}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {t.saveButton}
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="flex flex-row flex-wrap gap-1 lg:flex-col">
          {SECTION_GROUPS.map((group) => (
            <div key={group.label} className="flex flex-row flex-wrap gap-1 lg:flex-col">
              <p className="hidden px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground first:pt-0 lg:block">
                {group.label}
              </p>
              {group.items.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setSection(s.key)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                    section === s.key
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <s.icon className="size-4" />
                  {s.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
          {section === 'general' && <GeneralSection data={data} setData={setData} t={t} />}
          {section === 'homepage' && <HomepageSection data={data} setData={setData} t={t} />}
          {section === 'seo' && <SeoSection data={data} setData={setData} t={t} />}
          {section === 'design' && <DesignSection data={data} setData={setData} t={t} />}
          {section === 'branding' && <BrandingSection data={data} setData={setData} t={t} />}
          {section === 'contacts' && <ContactsSection data={data} setData={setData} t={t} />}
          {section === 'widget' && <WidgetSection data={data} setData={setData} t={t} />}
          {section === 'chat' && <ChatSection data={data} setData={setData} t={t} />}
          {section === 'social' && <SocialSection data={data} setData={setData} t={t} />}
          {section === 'email' && (
            <EmailSection
              data={data}
              setData={setData}
              t={t}
              unsaved={JSON.stringify(data.emailSettings) !== JSON.stringify(saved.emailSettings)}
            />
          )}
          {section === 'notifications' && <NotificationsSection data={data} setData={setData} t={t} />}
          {section === 'ads' && <AdsSection data={data} setData={setData} t={t} />}
          {section === 'googleAuth' && <GoogleAuthSection data={data} setData={setData} t={t} />}
          {section === 'prom' && <PromSection data={data} setData={setData} t={t} />}
          {section === 'storage' && <StorageSection data={data} setData={setData} t={t} />}
          {section === 'checkbox' && <CheckboxSection data={data} setData={setData} t={t} />}
          {section === 'system' && <SystemSection t={t} />}
        </div>
      </div>
    </div>
  )
}
