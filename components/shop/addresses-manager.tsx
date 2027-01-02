'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, Plus, Pencil, Trash2, Star, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useI18n } from '@/lib/i18n/client'
import {
  saveUserAddress,
  deleteUserAddress,
  setDefaultAddress,
  type UserAddress,
} from '@/app/actions/addresses'
import { cn } from '@/lib/utils'
import { formatUaPhoneInput } from '@/lib/shop/phone'
import { SectionHeader, EmptyState } from '@/components/shop/account/account-ui'

type FormState = {
  id?: number
  label: string
  firstName: string
  lastName: string
  phone: string
  deliveryMethod: string
  city: string
  branch: string
  branchType: string
  postIndex: string
  isDefault: boolean
}

const emptyForm: FormState = {
  label: '',
  firstName: '',
  lastName: '',
  phone: '',
  deliveryMethod: 'nova_poshta',
  city: '',
  branch: '',
  branchType: 'branch',
  postIndex: '',
  isDefault: false,
}

/** `methods`: codes of the delivery methods the shop has switched on. */
export function AddressesManager({ initialAddresses, methods }: { initialAddresses: UserAddress[]; methods: string[] }) {
  const { dict } = useI18n()
  const t = dict.account
  const router = useRouter()
  const [editing, setEditing] = useState<FormState | null>(null)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const isUkr = editing?.deliveryMethod === 'ukrposhta'
  const isCourier = editing?.deliveryMethod === 'courier' || editing?.deliveryMethod === 'np_courier'
  const methodName = (code: string) =>
    code === 'ukrposhta' ? t.ukrposhta : code === 'courier' ? dict.checkout.mCourier : code === 'np_courier' ? dict.checkout.mNpCourier : t.novaPoshta
  const offered = ['nova_poshta', 'ukrposhta', 'np_courier', 'courier'].filter((code) => methods.includes(code))

  function startAdd() {
    setFormError(null)
    setEditing({ ...emptyForm, deliveryMethod: offered[0] ?? emptyForm.deliveryMethod })
  }

  function startEdit(a: UserAddress) {
    setFormError(null)
    setEditing({
      id: a.id,
      label: a.label ?? '',
      firstName: a.firstName,
      lastName: a.lastName ?? '',
      phone: a.phone,
      deliveryMethod: a.deliveryMethod,
      city: a.city ?? '',
      branch: a.branch ?? '',
      branchType: a.branchType ?? 'branch',
      postIndex: a.postIndex ?? '',
      isDefault: a.isDefault,
    })
  }

  async function save() {
    if (!editing) return
    if (!editing.firstName.trim() || !editing.phone.trim()) {
      setFormError(t.genericError)
      return
    }
    setFormError(null)
    setSaving(true)
    const res = await saveUserAddress({
      id: editing.id,
      label: editing.label || null,
      firstName: editing.firstName,
      lastName: editing.lastName || null,
      phone: editing.phone,
      deliveryMethod: editing.deliveryMethod,
      city: editing.city || null,
      // Only the field of the chosen carrier: the other one may keep a value
      // from before the method was switched.
      branch: isUkr ? null : editing.branch || null,
      branchType: isUkr || isCourier ? null : editing.branchType,
      postIndex: isUkr ? editing.postIndex || null : null,
      isDefault: editing.isDefault,
    }).catch(() => ({ ok: false }))
    setSaving(false)
    if (res.ok) {
      setFormError(null)
      setEditing(null)
      router.refresh()
    } else {
      setFormError(t.genericError)
    }
  }

  async function remove(id: number) {
    if (!window.confirm(t.deleteConfirm)) return
    setFormError(null)
    setBusyId(id)
    const res = await deleteUserAddress(id).catch(() => ({ ok: false }))
    if (!res.ok) setFormError(t.genericError)
    setBusyId(null)
    router.refresh()
  }

  async function makeDefault(id: number) {
    setBusyId(id)
    const res = await setDefaultAddress(id).catch(() => ({ ok: false }))
    if (!res.ok) setFormError(t.genericError)
    setBusyId(null)
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionHeader
        title={t.addressesTitle}
        description={t.addressesDescription}
        action={
          !editing ? (
            <Button onClick={startAdd} className="shrink-0 gap-1">
              <Plus className="size-4" /> {t.addAddress}
            </Button>
          ) : undefined
        }
      />

      {formError && !editing && (
        <p className="text-sm text-destructive" role="alert">
          {formError}
        </p>
      )}

      {editing && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold text-foreground">
            {editing.id ? t.editAddress : t.addAddress}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1 sm:col-span-2">
              <Label htmlFor="address-label">{t.addressLabel}</Label>
              <Input
                id="address-label"
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                placeholder={t.addressLabelPlaceholder}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="address-first-name">{t.firstName}</Label>
              <Input
                id="address-first-name"
                value={editing.firstName}
                onChange={(e) => setEditing({ ...editing, firstName: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="address-last-name">{t.lastName}</Label>
              <Input
                id="address-last-name"
                value={editing.lastName}
                onChange={(e) => setEditing({ ...editing, lastName: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1 sm:col-span-2">
              <Label htmlFor="address-phone">{t.phone}</Label>
              <Input
                id="address-phone"
                value={editing.phone}
                inputMode="tel"
                onChange={(e) => setEditing({ ...editing, phone: formatUaPhoneInput(e.target.value) })}
                placeholder="+380 XX XXX XX XX"
              />
            </div>
            <div className="flex flex-col gap-1 sm:col-span-2">
              <Label>{t.deliveryMethod}</Label>
              <div className="grid grid-cols-2 gap-2">
                {/* The method of a saved address stays in the list, even when the shop has switched it off. */}
                {[...new Set([...offered, editing.deliveryMethod])].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setEditing({ ...editing, deliveryMethod: code })}
                    className={cn(
                      'rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                      editing.deliveryMethod === code
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border text-muted-foreground hover:bg-muted',
                    )}
                  >
                    {methodName(code)}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="address-city">{t.city}</Label>
              <Input
                id="address-city"
                value={editing.city}
                onChange={(e) => setEditing({ ...editing, city: e.target.value })}
              />
            </div>
            {isUkr ? (
              <div className="flex flex-col gap-1">
                <Label htmlFor="address-index">{t.postIndex}</Label>
                <Input
                  id="address-index"
                  value={editing.postIndex}
                  inputMode="numeric"
                  onChange={(e) => setEditing({ ...editing, postIndex: e.target.value })}
                />
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <Label htmlFor="address-branch">{isCourier ? dict.checkout.courierAddress : t.branch}</Label>
                <Input
                  id="address-branch"
                  value={editing.branch}
                  onChange={(e) => setEditing({ ...editing, branch: e.target.value })}
                />
              </div>
            )}
            {formError && (
              <p className="text-sm text-destructive sm:col-span-2" role="alert">
                {formError}
              </p>
            )}
            <label className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={editing.isDefault}
                onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })}
                className="size-4 rounded border-border"
              />
              <span className="text-sm text-foreground">{t.setDefault}</span>
            </label>
          </div>
          <div className="mt-5 flex gap-2">
            <Button onClick={save} disabled={saving} className="gap-1">
              {saving && <Loader2 className="size-4 animate-spin" />}
              {saving ? t.saving : t.save}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>
              {t.cancel}
            </Button>
          </div>
        </div>
      )}

      {!editing && initialAddresses.length === 0 && (
        <EmptyState
          icon={MapPin}
          title={t.addressesEmpty}
          action={
            <Button onClick={startAdd} className="gap-1">
              <Plus className="size-4" /> {t.addAddress}
            </Button>
          }
        />
      )}

      {!editing && initialAddresses.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {initialAddresses.map((a) => (
            <div
              key={a.id}
              className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="size-4 text-primary" />
                  <span className="font-semibold text-foreground">
                    {a.label || a.city || t.navAddresses}
                  </span>
                </div>
                {a.isDefault && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {t.defaultBadge}
                  </span>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                <p className="text-foreground">
                  {a.firstName} {a.lastName}
                </p>
                <p>{a.phone}</p>
                <p>
                  {methodName(a.deliveryMethod)}
                  {a.city ? `, ${a.city}` : ''}
                  {a.branch ? `, ${a.branch}` : ''}
                  {a.postIndex ? `, ${a.postIndex}` : ''}
                </p>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {!a.isDefault && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1 px-2 text-xs"
                    disabled={busyId === a.id}
                    onClick={() => makeDefault(a.id)}
                  >
                    <Star className="size-3.5" /> {t.setDefault}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 px-2 text-xs"
                  onClick={() => startEdit(a)}
                >
                  <Pencil className="size-3.5" /> {t.editAddress}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 px-2 text-xs text-destructive hover:text-destructive"
                  disabled={busyId === a.id}
                  onClick={() => remove(a.id)}
                >
                  {busyId === a.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  {t.deleteAddress}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
