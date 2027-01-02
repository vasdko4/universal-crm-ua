'use client'

import { copyText } from '@/lib/copy-text'
import { useRef, useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import Image from 'next/image'
import { stripTrailingSlashes } from '@/lib/text'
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

export function AdsSection({ data, setData, t }: SectionProps) {
  const { canWrite } = useAdminI18n()
  const canEdit = canWrite('settings')
  const g = data.googleAds
  const set = (patch: Partial<StoreSettingsData['googleAds']>) =>
    setData((d) => ({ ...d, googleAds: { ...d.googleAds, ...patch } }))

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <div className="flex items-center justify-between rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.convTitle}</p>
          <p className="text-xs text-muted-foreground">{t.convDesc}</p>
        </div>
        <Switch aria-label={t.convTitle} checked={g.enabled} disabled={!canEdit} onCheckedChange={(v) => set({ enabled: v })} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="ads-tab-conversionIdLabel">{t.conversionIdLabel}</Label>
        <Input id="ads-tab-conversionIdLabel"
          value={g.conversionId}
          placeholder="AW-XXXXXXXXX"
          onChange={(e) => set({ conversionId: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="ads-tab-conversionLabelLabel">{t.conversionLabelLabel}</Label>
        <Input id="ads-tab-conversionLabelLabel"
          value={g.conversionLabel}
          onChange={(e) => set({ conversionLabel: e.target.value })}
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.enhancedConvTitle}</p>
          <p className="text-xs text-muted-foreground">{t.enhancedConvDesc}</p>
        </div>
        <Switch
          aria-label={t.enhancedConvTitle}
          checked={g.enhancedConversionsEnabled}
          disabled={!canEdit}
          onCheckedChange={(v) => set({ enhancedConversionsEnabled: v })}
        />
      </div>

      <div className="border-t border-border pt-5">
        <div className="flex items-center justify-between rounded-lg border border-border p-4">
          <div>
            <p className="text-sm font-medium text-foreground">{t.gaTitle}</p>
            <p className="text-xs text-muted-foreground">{t.gaDesc}</p>
          </div>
          <Switch aria-label={t.gaTitle} checked={g.gaEnabled} disabled={!canEdit} onCheckedChange={(v) => set({ gaEnabled: v })} />
        </div>
        <div className="mt-3 flex flex-col gap-2">
          <Label htmlFor="ads-tab-gaMeasurementLabel">{t.gaMeasurementLabel}</Label>
          <Input id="ads-tab-gaMeasurementLabel"
            value={g.gaMeasurementId}
            placeholder="G-XXXXXXXXXX"
            onChange={(e) => set({ gaMeasurementId: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">{t.gaHint}</p>
          {/* Audit P2 (3.4.96): the server-side GA4 purchase (Measurement
              Protocol) is NOT deduplicated against this browser pixel — with
              GA4_MEASUREMENT_ID / GA4_API_SECRET set on the server, every
              purchase counts twice until the dedup design lands. */}
          <p className="text-xs text-muted-foreground">{t.gaServerHint}</p>
        </div>
      </div>

      <div className="rounded-lg border border-border p-4">
        <p className="text-sm font-medium text-foreground">{t.merchantTitle}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t.merchantDesc}</p>
        <MerchantFeedUrl siteUrl={data.seo.siteUrl} t={t} />
        <p className="mt-2 text-xs text-muted-foreground">{t.merchantLocaleNote}</p>
        <MerchantFeedFields data={data} setData={setData} t={t} />
        <div className="mt-4 flex flex-col gap-2">
          <Label htmlFor="reviews-merchant-id">{t.reviewsMerchantIdLabel}</Label>
          <Input
            id="reviews-merchant-id"
            inputMode="numeric"
            value={g.reviewsMerchantId}
            onChange={(e) => set({ reviewsMerchantId: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">{t.reviewsMerchantIdHint}</p>
        </div>
      </div>
    </div>
  )
}

function MerchantFeedFields({ data, setData, t }: SectionProps) {
  const m = data.merchantFeed
  const set = (patch: Partial<StoreSettingsData['merchantFeed']>) =>
    setData((d) => ({ ...d, merchantFeed: { ...d.merchantFeed, ...patch } }))

  return (
    <div className="mt-4 flex flex-col gap-4 border-t border-border pt-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="ads-tab-merchantCategoryLabel">{t.merchantCategoryLabel}</Label>
        <Input id="ads-tab-merchantCategoryLabel"
          value={m.googleProductCategory}
          placeholder={t.merchantCategoryPlaceholder}
          onChange={(e) => set({ googleProductCategory: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">{t.merchantCategoryHint}</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="ads-tab-merchantShippingPriceLabel">{t.merchantShippingPriceLabel}</Label>
          <Input id="ads-tab-merchantShippingPriceLabel"
            value={m.shippingPrice}
            placeholder={t.merchantShippingPricePlaceholder}
            onChange={(e) => set({ shippingPrice: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="ads-tab-merchantShippingCountryLabel">{t.merchantShippingCountryLabel}</Label>
          <Input id="ads-tab-merchantShippingCountryLabel"
            value={m.shippingCountry}
            placeholder="UA"
            onChange={(e) => set({ shippingCountry: e.target.value.toUpperCase().slice(0, 2) })}
          />
        </div>
      </div>
    </div>
  )
}

function MerchantFeedUrl({ siteUrl, t }: { siteUrl: string; t: AdminDictionary['settings'] }) {
  const origin = useClientOrigin()
  const base = siteUrl?.trim() || origin
  const feeds = [
    { label: 'Google Merchant', path: '/feed/google-merchant.xml' },
    { label: 'Facebook / Instagram', path: '/feed/meta.xml' },
    { label: 'TikTok', path: '/feed/tiktok.xml' },
  ]

  return (
    <div className="mt-2 flex flex-col gap-2">
      {feeds.map((feed) => {
        const url = base ? `${stripTrailingSlashes(base)}${feed.path}` : ''
        return (
          <div key={feed.path} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <span className="w-full shrink-0 sm:w-36 text-xs text-muted-foreground">{feed.label}</span>
            <Input readOnly aria-label={`${feed.label}: URL`} value={url} className="min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                // Without HTTPS there is no clipboard; the URL stays visible for manual copy.
                Promise.resolve()
                  .then(() => copyText(url))
                  .then(() => toast.success(t.toastCopied))
                  .catch(() => toast.error(t.toastCopyFailed))
              }}
            >
              {t.copyButton}
            </Button>
          </div>
        )
      })}
    </div>
  )
}
