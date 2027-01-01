import { ChatManager } from '@/components/chat/chat-manager'
import { listThreads } from '@/lib/chat/store'
import { requirePermission } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function ChatPage() {
  await requirePermission('chat')
  return (
    <main className="p-4 md:p-6">
      <ChatManager initial={await listThreads()} />
    </main>
  )
}
