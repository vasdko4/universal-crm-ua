'use client'

import { readStored, writeStored } from '@/lib/browser-storage'
import { cartLineNote } from '@/lib/shop/preorder'
import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { looksLikeEmail } from '@/lib/text'
import Image from 'next/image'
import {
  User,
  Truck,
  CreditCard,
  Loader2,
  Check,
  Search,
  ShoppingBag,
  Banknote,
  FileText,
  PhoneCall,
  ChevronRight,
  Minus,
  Plus,
  X,
  MapPin,
  Tag,
  Trash2,
  Lock,
  ShieldCheck,
  RotateCcw,
  Package,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useCart, formatPrice } from '@/lib/shop/cart-context'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { searchCities, searchWarehouses } from '@/app/actions/nova-poshta'
import { createStorefrontOrder, type CheckoutResult } from '@/app/actions/shop'
import { saveAbandonedCart } from '@/app/actions/abandoned-carts'
import { validatePromoCode, previewAutomaticDiscount } from '@/app/actions/promotions'
import { saveUserAddress, deleteUserAddress, type UserAddress } from '@/app/actions/addresses'
import { toast } from 'sonner'
import { useSession } from '@/lib/auth-client'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'
import { GoogleAdsPurchase, trackBeginCheckout, trackAddShippingInfo, trackAddPaymentInfo } from '@/components/shop/google-ads'
import { GoogleReviewsOptIn } from '@/components/shop/google-reviews-optin'
import { latestCode } from '@/lib/shop/wheel-storage'
import { checkCourierZone, searchCourierAddress, searchStreets } from '@/app/actions/courier'
import type { ZoneAnswer } from '@/lib/delivery/courier-zone'
import { formatDoorAddress, parseDoorAddress } from '@/lib/delivery/door-address'
import { AddressInput } from '@/components/shop/address-input'
import { hasNovaPoshta } from '@/lib/shop/promises'
import { quoteDelivery, type DeliveryPrice } from '@/lib/shop/delivery-price'
import { savePendingOrder } from '@/lib/shop/pending-order'
import { readLastSubmit, saveLastSubmit } from '@/lib/shop/last-submit'
import { cents, combineDiscounts } from '@/lib/shop/combine-discounts'
import { formatUaPhoneInput, normalizeUaPhone } from '@/lib/shop/phone'
import { CopyRequisites } from '@/components/shop/copy-requisites'
import { formatRequisitesPreview } from '@/lib/payments/public-requisites'
import { newUuid } from '@/lib/uuid'

// A3: retries for a checkout whose gateway invoice is still being created
// by a parallel request (the server already waited ~12s inside
// buildIdempotentCheckoutResult; these are extra attempts before falling
// back to the pay-page link).
const RETRYABLE_CHECKOUT_ATTEMPTS = 3
const RETRYABLE_CHECKOUT_DELAY_MS = 2000

/** A3: the order exists, but its gateway invoice is still being created. */
function isRetryableCheckoutResult(
  r: CheckoutResult,
): r is Extract<CheckoutResult, { retryable: true }> {
  return !r.success && 'retryable' in r && r.retryable
}

// No `config` here on purpose — that column holds admin secrets (Nova Poshta
// apiKey, bank IBAN/EDRPOU). See app/(shop)/checkout/page.tsx for why it must
// never cross the Server->Client Component boundary on this page.
type Method = {
  code: string
  name: string
  requisites?: import('@/lib/payments/public-requisites').PublicRequisites | null
  deliveryPrice?: DeliveryPrice
  courier?: { cash: boolean; search: boolean; note: string; zone: boolean; cities: string[] }
}

type NpCity = { ref: string; name: string; area: string; deliveryCityRef: string }
type NpWarehouse = { ref: string; name: string; number: string }

