import {
  LayoutDashboard,
  Package,
  FolderTree,
  Layers,
  LayoutTemplate,
  Users,
  ShoppingCart,
  ShoppingBasket,
  Percent,
  Megaphone,
  FileText,
  Newspaper,
  MessageSquare,
  MessagesSquare,
  Truck,
  CreditCard,
  BarChart3,
  Settings,
  Shield,
  FileUp,
  Images,
  Trash2,
  ScrollText,
  RefreshCw,
  Clock,
  TriangleAlert,
  Ban,
  type LucideIcon,
} from 'lucide-react'

// Every protectable area of the admin center. 'admin' implicitly has '*'.
export type PermissionKey =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'categories'
  | 'groups'
  | 'promotions'
  | 'modal_ads'
  | 'abandoned_carts'
  | 'chat'
  | 'customers'
  | 'design'
  | 'pages'
  | 'articles'
  | 'reviews'
  | 'delivery'
  | 'payments'
  | 'statistics'
  | 'settings'
  | 'users'
  | 'import'
  | 'trash'
  | 'logs'
  | 'system_cron'
  | 'system_updates'
  | 'ip_bans'

/** Sections with a picture field of their own: each may upload photos and choose from the library. */
export const PICTURE_SECTIONS = ['products', 'categories', 'modal_ads', 'settings', 'design'] as const satisfies readonly PermissionKey[]

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  permission: PermissionKey
  // Key used to look up the translated label in dict.navItems. Defaults to
  // `permission`, but must be set explicitly whenever an item's permission is
  // shared with another item (e.g. guides piggybacks on the "dashboard"
  // permission for access control) — otherwise both items would render the
  // same translated label.
  labelKey?: string
  // Technical screens (logs, cron, updates) — visible only to the owner
  // (the '*' role), even if a staff role was granted the permission.
  ownerOnly?: boolean
}

export type NavSection = {
  label: string
  items: NavItem[]
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Обзор',
    items: [
      { href: '/admin', label: 'Дашборд', icon: LayoutDashboard, permission: 'dashboard' },
      { href: '/admin/statistics', label: 'Статистика', icon: BarChart3, permission: 'statistics' },
    ],
  },
  {
    label: 'Продажи',
    items: [
      { href: '/admin/orders', label: 'Замовлення', icon: ShoppingCart, permission: 'orders' },
      { href: '/admin/attention', label: 'Потребує уваги', icon: TriangleAlert, permission: 'orders', labelKey: 'attentionNav' },
      { href: '/admin/chat', label: 'Онлайн-чат', icon: MessagesSquare, permission: 'chat' },
      { href: '/admin/abandoned-carts', label: 'Покинуті кошики', icon: ShoppingBasket, permission: 'abandoned_carts' },
      { href: '/admin/customers', label: 'Клієнти', icon: Users, permission: 'customers' },
    ],
  },
  {
    label: 'Каталог',
    items: [
      { href: '/admin/products', label: 'Товари', icon: Package, permission: 'products' },
      { href: '/admin/categories', label: 'Категорії', icon: FolderTree, permission: 'categories' },
      { href: '/admin/groups', label: 'Групи товарів', icon: Layers, permission: 'groups' },
      { href: '/admin/import', label: 'Імпорт', icon: FileUp, permission: 'import' },
      { href: '/admin/media', label: 'Медіатека', icon: Images, permission: 'products', labelKey: 'mediaNav' },
    ],
  },
  {
    label: 'Маркетинг',
    items: [
      { href: '/admin/promotions', label: 'Акції', icon: Percent, permission: 'promotions' },
      { href: '/admin/modal-ads', label: 'Модальна реклама', icon: Megaphone, permission: 'modal_ads' },
    ],
  },
  {
    label: 'Контент',
    items: [
      { href: '/admin/design', label: 'Конструктор', icon: LayoutTemplate, permission: 'design' },
      { href: '/admin/pages', label: 'Сторінки', icon: FileText, permission: 'pages' },
      { href: '/admin/articles', label: 'Статті', icon: Newspaper, permission: 'articles' },
      { href: '/admin/reviews', label: 'Відгуки та питання', icon: MessageSquare, permission: 'reviews' },
    ],
  },
  {
    label: 'Логистика',
    items: [
      { href: '/admin/delivery', label: 'Доставка', icon: Truck, permission: 'delivery' },
      { href: '/admin/payments', label: 'Платежі', icon: CreditCard, permission: 'payments' },
    ],
  },
  {
    label: 'Система',
    items: [
      { href: '/admin/users', label: 'Користувачі', icon: Shield, permission: 'users', ownerOnly: true },
      { href: '/admin/logs', label: 'Логи', icon: ScrollText, permission: 'logs', ownerOnly: true },
      {
        href: '/admin/error-logs',
        label: 'Логи помилок',
        icon: TriangleAlert,
        permission: 'logs',
        labelKey: 'errorLogsNav',
        ownerOnly: true,
      },
      {
        href: '/admin/cron',
        label: 'Cron',
        icon: Clock,
        permission: 'system_cron',
        labelKey: 'cronNav',
        ownerOnly: true,
      },
      {
        href: '/admin/ip-bans',
        label: 'Чорний список IP',
        icon: Ban,
        permission: 'ip_bans',
        ownerOnly: true,
      },
      { href: '/admin/settings', label: 'Налаштування', icon: Settings, permission: 'settings' },
      { href: '/admin/updates', label: 'Оновлення', icon: RefreshCw, permission: 'system_updates', ownerOnly: true },
      { href: '/admin/trash', label: 'Смітник', icon: Trash2, permission: 'trash' },
    ],
  },
]

