'use server'

import { pool } from '@/lib/db'
import { getShopUser } from '@/lib/session'
import { knownVisitorHash } from '@/lib/shop/prize-draw'

export type CustomerPromo = {
  id: number
  name: string
  code: string
  discountType: 'percentage' | 'fixed'
  discountValue: number
  minOrderAmount: number | null
  endsAt: string | null
  /** Remaining uses across the whole store (null = unlimited). */
  usesLeft: number | null
  /** Whether this user already used the code in one of their orders. */
  usedByMe: boolean
}

// Active promo codes currently available to the signed-in customer, plus a
// flag for codes they already used (matched via their own orders — by
// account id only; the phone is unverified at registration, so it must not
// key order access, see orderOwnership in app/actions/shop.ts).
export async function getMyPromocodes(): Promise<CustomerPromo[]> {
  const user = await getShopUser()
  if (!user) return []

  const { rows } = await pool.query(
    `SELECT
       p.id, p.name, p.promo_code, p.discount_type, p.discount_value,
       p.min_order_amount, p.ends_at, p.usage_limit, p.used_count,
       EXISTS (
         SELECT 1 FROM orders o
         WHERE o.user_id = $1
         AND o.promo_code IS NOT NULL
         AND LOWER(o.promo_code) = LOWER(p.promo_code)
         AND o.status NOT IN ('cancelled')
       ) AS used_by_me
     FROM promotions p
     WHERE p.type = 'promocode'
       AND p.is_active = TRUE
       AND p.promo_code IS NOT NULL AND p.promo_code <> ''
       AND p.starts_at <= NOW()
       AND (p.ends_at IS NULL OR p.ends_at > NOW())
       AND (p.usage_limit IS NULL OR p.used_count < p.usage_limit)
       -- A prize of the wheel or of a game is shown only to who has won it.
       AND (
         p.id NOT IN (
           SELECT (s->>'promotionId')::int
           FROM (
             SELECT segments FROM discount_wheel WHERE is_active
             UNION ALL
             SELECT config->'segments' FROM festive_settings WHERE config->>'isActive' = 'true'
           ) prizes,
           jsonb_array_elements(CASE WHEN jsonb_typeof(segments) = 'array' THEN segments ELSE '[]'::jsonb END) s
           WHERE s->>'promotionId' IS NOT NULL
         )
         OR p.id IN (SELECT promotion_id FROM wheel_spins WHERE visitor_hash = $2)
       )
     ORDER BY p.ends_at ASC NULLS LAST, p.created_at DESC`,
    [user.id, await knownVisitorHash()],
  )

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    code: r.promo_code,
    discountType: r.discount_type === 'fixed' ? 'fixed' : 'percentage',
    discountValue: Number(r.discount_value),
    minOrderAmount: r.min_order_amount != null ? Number(r.min_order_amount) : null,
    endsAt: r.ends_at ? new Date(r.ends_at).toISOString() : null,
    usesLeft: r.usage_limit != null ? Math.max(0, r.usage_limit - r.used_count) : null,
    usedByMe: Boolean(r.used_by_me),
  }))
}
