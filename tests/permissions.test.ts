import { describe, it, expect } from 'vitest'
import {
  canWrite,
  GRANTABLE_PERMISSIONS,
  hasPermission,
  PICTURE_SECTIONS,
  permissionForPath,
  permissionLabel,
  readPermission,
  writePermission,
} from '@/lib/permissions'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'

describe('hasPermission', () => {
  it('grants everything with wildcard', () => {
    expect(hasPermission(['*'], 'orders')).toBe(true)
    expect(hasPermission(['*'], 'settings')).toBe(true)
  })

  it('checks specific keys', () => {
    expect(hasPermission(['orders', 'products'], 'orders')).toBe(true)
    expect(hasPermission(['orders'], 'settings')).toBe(false)
  })

  it('treats :read and :write as enough to open the section', () => {
    expect(hasPermission(['orders:write'], 'orders')).toBe(true)
    expect(hasPermission(['orders:read'], 'orders')).toBe(true)
  })

  it('denies for empty or missing lists', () => {
    expect(hasPermission([], 'orders')).toBe(false)
    expect(hasPermission(undefined, 'orders')).toBe(false)
    expect(hasPermission(null, 'orders')).toBe(false)
  })
})

describe('canWrite', () => {
  it('allows wildcard and explicit write keys', () => {
    expect(canWrite(['*'], 'orders')).toBe(true)
    expect(canWrite(['orders:write'], 'orders')).toBe(true)
    expect(writePermission('orders')).toBe('orders:write')
    expect(readPermission('orders')).toBe('orders:read')
  })

  it('keeps legacy bare keys as full access', () => {
    expect(canWrite(['orders'], 'orders')).toBe(true)
  })

  it('treats :read as read-only', () => {
    expect(hasPermission(['orders:read'], 'orders')).toBe(true)
    expect(canWrite(['orders:read'], 'orders')).toBe(false)
  })

  it('does not let a read key write even when mixed with unrelated write keys', () => {
    expect(canWrite(['orders:read', 'products:write'], 'orders')).toBe(false)
    expect(canWrite(['orders:read', 'products:write'], 'products')).toBe(true)
  })
})

describe('permissionForPath', () => {
  it('maps the dashboard exactly', () => {
    expect(permissionForPath('/admin')).toBe('dashboard')
  })

  it('maps nested admin routes', () => {
    expect(permissionForPath('/admin/orders')).toBe('orders')
    expect(permissionForPath('/admin/orders/12')).toBe('orders')
    expect(permissionForPath('/admin/settings')).toBe('settings')
  })

  it('returns null for non-admin routes', () => {
    expect(permissionForPath('/catalog')).toBeNull()
  })
})

describe('role editor', () => {
  it('offers every permission once, named in the language of the admin', () => {
    const keys = GRANTABLE_PERMISSIONS.map((p) => p.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const locale of ['uk', 'ru'] as const) {
      const dict = getAdminDictionary(locale)
      for (const p of GRANTABLE_PERMISSIONS) {
        expect(dict.navItems[p.key], `${locale} ${p.key}`).toBeTruthy()
        expect(dict.navSections[p.group], `${locale} ${p.group}`).toBeTruthy()
        expect(permissionLabel(p, dict)).toBe(dict.navItems[p.key])
      }
    }
  })
})

describe('sections with a picture field', () => {
  it('covers every form that draws the photo uploader', () => {
    // A category editor got "access denied" for a photo of the category itself.
    for (const key of ['products', 'categories', 'modal_ads', 'settings', 'design'] as const) {
      expect(PICTURE_SECTIONS).toContain(key)
    }
    expect(PICTURE_SECTIONS as readonly string[]).not.toContain('orders')
  })
})