export const ALL_PERMISSIONS: { key: PermissionKey; label: string; group: string }[] =
  NAV_SECTIONS.flatMap((section) =>
    section.items.map((item) => ({
      key: item.permission,
      label: item.label,
      group: section.label,
    })),
  )

/** A section in the language of the admin; `label` above is the fallback. */
export function permissionLabel(
  { key, label }: { key: PermissionKey; label: string },
  dict: { navItems: Record<string, string> },
): string {
  return dict.navItems[key] ?? label
}

/**
 * What the role editor offers: owner-only screens refuse staff whatever the role says.
 * Two screens of one permission (orders and "needs attention") are one line.
 */
export const GRANTABLE_PERMISSIONS = ALL_PERMISSIONS.filter(
  (p, n, all) =>
    all.findIndex((other) => other.key === p.key) === n &&
    !NAV_SECTIONS.some((s) => s.items.some((i) => i.permission === p.key && i.ownerOnly)),
)

export function isOwner(permissions: string[] | undefined | null): boolean {
  return Boolean(permissions?.includes('*'))
}

export function writePermission(key: PermissionKey): string {
  return `${key}:write`
}

export function readPermission(key: PermissionKey): string {
  return `${key}:read`
}

export function hasPermission(
  permissions: string[] | undefined | null,
  key: PermissionKey,
): boolean {
  if (!permissions) return false
  if (permissions.includes('*')) return true
  return (
    permissions.includes(key) ||
    permissions.includes(writePermission(key)) ||
    permissions.includes(readPermission(key))
  )
}

/**
 * Mutating a section: `*` or `{key}:write`.
 * A bare `{key}` (legacy roles) still writes. `{key}:read` alone does not.
 */
export function canWrite(
  permissions: string[] | undefined | null,
  key: PermissionKey,
): boolean {
  if (!permissions) return false
  if (permissions.includes('*')) return true
  if (permissions.includes(writePermission(key))) return true
  return permissions.includes(key) && !permissions.includes(readPermission(key))
}

// Map a path to the permission that guards it.
export function permissionForPath(pathname: string): PermissionKey | null {
  const clean = pathname.split('?')[0]
  // Dashboard is the exact /admin route.
  if (clean === '/admin') return 'dashboard'
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      if (item.href === '/admin') continue
      if (clean === item.href || clean.startsWith(item.href + '/')) return item.permission
    }
  }
  return null
}