export function CheckoutFlow({
  deliveryMethods,
  paymentMethods,
  buyNow = false,
  savedAddresses = [],
  gaId,
  conversionId,
  conversionLabel,
  enhancedConversions = false,
  reviewsMerchantId,
  minOrder,
  initialPhone,
  initialName,
  initialEmail,
  texts,
}: {
  deliveryMethods: Method[]
  paymentMethods: Method[]
  buyNow?: boolean
  savedAddresses?: UserAddress[]
  gaId?: string
  conversionId?: string
  conversionLabel?: string
  enhancedConversions?: boolean
  reviewsMerchantId?: string
  minOrder?: { enabled: boolean; amount: number }
  initialPhone?: string
  initialName?: string
  initialEmail?: string
  /** Words of the owner from the constructor; `trust` null = no phrases under the button, empty = the usual ones. */
  texts: { delivery: string; payment: string; trust: string[] | null; services: string[] }
}) {
  const router = useRouter()
  const { dict, locale } = useI18n()
  const { data: session } = useSession()
  const isLoggedIn = !!session?.user
  const t = dict.checkout
  const lp = (p: string) => localizedPath(p, locale)

  // Localize well-known delivery/payment methods by code; fall back to the DB name for custom ones.
  const [delivery, setDelivery] = useState<string>(deliveryMethods[0]?.code ?? '')
  const isCourier = delivery === 'courier'
  const courier = deliveryMethods.find((m) => m.code === 'courier')?.courier
  const courierSearch = !!courier?.search
  // With a price of the shop the buyer does not pay Nova Poshta.
  const npCourierText = deliveryMethods.some((m) => m.code === 'np_courier' && m.deliveryPrice?.price == null && m.deliveryPrice?.freeFrom == null) ? t.npCourierSubtitle : t.npCourierFixed
  const usualTrust = [t.trustFreeShipping, t.trustReturn, t.trustSecurePayment].map((text, i) => ({ text, Icon: TRUST_ICONS[i] }))
  const trust = texts.trust?.length
    ? texts.trust.map((text, i) => ({ text, Icon: TRUST_ICONS[i] }))
    : texts.trust === null ? [] : usualTrust.slice(hasNovaPoshta(deliveryMethods) ? 0 : 1)
  const npFallback = ['np_courier', 'nova_poshta'].find((code) => deliveryMethods.some((m) => m.code === code)) ?? delivery
  const methodLabel = (code: string, fallback: string) => {
    const map: Record<string, string> = {
      nova_poshta: t.mNovaPoshta,
      ukrposhta: t.mUkrposhta,
      courier: t.mCourier,
      np_courier: t.mNpCourier,
      cod: isCourier ? t.mCodCourier : t.mCod,
      online: t.mOnline,
      requisites: t.mRequisites,
    }
    return map[code] ?? fallback
  }

  const {
    items: cartItems,
    isReady: cartReady,
    setQuantity,
    remove,
    clear,
    buyNowItem,
    setBuyNowQuantity,
    clearBuyNow,
    preorderDays,
  } = useCart()

  // In express "Купить сейчас" mode we check out ONLY the buy-now item and never
  // touch the cart. Otherwise we check out the whole cart.
  const items = useMemo(
    () => (buyNow ? (buyNowItem ? [buyNowItem] : []) : cartItems),
    [buyNow, buyNowItem, cartItems],
  )
  const subtotal = useMemo(() => cents(items.reduce((s, i) => s + i.price * i.quantity, 0)), [items])
  const totalItems = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items])

  // GA4 begin_checkout: fired once per checkout-page visit with a non-empty
  // cart/buy-now item, so the funnel between "add to cart" and "purchase" is
  // no longer a blind spot in reporting.
  const beginCheckoutFired = useRef(false)
  useEffect(() => {
    if (beginCheckoutFired.current || items.length === 0) return
    beginCheckoutFired.current = true
    trackBeginCheckout(
      gaId,
      items.map((i) => ({ id: i.id, variantId: i.variantId, name: i.name, price: i.price, quantity: i.quantity })),
    )
  }, [gaId, items])

  // Store-wide minimum order amount (Настройки → Общие). This is a UX
  // convenience only — the server re-checks it authoritatively in
  // createStorefrontOrder, so it can't be bypassed by editing client state.
  const minOrderShortfall =
    minOrder?.enabled && minOrder.amount > 0 ? Math.max(0, minOrder.amount - subtotal) : 0
  const belowMinOrder = minOrderShortfall > 0

  // Route quantity edits / removal to the right store depending on the mode.
  const updateQty = (key: string, quantity: number) => {
    if (buyNow) setBuyNowQuantity(quantity)
    else setQuantity(key, quantity)
  }
  const removeItem = (key: string) => {
    if (buyNow) clearBuyNow()
    else remove(key)
  }

  // Per-field validation errors displayed inline below inputs.
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({})
  const clearFieldError = (field: string) =>
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: null } : prev))

  // Promo code state. `applied` holds the validated preview from the server.
  const [promoInput, setPromoInput] = useState('')
  const [promoChecking, setPromoChecking] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [applied, setApplied] = useState<{ code: string; name: string; discount: number; discountType: 'percentage' | 'fixed'; noStacking: boolean } | null>(null)

  // A code won on the wheel or in a game waits in the field; the buyer applies it.
  useEffect(() => {
    const won = latestCode(Date.now())
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (won) setPromoInput((typed) => typed || won)
  }, [])

  // Automatic ("type: discount") promotion — applies with no code needed, so
  // it's looked up/previewed automatically whenever the cart changes rather
  // than via a user action like the promo code above.
  const [autoDiscount, setAutoDiscount] = useState<{ name: string; discount: number; discountType: 'percentage' | 'fixed'; noStacking: boolean } | null>(null)

  const promoLines = useMemo(
    () => items.map((i) => ({ productId: i.id, price: i.price, quantity: i.quantity })),
    [items],
  )

  useEffect(() => {
    let cancelled = false
    previewAutomaticDiscount(promoLines)
      .then((res) => {
        if (cancelled || (!res.ok && res.rateLimited)) return
        setAutoDiscount(res.ok ? { name: res.name, discount: res.discount, discountType: res.discountType, noStacking: res.noStacking } : null)
      })
      .catch(() => {
        // Preview only — the authoritative discount is computed at order
        // creation; on a transient failure show no automatic discount.
        if (!cancelled) setAutoDiscount(null)
      })
    return () => {
      cancelled = true
    }
  }, [promoLines])

  // Either side of a promo-code + automatic-discount combo can veto stacking:
  // when that happens only the larger discount is used (never both, never
  // silently the smaller one) — this must mirror createStorefrontOrder's
  // authoritative combination logic exactly so the preview never overstates
  // the total the customer will actually pay.
  const combined = combineDiscounts(subtotal, applied, autoDiscount)
  const discount = combined.total
  const deliveryQuote = quoteDelivery(
    deliveryMethods.find((m) => m.code === delivery)?.deliveryPrice ?? { price: null, freeFrom: null },
    cents(subtotal - discount),
  )
  const total = Math.max(0, subtotal - discount) + deliveryQuote.cost

  async function applyPromo() {
    const code = promoInput.trim()
    if (!code) return
    setPromoChecking(true)
    setPromoError(null)
    try {
      const res = await validatePromoCode(code, promoLines)
      if (!res.ok) {
        setApplied(null)
        setPromoError(res.error)
        return
      }
      setApplied({ code: res.code, name: res.name, discount: res.discount, discountType: res.discountType, noStacking: res.noStacking })
    } catch {
      setPromoError(dict.account.genericError)
    } finally {
      setPromoChecking(false)
    }
  }

  function removePromo() {
    setApplied(null)
    setPromoInput('')
    setPromoError(null)
  }

  // Re-validate an applied promo whenever the cart contents change so the
  // preview discount always matches the current basket.
  useEffect(() => {
    if (!applied) return
    let cancelled = false
    validatePromoCode(applied.code, promoLines)
      .then((res) => {
        if (cancelled) return
        if (!res.ok) {
          // Too many checks says nothing about the code: the order re-checks it.
          if (res.rateLimited) return
          setApplied(null)
          setPromoError(res.error)
        } else {
          setApplied({ code: res.code, name: res.name, discount: res.discount, discountType: res.discountType, noStacking: res.noStacking })
        }
      })
      .catch(() => {
        // Transient failure — keep the applied promo; it is re-validated
        // authoritatively when the order is created.
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promoLines])

  // Pre-fill from the logged-in user's account (phone/name/email).
  const [firstName, setFirstName] = useState(() => (initialName ?? '').trim().split(/\s+/)[0] ?? '')
  const [lastName, setLastName] = useState(() => (initialName ?? '').trim().split(/\s+/).slice(1).join(' ') ?? '')
  const [phone, setPhone] = useState(() => (initialPhone ? formatUaPhoneInput(initialPhone) : '+380'))
  const [email, setEmail] = useState(initialEmail ?? '')

  // Auto-format Ukrainian phone: +380 XX XXX XX XX
  const handlePhoneChange = (raw: string) => {
    clearFieldError('phone')
    setPhone(formatUaPhoneInput(raw))
  }
  const [note, setNote] = useState('')
  const [services, setServices] = useState<string[]>([])

  // Logged-in customers never type their email: it is taken from the account
  // and the field is hidden. The session loads asynchronously, so adjust the
  // field during render as soon as it becomes available (rather than in an
  // effect) — this is React's recommended pattern for syncing state to a
  // prop/value that changed since the last render.
  const [syncedSessionEmail, setSyncedSessionEmail] = useState<string | null>(null)
  if (session?.user?.email && session.user.email !== syncedSessionEmail) {
    setSyncedSessionEmail(session.user.email)
    setEmail(session.user.email)
  }

  const [payment, setPayment] = useState<string>('')

  // Nova Poshta city/warehouse selection
  const [cityQuery, setCityQuery] = useState('')
  const [cities, setCities] = useState<NpCity[]>([])
  const [city, setCity] = useState<NpCity | null>(null)
  const [warehouses, setWarehouses] = useState<NpWarehouse[]>([])
  const [warehouse, setWarehouse] = useState<NpWarehouse | null>(null)
  const [loadingCities, setLoadingCities] = useState(false)
  /** The text the search found nothing for (or could not run): it can be used as typed. */
  const [unknownCity, setUnknownCity] = useState('')
  const [loadingWh, setLoadingWh] = useState(false)
  // Nova Poshta point type + free-text branch/postomat field with suggestions.
  const [branchType, setBranchType] = useState<'branch' | 'postomat'>('branch')
  const [branchQuery, setBranchQuery] = useState('')
  const [branchFocused, setBranchFocused] = useState(false)

  // Ukrposhta manual fields
  const [upCity, setUpCity] = useState('')
  const [upIndex, setUpIndex] = useState('')

  // Saved-address autofill (for logged-in customers).
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null)
  const [saveAddr, setSaveAddr] = useState(false)
  const [courierAddress, setCourierAddress] = useState('')
  const [courierFlat, setCourierFlat] = useState('')
  const [street, setStreet] = useState('')
  const [house, setHouse] = useState('')
  /** The last answer about the zone and the address it was about. */
  const [zone, setZone] = useState<{ at: string; answer: ZoneAnswer | null } | null>(null)

  // Locally managed copy of saved addresses so we can remove one without a
  // full page reload.
  const [addresses, setAddresses] = useState<UserAddress[]>(savedAddresses)
  const [deletingAddressId, setDeletingAddressId] = useState<number | null>(null)

  const removeAddress = async (id: number) => {
    setDeletingAddressId(id)
    try {
      const res = await deleteUserAddress(id)
      if (res.ok) {
        setAddresses((prev) => prev.filter((a) => a.id !== id))
        if (selectedAddressId === id) setSelectedAddressId(null)
        toast.success(dict.account.addressDeleted)
      } else {
        toast.error(dict.account.genericError)
      }
    } catch {
      toast.error(dict.account.genericError)
    } finally {
      setDeletingAddressId(null)
    }
  }

  // Populate contact + delivery fields from a saved address.
  const applyAddress = (a: UserAddress) => {
    setSelectedAddressId(a.id)
    setFirstName(a.firstName || '')
    setLastName(a.lastName || '')
    if (a.phone) setPhone(formatUaPhoneInput(a.phone))
    // The shop may have switched this method off since the address was saved.
    const saved = a.deliveryMethod || 'nova_poshta'
    if (deliveryMethods.some((m) => m.code === saved)) setDelivery(saved)
    if (a.deliveryMethod === 'ukrposhta') {
      setUpCity(a.city || '')
      setUpIndex(a.postIndex || '')
    } else if (a.deliveryMethod === 'courier' || a.deliveryMethod === 'np_courier') {
      const parts = parseDoorAddress(a.branch || '')
      setCourierAddress([a.city, a.branch].filter(Boolean).join(', '))
      setStreet(parts.street)
      setHouse(parts.house)
      // The line for Google already holds the flat.
      setCourierFlat(courierSearch ? '' : parts.flat)
      setCityQuery(a.city || '')
      setCity(a.city ? { ref: a.cityRef || '', name: a.city, area: a.city, deliveryCityRef: '' } : null)
    } else {
      // Nova Poshta: prefill the free-text city + branch fields.
      // A branch picked for the previous address must not go with this one.
      setWarehouse(null)
      setWarehouses([])
      // Suggestions typed for before would stay open over the filled form.
      setCities([])
      setCityQuery(a.city || '')
      setCity(a.city ? { ref: a.cityRef || '', name: a.city, area: '', deliveryCityRef: a.cityRef || '' } : null)
      if (a.branchType === 'postomat' || a.branchType === 'branch') {
        setBranchType(a.branchType)
      }
      setBranchQuery(a.branch || '')
    }
  }

  // Auto-apply the default saved address on first load (nothing selected yet).
  // Done as a render-time adjustment (not an effect) since it's a one-time
  // derivation from the initial `addresses` prop, not a subscription to an
  // external system.
  const [addressAutofilled, setAddressAutofilled] = useState(false)
  if (!addressAutofilled && addresses.length > 0) {
    setAddressAutofilled(true)
    const def = addresses.find((a) => a.isDefault) ?? addresses[0]
    if (def) applyAddress(def)
  }

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<CheckoutResult & { success: true } | null>(null)
  // A3: the order exists but its gateway invoice is still being created by
  // a parallel request — show the "payment link is being created" panel
  // (with a link to the pay page) instead of the thank-you screen.
  const [paymentLinkPending, setPaymentLinkPending] = useState<{ orderNumber: string } | null>(null)
  // Snapshot of the ordered items + delivery captured before the cart is cleared,
  // so the confirmation screen can show what the customer actually ordered.
  const [orderSnapshot, setOrderSnapshot] = useState<{
    items: { id: number; variantId?: number | null; name: string; price: number; quantity: number; image?: string | null; variantLabel?: string | null }[]
    deliveryLabel: string
    deliveryPlace?: string
    preorderDays?: number
  } | null>(null)

  const isNova = delivery === 'nova_poshta'
  const isUkr = delivery === 'ukrposhta'
  const isNpCourier = delivery === 'np_courier'
  // City, street and house from the Nova Poshta directory: always for its own courier, for ours when there is no Google.
  const isDoorForm = isNpCourier || (isCourier && !courierSearch)
  const toDoor = isNpCourier || isCourier
  const needsNpCity = isNova || isDoorForm
  const doorLine = isDoorForm ? formatDoorAddress({ street, house, flat: '' }) : courierAddress.trim()
  const doorPlace = [doorLine, courierFlat.trim()].filter(Boolean).join(', ')
  const doorFilled = isDoorForm ? !!city && !!street.trim() && !!house.trim() : !!courierAddress.trim()
  const cityKey = city?.ref || city?.name || ''
  const zoneAt = isDoorForm ? `${cityKey}|${street.trim()}` : courierAddress.trim()
  const zoneAnswer = isCourier && courier?.zone && zone?.at === zoneAt ? zone.answer : null
  const isOutside = zoneAnswer?.status === 'outside'

  /** Asks once about each address; the order is checked again by the server. */
  async function askZone(at = zoneAt, streetNow = street): Promise<ZoneAnswer | null> {
    if (!isCourier || !courier?.zone || at.length < 4) return null
    if (zone?.at === at && zone.answer) return zone.answer
    setZone({ at, answer: null })
    const place = isDoorForm ? { city: city?.name, cityRef: city?.ref, street: streetNow } : { address: at }
    const answer = await checkCourierZone(place).catch((): ZoneAnswer => ({ status: 'unknown' }))
    setZone((z) => (z?.at === at ? { at, answer } : z))
    return answer
  }

  /** Outside of our zone the same address goes to Nova Poshta. */
  function sendByNovaPoshta() {
    if (!isDoorForm && zoneAnswer) {
      setStreet(zoneAnswer.street ?? '')
      setHouse(zoneAnswer.house ?? '')
      setCity(null)
      setCityQuery(zoneAnswer.city ?? '')
    }
    setFieldErrors({})
    setError(null)
    setDelivery(npFallback)
  }

  // A delivery is "branch based" when it ships to a Nova Poshta / Ukrposhta
  // office. Cash-on-delivery (наложенный платёж) is only allowed for those.
  const branchDelivery = delivery === 'nova_poshta' || delivery === 'np_courier' || delivery === 'ukrposhta'

  // And for the courier when the owner lets them take money.
  const allowsCod = branchDelivery || (isCourier && !!courier?.cash)
  const availablePayments = useMemo(() => {
    return paymentMethods.filter((m) => (m.code === 'cod' ? allowsCod : true))
  }, [paymentMethods, allowsCod])

  // Pick a sane default payment, and clear an invalid one when rules change.
  // Adjusted during render (idempotent: only fires when the current value is
  // actually invalid) rather than in an effect.
  if (payment && availablePayments.length === 0) setPayment('')
  if (availablePayments.length > 0 && (!payment || !availablePayments.some((m) => m.code === payment))) {
    setPayment(availablePayments[0].code)
  }

  // Checkout-step completion, sequential: a step only counts as done when its
  // own fields are filled AND every previous step is done. Delivery/payment
  // have preselected defaults, so without the sequential gate later steps
  // showed as done before the visitor had entered anything at all. Shared by
  // the progress stepper below and by the add_shipping_info analytics event.
  const step1Done = !!firstName.trim() && !!lastName.trim() && !!normalizeUaPhone(phone)
  const step2Done =
    step1Done &&
    !!delivery &&
    (isNova ? !!city && !!branchQuery.trim() : isUkr ? !!upCity.trim() && !!upIndex.trim() : !toDoor || (doorFilled && !isOutside))
  const step3Done = step2Done && !!payment

  // GA4 add_shipping_info: fired once per checkout-page visit when the
  // delivery step is complete, same once-per-visit dedup as begin_checkout
  // (ref guard below). Completes the funnel between "begin_checkout" and
  // "purchase" in GA4/Ads reporting.
  const shippingInfoFired = useRef(false)
  useEffect(() => {
    if (shippingInfoFired.current || !step2Done || items.length === 0) return
    shippingInfoFired.current = true
    trackAddShippingInfo(
      gaId,
      items.map((i) => ({ id: i.id, variantId: i.variantId, name: i.name, price: i.price, quantity: i.quantity })),
      {
        shippingTier: methodLabel(delivery, deliveryMethods.find((m) => m.code === delivery)?.name ?? delivery),
        coupon: applied?.code,
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gaId, step2Done, items, delivery, deliveryMethods, applied])

  // GA4 add_payment_info: fired once per checkout-page visit when the visitor
  // explicitly picks a payment method, same once-per-visit dedup. The payment
  // defaults to the first available method on render, so this only fires on
  // real user selection — never before the visitor made a choice.
  const paymentInfoFired = useRef(false)
  function selectPayment(code: string) {
    setPayment(code)
    if (paymentInfoFired.current || items.length === 0) return
    paymentInfoFired.current = true
    trackAddPaymentInfo(
      gaId,
      items.map((i) => ({ id: i.id, variantId: i.variantId, name: i.name, price: i.price, quantity: i.quantity })),
      {
        paymentType: methodLabel(code, paymentMethods.find((m) => m.code === code)?.name ?? code),
        coupon: applied?.code,
      },
    )
  }

  // Debounced city search for Nova Poshta.
  const cityTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!needsNpCity) return
    if (city && cityQuery === city.name) return
    if (cityTimer.current) clearTimeout(cityTimer.current)
    if (cityQuery.trim().length < 2) {
      return
    }
    let stale = false
    cityTimer.current = setTimeout(async () => {
      setLoadingCities(true)
      const typed = cityQuery.trim()
      try {
        const res = await searchCities(typed)
        if (stale) return
        setCities(res)
        setUnknownCity(res.length === 0 ? typed : '')
      } catch {
        if (!stale) setUnknownCity(typed)
      } finally {
        if (!stale) setLoadingCities(false)
      }
    }, 350)
    return () => {
      stale = true
      if (cityTimer.current) clearTimeout(cityTimer.current)
    }
  }, [cityQuery, needsNpCity, city])

  const isPostomatName = (n: string) => /поштомат|почтомат/i.test(n)
  const branchSuggestions = useMemo(() => {
    const typed = branchQuery.trim()
    const number = /№\s*(\d+)/.exec(typed)?.[1] ?? typed
    const q = typed.toLowerCase()
    return warehouses
      .filter((w) => (branchType === 'postomat' ? isPostomatName(w.name) : !isPostomatName(w.name)))
      .filter((w) => (q.length === 0 ? true : w.name.toLowerCase().includes(q) || w.number.includes(number)))
      .sort((a, b) => Number(b.number === number) - Number(a.number === number))
      .slice(0, 50)
  }, [warehouses, branchType, branchQuery])

  function selectCity(c: NpCity) {
    setCity(c)
    setCityQuery(c.name)
    setCities([])
    setWarehouses([])
    setWarehouse(null)
    setBranchQuery('')
  }

  /** A city that is not in the directory, as the shopper typed it. */
  function typeCity(name: string) {
    selectCity({ ref: '', name, area: name, deliveryCityRef: '' })
    clearFieldError('city')
  }

  // Nova Poshta returns one page per request and a big city has thousands of
  // branches, so the text goes to the server instead of filtering page one.
  // getWarehouses needs the reference-book city ref (DeliveryCity), not the
  // settlement Ref returned by searchSettlements.
  const cityRef = city ? city.deliveryCityRef || city.ref : ''
  const cityName = city?.name ?? ''
  const branchPicked = !!warehouse
  useEffect(() => {
    if (!isNova || !cityName || branchPicked) return
    let stale = false
    const timer = setTimeout(async () => {
      setLoadingWh(true)
      try {
        const typed = branchQuery.trim()
        const query = /№\s*(\d+)/.exec(typed)?.[1] ?? typed
        const found = cityRef ? await searchWarehouses(cityRef, query, branchType) : []
        if (stale) return
        setWarehouses(found)
        // A saved address keeps only the text: link it to the real branch.
        const exact = found.find((w) => w.name === typed)
        if (exact) setWarehouse(exact)
        // Addresses saved earlier hold the settlement ref: look the city up again.
        if (found.length === 0 && city?.area === '') {
          const plain = cityName.split(',')[0].replace(/^\s*(?:м|с|смт)\.\s*/u, '')
          const match = (await searchCities(plain)).find((c) => c.name === cityName)
          if (!stale && match) setCity({ ...match, area: match.area || cityName })
        }
      } catch {
        // Suggestions only: the branch can still be typed by hand.
      } finally {
        if (!stale) setLoadingWh(false)
      }
    }, 350)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [isNova, city, cityRef, cityName, branchPicked, branchQuery, branchType])

  // ---- Abandoned cart tracking ----------------------------------------------
  // Once the visitor typed contact info (phone or email), we snapshot the cart
  // server-side (debounced) so the admin can follow up if checkout is never
  // completed. The token persists per browser so repeats update one row.
  const cartTokenRef = useRef<string>('')
  // Idempotency key for the checkout submit: one UUID per checkout attempt,
  // stable across retries (double-tap, lost response) so a retried submit
  // returns the already-created order instead of a duplicate.
  const idempotencyKeyRef = useRef<string>('')
  useEffect(() => {
    if (idempotencyKeyRef.current) return
    idempotencyKeyRef.current = newUuid()
  }, [])
  // Refs must not be read/written during render — initialize once on mount
  // instead. The debounced snapshot effect below only fires after the user
  // has typed contact info, so this one-render delay is harmless.
  useEffect(() => {
    if (cartTokenRef.current) return
    const stored = readStored('v0.cartToken')
    if (stored) cartTokenRef.current = stored
    else {
      const token = newUuid()
      writeStored('v0.cartToken', token)
      cartTokenRef.current = token
    }
  }, [])
  useEffect(() => {
    const normalizedPhone = normalizeUaPhone(phone)
    const hasContact = !!normalizedPhone || looksLikeEmail(email)
    if (!hasContact || items.length === 0 || !cartTokenRef.current) return
    const timer = setTimeout(() => {
      void saveAbandonedCart({
        token: cartTokenRef.current,
        name: `${firstName.trim()} ${lastName.trim()}`.trim() || undefined,
        phone: normalizedPhone ?? undefined,
        email: looksLikeEmail(email) ? email.trim() : undefined,
        items: items.map((i) => ({
          productId: i.id,
          variantId: i.variantId ?? null,
          name: i.variantLabel ? `${i.name} (${i.variantLabel})` : i.name,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
        })),
      }).catch(() => {})
    }, 2500)
    return () => clearTimeout(timer)
  }, [firstName, lastName, phone, email, items])

  function validate(): string | null {
    const errors: Record<string, string | null> = {}
    let firstError: string | null = null
    let firstErrorField: string | null = null

    if (!firstName.trim()) {
      errors.firstName = t.errFirstName
      firstError ??= t.errFirstName
      firstErrorField ??= 'firstName'
    }
    if (!lastName.trim()) {
      errors.lastName = t.errLastName
      firstError ??= t.errLastName
      firstErrorField ??= 'lastName'
    }
    if (!normalizeUaPhone(phone)) {
      errors.phone = t.errPhone
      firstError ??= t.errPhone
      firstErrorField ??= 'phone'
    }
    if (!delivery) {
      errors.delivery = t.errDelivery
      firstError ??= t.errDelivery
    }
    if (isNova) {
      if (!city) {
        errors.city = t.errCity
        firstError ??= t.errCity
        firstErrorField ??= 'np-city'
      }
      if (!branchQuery.trim()) {
        const msg = branchType === 'postomat' ? t.errPostomat : t.errBranch
        errors.branch = msg
        firstError ??= msg
        firstErrorField ??= 'np-branch'
      }
    }
    if (isUkr) {
      if (!upCity.trim()) {
        errors.ukrCity = t.errUkrCity
        firstError ??= t.errUkrCity
        firstErrorField ??= 'ukr-city'
      }
      if (!upIndex.trim()) {
        errors.ukrIndex = t.errUkrIndex
        firstError ??= t.errUkrIndex
        firstErrorField ??= 'ukr-index'
      }
    }
    if (isDoorForm) {
      const need = (empty: boolean, key: string, text: string, id: string) => {
        if (!empty) return
        errors[key] = text
        firstError ??= text
        firstErrorField ??= id
      }
      need(!city, 'city', t.errCity, 'np-city')
      need(!street.trim(), 'street', t.errStreet, 'door-street')
      need(!house.trim(), 'house', t.errHouse, 'door-house')
    } else if (isCourier && !courierAddress.trim()) {
      errors.courierAddress = t.errCourierAddress
      firstError ??= t.errCourierAddress
      firstErrorField ??= 'courier-address'
    }
    if (items.some((i) => i.unavailable)) firstError ??= dict.cart.removeUnavailable
    if (!payment) {
      errors.payment = t.errPayment
      firstError ??= availablePayments.length === 0 ? t.noPaymentMethods : t.errPayment
      firstErrorField ??= availablePayments.length === 0 ? 'no-payment' : null
    }
    setFieldErrors(errors)

    // Auto-scroll to the first error field for better UX.
    if (firstErrorField) {
      setTimeout(() => {
        const el = document.getElementById(firstErrorField!)
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        el?.focus()
      }, 100)
    }

    return firstError
  }

  const flatField = (
    <Field id="courier-flat" label={t.courierFlat}>
      <Input id="courier-flat" value={courierFlat} onChange={(e) => setCourierFlat(e.target.value)} placeholder={t.courierFlatPlaceholder} maxLength={90} />
    </Field>
  )
  const citiesLine = isCourier && !!courier?.cities.length && (
    <p className="text-sm text-muted-foreground">{t.courierCities.replace('{{cities}}', courier.cities.join(', '))}</p>
  )
  const zoneBox = isCourier && courier?.zone && (
    <div id="courier-zone" role="status">
      {isOutside ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-3">
          <p className="text-sm text-foreground">{t.zoneOutside}</p>
          {npFallback !== delivery && (
            <Button type="button" size="sm" onClick={sendByNovaPoshta}>
              <Truck className="size-4" /> {npFallback === 'np_courier' ? t.zoneNpCourier : t.zoneNpBranch}
            </Button>
          )}
          {npFallback === 'np_courier' && <p className="text-xs text-muted-foreground">{npCourierText}</p>}
        </div>
      ) : zoneAnswer ? (
        <p className="text-sm text-muted-foreground">{zoneAnswer.status === 'inside' ? t.zoneInside : t.zoneUnknown}</p>
      ) : zone?.at === zoneAt ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {t.zoneChecking}</p>
      ) : null}
    </div>
  )

  async function handleSubmit() {
    const v = validate()
    if (v) {
      setError(v)
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      if ((await askZone())?.status === 'outside') {
        setError(t.zoneOutside)
        document.getElementById('courier-zone')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
      const order = {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: normalizeUaPhone(phone) ?? phone.trim(),
          email: email.trim() || undefined,
          deliveryMethod: delivery,
          deliveryCity: needsNpCity ? city?.name : isUkr ? upCity.trim() : undefined,
          deliveryCityRef: isNova ? (city?.deliveryCityRef || city?.ref) : isDoorForm ? city?.ref || undefined : undefined,
          deliveryBranch: isNova
            ? warehouse
              ? warehouse.name
              : `${branchType === 'postomat' ? t.postomat : t.branch}: ${branchQuery.trim()}`
            : isUkr
              ? `${t.indexPrefix} ${upIndex.trim()}`
              : undefined,
          deliveryWarehouseRef: isNova ? warehouse?.ref : undefined,
          deliveryAddress: toDoor ? doorLine : undefined,
          deliveryFlat: toDoor ? courierFlat.trim() || undefined : undefined,
          paymentMethod: payment,
          // The staff read the same note, so the chosen services stand first in it.
          note: [services.length > 0 && `${t.services}: ${services.join('; ')}`, note.trim()].filter(Boolean).join('\n') || undefined,
          promoCode: applied?.code || undefined,
          items: items.map((i) => ({ productId: i.id, quantity: i.quantity, variantId: i.variantId ?? undefined })),
          cartToken: cartTokenRef.current || undefined,
      }
      // The key protects a repeat of the SAME order. After Back from the
      // payment page the shopper may change the cart, delivery or payment:
      // with the old key they would get the old order back.
      // The last try is kept for the tab: Back from the gateway reloads the page.
      const fingerprint = JSON.stringify(order)
      const last = readLastSubmit()
      const replacesKey = last && last.fingerprint !== fingerprint ? last.key : undefined
      if (last && !replacesKey) idempotencyKeyRef.current = last.key
      else if (idempotencyKeyRef.current === last?.key) idempotencyKeyRef.current = newUuid()
      saveLastSubmit({ key: idempotencyKeyRef.current, fingerprint })
      const submitOnce = () =>
        createStorefrontOrder({ ...order, idempotencyKey: idempotencyKeyRef.current || undefined, replacesKey })
      let res = await submitOnce()
      // A3: the order may already exist but its gateway invoice is still
      // being created by a parallel request (retryable). Wait for it
      // instead of showing a thank-you screen with no way to pay: retry
      // the same idempotency key a few times, then leave the shopper on
      // the "payment link is being created" panel with a link to the pay
      // page. The cart is NOT cleared until a real paymentUrl (or a
      // COD/requisites result) is confirmed below.
      let retryCount = 0
      while (isRetryableCheckoutResult(res) && retryCount < RETRYABLE_CHECKOUT_ATTEMPTS) {
        retryCount++
        setPaymentLinkPending({ orderNumber: res.orderNumber })
        savePendingOrder({ orderNumber: res.orderNumber, buyNow })
        await new Promise((r) => setTimeout(r, RETRYABLE_CHECKOUT_DELAY_MS))
        res = await submitOnce()
      }
      // Snapshot into a const: `res` is a let reassigned in the retry loop,
      // so narrowing it after the loop does not stick — the const does.
      const finalRes = res
      if (!finalRes.success) {
        if (isRetryableCheckoutResult(finalRes)) {
          // Retries exhausted — keep the waiting panel (with the pay-page
          // link); the cart stays intact and no thank-you screen is shown.
          setPaymentLinkPending({ orderNumber: finalRes.orderNumber })
          return
        }
        setPaymentLinkPending(null)
        setError(finalRes.error)
        return
      }
      setPaymentLinkPending(null)
      res = finalRes
      // Optionally persist this address to the customer's account for next time.
      if (isLoggedIn && saveAddr && (isNova || isUkr || toDoor)) {
        try {
          await saveUserAddress({
            firstName: firstName.trim(),
            lastName: lastName.trim() || null,
            phone: normalizeUaPhone(phone) ?? phone.trim(),
            deliveryMethod: delivery,
            city: needsNpCity ? city?.name ?? null : isUkr ? upCity.trim() || null : null,
            cityRef: isNova ? city?.deliveryCityRef || city?.ref || null : isDoorForm ? city?.ref || null : null,
            branch: isNova ? branchQuery.trim() || null : toDoor ? doorPlace : null,
            branchType: isNova ? branchType : null,
            postIndex: isUkr ? upIndex.trim() || null : null,
          })
        } catch {
          // Non-fatal: the order already succeeded.
        }
      }
      // Online gateway: don't finalize the UI or clear the cart yet. Send the
      // shopper to the payment page. The order stays "pending payment" until the
      // gateway confirms it, so pressing Back returns here with the cart intact.
      if (res.paymentMethod === 'online' && res.paymentUrl) {
        const url = res.paymentUrl
        savePendingOrder({ orderNumber: res.orderNumber, buyNow })
        if (/^https?:\/\//.test(url)) window.location.href = url
        else router.push(url)
        return
      }

      const deliveryLabel = methodLabel(
        delivery,
        deliveryMethods.find((m) => m.code === delivery)?.name ?? t.deliveryGeneric,
      )
      const deliveryPlace = isNova
        ? [city?.name, warehouse?.name ?? `${branchType === 'postomat' ? t.postomat : t.branch}: ${branchQuery.trim()}`]
            .filter(Boolean)
            .join(', ')
        : isUkr
          ? [upCity.trim(), upIndex.trim() ? `${t.indexPrefix} ${upIndex.trim()}` : ''].filter(Boolean).join(', ')
          : toDoor
            ? [isDoorForm && city?.name, doorPlace].filter(Boolean).join(', ')
            : undefined
      setOrderSnapshot({
        items: items.map((i) => ({
          id: i.id,
          variantId: i.variantId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
          variantLabel: [i.variantLabel, cartLineNote(i, preorderDays, locale)].filter(Boolean).join('; ') || null,
        })),
        deliveryLabel,
        deliveryPlace: deliveryPlace || undefined,
        preorderDays: Math.max(0, ...items.map((i) => (cartLineNote(i, preorderDays, locale) && (i.preorder?.days ?? preorderDays)) || 0)),
      })
      if (buyNow) clearBuyNow()
      else clear()
      setDone(res)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      // The browser's own message is technical and always in English.
      console.error('[checkout]', e)
      setPaymentLinkPending(null)
      setError(t.errGeneric)
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <OrderSuccess
        result={done}
        snapshot={orderSnapshot}
        email={email}
        phone={phone}
        conversionId={conversionId}
        conversionLabel={conversionLabel}
        gaId={gaId}
        enhancedConversions={enhancedConversions}
        reviewsMerchantId={reviewsMerchantId}
      />
    )
  }

  // A3: the order exists, but its gateway invoice is still being created
  // by a parallel request. The shopper waits here (auto-retries run in
  // handleSubmit) instead of seeing a thank-you screen with no way to
  // pay — the cart is untouched. The pay page polls the payment status,
  // so the link works even before the invoice URL exists.
  if (paymentLinkPending) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
          <div className="size-10 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
          <h2 className="mt-5 text-2xl font-bold text-foreground">{t.paymentLinkCreating}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t.orderNumberLabel} <span className="font-semibold text-foreground">№{paymentLinkPending.orderNumber}</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t.paymentLinkCreatingDesc}</p>
          <Button
            size="lg"
            className="mt-6 w-full"
            onClick={() => router.push(lp(`/checkout/pay/${paymentLinkPending.orderNumber}`))}
          >
            {t.goToPaymentPage}
          </Button>
          {!submitting && (
            <Button variant="ghost" className="mt-2 w-full" onClick={() => setPaymentLinkPending(null)}>
              {dict.pay.backToCheckout}
            </Button>
          )}
        </div>
      </div>
    )
  }

  // Cart hydrates from localStorage on the client — don't flash "empty cart"
  // before it's ready.
  if (!cartReady) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-20 text-center">
        <div className="size-10 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
        <p className="mt-4 text-sm text-muted-foreground">
          {locale === 'ru' ? 'Загрузка…' : 'Завантаження…'}
        </p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-20 text-center">
        <ShoppingBag className="mb-4 size-10 text-muted-foreground" />
        <h2 className="text-lg font-semibold text-foreground">{t.emptyTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.emptyDesc}</p>
        <Button className="mt-6" onClick={() => router.push(localizedPath('/catalog', locale))}>
          {t.toCatalog}
        </Button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[1fr_360px]">
      {/* Progress stepper — visual overview of checkout steps */}
      <div className="col-span-full">
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 md:px-6">
          {[
            { step: 1, icon: User, label: t.contactInfo },
            { step: 2, icon: Truck, label: t.delivery },
            { step: 3, icon: CreditCard, label: t.payment },
          ].map((s, i, arr) => {
            // `done` reuses the hoisted sequential step-done flags above so
            // the stepper and the analytics events can't disagree.
            const done = s.step === 1 ? step1Done : s.step === 2 ? step2Done : step3Done
            return (
              <div key={s.step} className="flex flex-1 items-center">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-full text-base font-semibold transition-colors',
                    done
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground',
                  )}>
                    {done ? <Check className="size-5" /> : s.step}
                  </div>
                  <span className="hidden text-sm font-medium text-foreground sm:block">{s.label}</span>
                </div>
                {i < arr.length - 1 && (
                  <div className={cn(
                    'mx-3 h-px flex-1 transition-colors',
                    done ? 'bg-primary' : 'bg-border',
                  )} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {/* Step 1 — Contact */}
        <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
          <SectionHeader icon={User} step={1} title={t.contactInfo} stepLabel={t.step} />

          {addresses.length > 0 && (
            <div className="mt-4 rounded-xl border border-border bg-muted/40 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-foreground">
                <MapPin className="size-4 text-primary" /> {t.savedAddresses}
              </p>
              <div className="flex flex-wrap gap-2">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className={cn(
                      'relative flex items-start gap-2 rounded-lg border py-2 pl-3 pr-9 text-left text-xs transition-colors',
                      selectedAddressId === a.id
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => applyAddress(a)}
                      className="text-left"
                    >
                      <span className="block font-medium text-foreground">
                        {a.label || a.city || (a.deliveryMethod === 'courier' ? t.mCourier : t.savedAddresses)}
                      </span>
                      <span className="block">
                        {[a.city, a.branch || a.postIndex].filter(Boolean).join(', ')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAddress(a.id)}
                      disabled={deletingAddressId === a.id}
                      aria-label={t.remove}
                      className="absolute right-1.5 top-1.5 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      {deletingAddressId === a.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field id="firstName" label={t.firstName} required error={fieldErrors.firstName}>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => { setFirstName(e.target.value); clearFieldError('firstName') }}
                placeholder={t.firstNamePlaceholder}
                className={fieldErrors.firstName ? 'border-destructive' : ''}
              />
            </Field>
            <Field id="lastName" label={t.lastName} required error={fieldErrors.lastName}>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => { setLastName(e.target.value); clearFieldError('lastName') }}
                placeholder={t.lastNamePlaceholder}
                className={fieldErrors.lastName ? 'border-destructive' : ''}
              />
            </Field>
            <Field id="phone" label={t.phone} required error={fieldErrors.phone}>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder={t.phonePlaceholder}
                inputMode="tel"
                className={fieldErrors.phone ? 'border-destructive' : ''}
              />
            </Field>
            {!isLoggedIn && (
              <Field id="email" label={t.emailOptional}>
                <Input
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  type="email"
                />
              </Field>
            )}
          </div>
        </section>

        {/* Step 2 — Delivery */}
        <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
          <SectionHeader icon={Truck} step={2} title={t.delivery} stepLabel={t.step} />
          {texts.delivery && <OwnerNote text={texts.delivery} />}
          <div className="mt-4 flex flex-col gap-3">
            {deliveryMethods.map((m) => (
              <OptionCard
                key={m.code}
                active={delivery === m.code}
                onClick={() => {
                  setDelivery(m.code)
                }}
                title={methodLabel(m.code, m.name)}
                subtitle={
                  m.code === 'nova_poshta'
                    ? t.npSubtitle
                    : m.code === 'ukrposhta'
                      ? t.ukrSubtitle
                      : m.code === 'courier'
                        ? m.courier?.note || t.courierSubtitle
                        : m.code === 'np_courier'
                          ? npCourierText
                          : t.deliveryGeneric
                }
              />
            ))}

            {needsNpCity && (
              <div className="mt-1 grid gap-3 rounded-xl bg-muted/40 p-4">
                <Field id="np-city" label={t.city} required error={fieldErrors.city}>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="np-city"
                      value={cityQuery}
                      onChange={(e) => {
                        setCityQuery(e.target.value)
                        setCity(null)
                        clearFieldError('city')
                        setWarehouse(null)
                      }}
                      placeholder={t.cityPlaceholder}
                      className="pl-9"
                    />
                    {loadingCities && (
                      <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                    )}
                    {cityQuery.trim().length >= 2 && cities.length > 0 && (
                      <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-border bg-popover shadow-lg">
                        {cities.map((c) => (
                          <li key={c.ref}>
                            <button
                              type="button"
                              onClick={() => selectCity(c)}
                              className="flex w-full flex-col items-start px-4 py-2 text-left text-sm hover:bg-accent"
                            >
                              <span className="font-medium text-foreground">{c.name}</span>
                              <span className="text-xs text-muted-foreground">{c.area}</span>
                            </button>
                          </li>
                        ))}
                        {isDoorForm && (
                          <li className="border-t border-border">
                            <button
                              type="button"
                              onClick={() => typeCity(cityQuery.trim())}
                              className="w-full px-4 py-2 text-left text-sm font-medium text-primary hover:bg-accent"
                            >
                              {t.cityManual.replace('{{city}}', cityQuery.trim())}
                            </button>
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                  {!city && !loadingCities && unknownCity && unknownCity === cityQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => typeCity(unknownCity)}
                      className="mt-2 text-left text-sm font-medium text-primary underline underline-offset-2"
                    >
                      {t.cityManual.replace('{{city}}', unknownCity)}
                    </button>
                  )}
                </Field>

                {isDoorForm && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                      <Field id="door-street" label={t.street} required error={fieldErrors.street}>
                        <AddressInput
                          key={city?.ref ?? ''}
                          id="door-street"
                          value={street}
                          onChange={(v) => { setStreet(v); clearFieldError('street') }}
                          onSettled={(v) => void askZone(`${cityKey}|${v.trim()}`, v)}
                          search={city?.ref ? (q) => searchStreets(city.ref, q) : undefined}
                          min={2}
                          label={t.street}
                          placeholder={t.streetPlaceholder}
                          invalid={!!fieldErrors.street}
                        />
                      </Field>
                      <Field id="door-house" label={t.house} required error={fieldErrors.house}>
                        <Input id="door-house" value={house} onChange={(e) => { setHouse(e.target.value); clearFieldError('house') }} placeholder="12А" maxLength={20} />
                      </Field>
                    </div>
                    {flatField}
                    {citiesLine}
                    {zoneBox}
                  </>
                )}

                {isNova && city && (
                  <>
                    <Field label={t.branchType} required>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { value: 'branch', label: t.branch },
                            { value: 'postomat', label: t.postomat },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setBranchType(opt.value)
                              setBranchQuery('')
                              setWarehouse(null)
                              setWarehouses([])
                            }}
                            className={cn(
                              'h-10 rounded-md border text-sm font-medium transition-colors',
                              branchType === opt.value
                                ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary'
                                : 'border-input text-foreground hover:border-muted-foreground/40',
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </Field>

                    <Field id="np-branch"
                      label={branchType === 'postomat' ? t.postomat : t.branch}
                      required
                      error={fieldErrors.branch}
                    >
                      <div className="relative">
                        <Input
                          id="np-branch"
                          value={branchQuery}
                          onChange={(e) => {
                            setBranchQuery(e.target.value)
                            clearFieldError('branch')
                            setWarehouse(null)
                          }}
                          onFocus={() => setBranchFocused(true)}
                          onBlur={() => setTimeout(() => setBranchFocused(false), 150)}
                          placeholder={
                            branchType === 'postomat' ? t.postomatPlaceholder : t.branchPlaceholder
                          }
                        />
                        {loadingWh && (
                          <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                        )}
                        {branchFocused && branchSuggestions.length > 0 && (
                          <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-border bg-popover shadow-lg">
                            {branchSuggestions.map((w) => (
                              <li key={w.ref}>
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setWarehouse(w)
                                    setBranchQuery(w.name)
                                    clearFieldError('branch')
                                    setBranchFocused(false)
                                  }}
                                  className="flex w-full items-start px-4 py-2 text-left text-sm hover:bg-accent"
                                >
                                  <span className="text-foreground">{w.name}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </Field>
                  </>
                )}
              </div>
            )}

            {isUkr && (
              <div className="mt-1 grid gap-3 rounded-xl bg-muted/40 p-4 sm:grid-cols-2">
                <Field id="ukr-city" label={t.city} required error={fieldErrors.ukrCity}>
                  <Input
                    id="ukr-city"
                    value={upCity}
                    onChange={(e) => { setUpCity(e.target.value); clearFieldError('ukrCity') }}
                    placeholder={t.ukrCityPlaceholder}
                  />
                </Field>
                <Field id="ukr-index" label={t.ukrIndex} required error={fieldErrors.ukrIndex}>
                  <Input
                    id="ukr-index"
                    value={upIndex}
                    onChange={(e) => { setUpIndex(e.target.value); clearFieldError('ukrIndex') }}
                    placeholder={t.ukrIndexPlaceholder}
                    inputMode="numeric"
                  />
                </Field>
              </div>
            )}

            {isCourier && !isDoorForm && (
              <div className="mt-1 grid gap-3 rounded-xl bg-muted/40 p-4">
                <Field id="courier-address" label={t.courierAddress} required error={fieldErrors.courierAddress}>
                  <AddressInput
                    id="courier-address"
                    value={courierAddress}
                    onChange={(v) => { setCourierAddress(v); clearFieldError('courierAddress') }}
                    onSettled={(v) => void askZone(v.trim())}
                    search={(q) => searchCourierAddress(q, locale)}
                    min={4}
                    google
                    label={t.courierAddress}
                    placeholder={t.courierAddressPlaceholder}
                    invalid={!!fieldErrors.courierAddress}
                  />
                </Field>
                {flatField}
                {citiesLine}
                {zoneBox}
              </div>
            )}

            {isLoggedIn && (isNova || isUkr || toDoor) && (
              <label className="mt-1 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={saveAddr}
                  onChange={(e) => setSaveAddr(e.target.checked)}
                  className="size-4 rounded border-border"
                />
                <span className="text-sm text-muted-foreground">{t.saveAddress}</span>
              </label>
            )}
          </div>
        </section>

        {/* Step 3 — Payment */}
        <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
          <SectionHeader icon={CreditCard} step={3} title={t.payment} stepLabel={t.step} />
          {texts.payment && <OwnerNote text={texts.payment} />}
          <div className="mt-4 flex flex-col gap-3">
            {availablePayments.length === 0 && (
              <p id="no-payment" role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-foreground">
                {t.noPaymentMethods}
              </p>
            )}
            {availablePayments.map((m) => (
              <OptionCard
                key={m.code}
                active={payment === m.code}
                onClick={() => selectPayment(m.code)}
                title={methodLabel(m.code, m.name)}
                icon={
                  m.code === 'cod' ? Banknote : m.code === 'requisites' ? FileText : CreditCard
                }
                subtitle={
                  m.code === 'cod'
                    ? isCourier ? t.codCourierSubtitle : t.codSubtitle
                    : m.code === 'online'
                      ? t.onlineSubtitle
                      : t.requisitesSubtitle
                }
              />
            ))}
            {payment === 'requisites' &&
              (availablePayments.find((m) => m.code === 'requisites')?.requisites ? (
                <CopyRequisites
                  className="mt-1"
                  text={formatRequisitesPreview(
                    availablePayments.find((m) => m.code === 'requisites')!.requisites!,
                    { amount: total, locale: locale === 'ru' ? 'ru' : 'uk' },
                  )}
                />
              ) : (
                <div className="mt-1 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                  <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <p className="text-sm leading-relaxed text-foreground">
                    {t.requisitesManagerContact}
                  </p>
                </div>
              ))}
          </div>

          {texts.services.length > 0 && (
            <fieldset className="mt-4 rounded-xl border border-border px-4 pb-3">
              <legend className="px-1 text-sm font-medium text-foreground">{t.services}</legend>
              {texts.services.map((name) => (
                <label key={name} className="flex cursor-pointer items-center gap-3 py-1.5 text-sm text-foreground">
                  <input
                    type="checkbox" checked={services.includes(name)} className="size-4 shrink-0 accent-primary"
                    onChange={(e) => setServices(texts.services.filter((s) => (s === name ? e.target.checked : services.includes(s))))}
                  />
                  {name}
                </label>
              ))}
              <p className="mt-1 text-xs text-muted-foreground">{t.servicesHint}</p>
            </fieldset>
          )}

          <div className="mt-4">
            <Field id="order-note" label={t.comment}>
              <Textarea
                id="order-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.commentPlaceholder}
                rows={3}
              />
            </Field>
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-[calc(var(--header-h,155px)+16px)] lg:self-start">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">{t.yourOrder}</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {items.map((i) => {
              const max = i.maxQuantity && i.maxQuantity > 0 ? i.maxQuantity : 1
              return (
                <li key={i.key} className="flex gap-3">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {i.image ? (
                      <Image src={i.image || '/placeholder.svg'} alt={i.name} fill sizes="56px" unoptimized={isProxiedMedia(i.image)} className="object-contain" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag className="size-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="line-clamp-2 text-xs text-foreground">{i.name}</span>
                        {i.variantLabel ? (
                          <span className="block text-[11px] text-muted-foreground">{i.variantLabel}</span>
                        ) : null}
                        {!i.unavailable && cartLineNote(i, preorderDays, locale) && (
                          <span className="block text-[11px] font-medium text-primary">{cartLineNote(i, preorderDays, locale)}</span>
                        )}
                        {i.unavailable && (
                          <span className="block text-[11px] font-medium text-destructive">{dict.cart.unavailable}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(i.key)}
                        aria-label={`${t.remove} ${i.name}`}
                        className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {/* Editable quantity stepper (text-based, clamped to stock) */}
                      <div className="flex items-center rounded-lg border border-border">
                        <button
                          type="button"
                          onClick={() => updateQty(i.key, i.quantity - 1)}
                          disabled={i.quantity <= 1}
                          aria-label={t.decrease}
                          className="flex size-7 items-center justify-center rounded-l-lg text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={t.quantity}
                          value={i.quantity}
                          onChange={(e) => {
                            const n = Number.parseInt(e.target.value.replace(/\D/g, ''), 10)
                            if (!Number.isNaN(n)) updateQty(i.key, n)
                          }}
                          className="w-9 border-x border-border bg-transparent text-center text-sm font-medium text-foreground outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateQty(i.key, i.quantity + 1)}
                          disabled={i.quantity >= max}
                          aria-label={t.increase}
                          className="flex size-7 items-center justify-center rounded-r-lg text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <span className="whitespace-nowrap text-sm font-semibold text-foreground">
                        {formatPrice(i.price * i.quantity, 'UAH', locale)}
                      </span>
                    </div>
                    {i.quantity >= max && (
                      <span className="text-[11px] text-muted-foreground">{t.max}: {max} {t.pcs}</span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Promo code */}
          <div className="mt-4 border-t border-border pt-4">
            {applied ? (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-primary/10 px-3 py-2">
                <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                  <Tag className="size-4 shrink-0 text-primary" />
                  <span className="truncate font-medium">{applied.code}</span>
                  <Check className="size-4 shrink-0 text-primary" />
                </span>
                <button
                  type="button"
                  onClick={removePromo}
                  className="shrink-0 text-xs text-muted-foreground hover:text-destructive"
                >
                  {t.promoRemove}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Input
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value)
                      setPromoError(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                        e.preventDefault()
                        void applyPromo()
                      }
                    }}
                    placeholder={t.promoPlaceholder}
                    className="h-10"
                    aria-label={t.promoLabel}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 shrink-0"
                    onClick={applyPromo}
                    disabled={promoChecking || !promoInput.trim()}
                  >
                    {promoChecking ? <Loader2 className="size-4 animate-spin" /> : t.promoApply}
                  </Button>
                </div>
                {promoError && <p className="text-xs text-destructive">{promoError}</p>}
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-between border-t border-border pt-4 text-sm text-muted-foreground">
            <span>{t.itemsCount} ({totalItems})</span>
            <span className="text-foreground">{formatPrice(subtotal, 'UAH', locale)}</span>
          </div>
          {discount > 0 && (
            <div className="mt-2 flex justify-between text-sm">
              <span className="text-muted-foreground">
                {t.discount}
                {combined.auto > 0 && autoDiscount ? ` (${autoDiscount.name})` : ''}
              </span>
              <span className="font-medium text-primary">−{formatPrice(discount, 'UAH', locale)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between text-sm text-muted-foreground">
            <span>{t.delivery}</span>
            <span className={deliveryQuote.kind === 'fixed' ? 'text-foreground' : undefined}>
              {deliveryQuote.kind === 'fixed'
                ? formatPrice(deliveryQuote.cost, 'UAH', locale)
                : deliveryQuote.kind === 'free'
                  ? t.deliveryFree
                  : isCourier ? t.courierPriceLater : t.deliveryByCarrier}
            </span>
          </div>
          <div className="mt-4 flex justify-between border-t border-border pt-4">
            <span className="font-semibold text-foreground">{t.toPay}</span>
            <span className="text-lg font-bold text-foreground">{formatPrice(total, 'UAH', locale)}</span>
          </div>

          {belowMinOrder && (
            <p className="mt-4 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
              {t.minOrderPrefix} {formatPrice(minOrder!.amount, 'UAH', locale)}. {t.minOrderAddMore}{' '}
              {formatPrice(minOrderShortfall, 'UAH', locale)}.
            </p>
          )}

          {error && (
            <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {/* Submit lives in the normal flow at the bottom of the page on
              every screen — no fixed mobile bar: the pinned bar floated
              above the content while scrolling instead of sitting at the
              very bottom of the checkout. */}
          <Button
            size="lg"
            className="tpl-cta mt-5 h-auto min-h-12 w-full gap-2 whitespace-normal px-4 sm:px-8 rounded-full text-base font-bold"
            onClick={handleSubmit}
            disabled={submitting || belowMinOrder}
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" /> {t.submitting}
              </>
            ) : (
              <>
                <Lock className="size-4" /> {t.placeOrder}
              </>
            )}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">{t.terms}</p>

          {/* Trust badges */}
          {trust.length > 0 && (
            <div className="mt-5 flex gap-2 border-t border-border pt-5">
              {trust.map(({ text, Icon }, i) => {
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1.5 text-center">
                    <Icon className="size-5 text-primary" />
                    <span className="text-[10px] leading-tight text-muted-foreground">{text}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

const TRUST_ICONS = [Package, RotateCcw, ShieldCheck]

const OwnerNote = ({ text }: { text: string }) => (
  <p className="mt-3 whitespace-pre-line rounded-xl bg-muted/40 px-4 py-3 text-sm text-muted-foreground">{text}</p>
)

function SectionHeader({
  icon: Icon,
  step,
  title,
  stepLabel,
}: {
  icon: typeof User
  step: number
  title: string
  stepLabel: string
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground">{stepLabel} {step}</p>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
      </div>
    </div>
  )
}

function Field({
  id,
  label,
  required,
  error,
  children,
}: {
  /** Of the input inside: a press on the label then opens it, and a screen reader reads its name. */
  id?: string
  label: string
  required?: boolean
  error?: string | null
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm text-foreground">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
      {error && (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  )
}

function OptionCard({
  active,
  onClick,
  title,
  subtitle,
  icon: Icon,
}: {
  active: boolean
  onClick: () => void
  title: string
  subtitle?: string
  icon?: typeof User
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-xl border p-4 text-left transition-colors',
        active
          ? 'border-primary bg-primary/5 ring-1 ring-primary'
          : 'border-border hover:border-muted-foreground/40',
      )}
    >
      <span
        className={cn(
          'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
          active ? 'border-primary' : 'border-muted-foreground/40',
        )}
      >
        {active && <span className="size-2.5 rounded-full bg-primary" />}
      </span>
      {Icon && <Icon className="size-5 shrink-0 text-muted-foreground" />}
      <span className="flex flex-col">
        <span className="text-sm font-medium text-foreground">{title}</span>
        {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
      </span>
    </button>
  )
}

function OrderSuccess({
  result,
  snapshot,
  email,
  phone,
  conversionId,
  conversionLabel,
  gaId,
  enhancedConversions = false,
  reviewsMerchantId,
}: {
  result: CheckoutResult & { success: true }
  snapshot: {
    items: { id: number; variantId?: number | null; name: string; price: number; quantity: number; image?: string | null; variantLabel?: string | null }[]
    deliveryLabel: string
    deliveryPlace?: string
    preorderDays?: number
  } | null
  email?: string | null
  phone?: string | null
  conversionId?: string
  conversionLabel?: string
  gaId?: string
  enhancedConversions?: boolean
  reviewsMerchantId?: string
}) {
  const router = useRouter()
  const { dict, locale } = useI18n()
  const t = dict.checkout
  const lp = (p: string) => localizedPath(p, locale)
  return (
    <div className="mx-auto max-w-xl">
      {/* Google Ads / GA4 purchase conversion — fires once per order (deduped
          by order number inside GoogleAdsPurchase). Without this, regular
          checkout orders never send a conversion: the component previously
          lived only on /order/[orderNumber], which checkout never opens. */}
      {(conversionId && conversionLabel) || gaId ? (
        <GoogleAdsPurchase
          conversionId={conversionId}
          conversionLabel={conversionLabel}
          gaId={gaId}
          orderNumber={result.orderNumber}
          value={result.total}
          currency="UAH"
          items={snapshot?.items}
          enhancedConversions={enhancedConversions}
          customerEmail={email}
          customerPhone={phone}
        />
      ) : null}
      <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
          <Check className="size-8" />
        </div>
        <h2 className="mt-5 text-2xl font-bold text-foreground">{t.successTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t.orderNumberLabel} <span className="font-semibold text-foreground">№{result.orderNumber}</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.successContact}{' '}
          <span className="font-semibold text-foreground">{formatPrice(result.total, 'UAH', locale)}</span>
        </p>

        {snapshot && snapshot.items.length > 0 && (
          <div className="mt-6 w-full rounded-xl border border-border bg-muted/30 p-4 text-left">
            <p className="mb-3 text-sm font-semibold text-foreground">{t.orderComposition}</p>
            <ul className="flex flex-col gap-3">
              {snapshot.items.map((i) => (
                <li key={`${i.id}::${i.variantLabel ?? ''}`} className="flex items-center gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {i.image ? (
                      <Image src={i.image || '/placeholder.svg'} alt={i.name} fill sizes="48px" unoptimized={isProxiedMedia(i.image)} className="object-contain" />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag className="size-4 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm text-foreground">{i.name}</p>
                    {i.variantLabel ? (
                      <p className="text-[11px] text-muted-foreground">{i.variantLabel}</p>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      {i.quantity} × {formatPrice(i.price, 'UAH', locale)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-foreground">
                    {formatPrice(i.price * i.quantity, 'UAH', locale)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">{snapshot.deliveryLabel}</span>
              {snapshot.deliveryPlace && (
                <span className="text-right text-foreground">{snapshot.deliveryPlace}</span>
              )}
            </div>
            {(result.discount > 0 || result.total > result.itemsTotal - result.discount) && (
              <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>{t.itemsCount}</span>
                  <span>{formatPrice(result.itemsTotal, 'UAH', locale)}</span>
                </div>
                {result.discount > 0 && (
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Tag className="size-3.5 text-primary" />
                      {t.discount}
                      {result.promoCode ? ` (${result.promoCode})` : ''}
                    </span>
                    <span className="font-medium text-primary">−{formatPrice(result.discount, 'UAH', locale)}</span>
                  </div>
                )}
                {result.total > result.itemsTotal - result.discount && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t.delivery}</span>
                    <span>{formatPrice(result.total - result.itemsTotal + result.discount, 'UAH', locale)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-foreground">
                  <span>{t.toPay}</span>
                  <span>{formatPrice(result.total, 'UAH', locale)}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {result.paymentMethod === 'requisites' &&
          (result.requisites ? (
            <CopyRequisites className="mt-6 w-full text-left" text={result.requisites} />
          ) : (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-left">
              <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <p className="text-sm leading-relaxed text-foreground">
                {t.requisitesManagerContact}
              </p>
            </div>
          ))}

        {result.paymentMethod === 'online' && result.paymentUrl && (
          <Button
            size="lg"
            className="mt-6 w-full"
            onClick={() => {
              const url = result.paymentUrl!
              // External gateway pages need a full navigation; internal demo page uses the router.
              if (/^https?:\/\//.test(url)) window.location.href = url
              else router.push(url)
            }}
          >
            {t.goToPayment}
          </Button>
        )}

        <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
          <Button variant="outline" className="flex-1 gap-1" onClick={() => router.push(lp('/account/orders'))}>
            {t.myOrders} <ChevronRight className="size-4" />
          </Button>
          <Button variant="ghost" className="flex-1" onClick={() => router.push(lp('/catalog'))}>
            {t.continueShopping}
          </Button>
        </div>
      </div>
      {/* Google Customer Reviews opt-in: offers the buyer a review survey.
          Renders nothing visible; skipped when the order has no email. */}
      <GoogleReviewsOptIn merchantId={reviewsMerchantId} orderId={result.orderNumber} email={email} preorderDays={snapshot?.preorderDays} />
    </div>
  )
}
