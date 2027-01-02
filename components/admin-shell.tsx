'use client'

import { useState, type ReactNode } from 'react'
import { AdminSidebar, type SidebarUser } from '@/components/admin-sidebar'
import { AdminHeader } from '@/components/admin-header'
import { GlobalSearch } from '@/components/admin/global-search'
import { ChatAlert } from '@/components/chat/chat-alert'
import { NewOrderAlert } from '@/components/admin/new-order-alert'
import { hasPermission } from '@/lib/permissions'

// Client shell for the admin area: holds the mobile navigation drawer state.
// On desktop the sidebar is a permanent rail; on mobile it is hidden and
// opens as a slide-over from the header's menu button, with full section
// and item labels (the icon-only rail is unreadable on touch, where title
// tooltips don't exist).
export function AdminShell({
  user,
  storeName,
  logoUrl,
  faviconUrl,
  adminTheme,
  children,
}: {
  user: SidebarUser
  storeName: string
  logoUrl: string | null
  faviconUrl: string | null
  adminTheme: string
  children: ReactNode
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-muted/30" data-admin-theme={adminTheme}>
      <AdminSidebar
        user={user}
        storeName={storeName}
        logoUrl={logoUrl}
        faviconUrl={faviconUrl}
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        <AdminHeader onMenuClick={() => setMobileNavOpen(true)} />
        <GlobalSearch permissions={user.permissions} />
        {hasPermission(user.permissions, 'orders') && <NewOrderAlert />}
        {hasPermission(user.permissions, 'chat') && <ChatAlert />}
        <div className="flex-1">{children}</div>
      </main>
    </div>
  )
}
