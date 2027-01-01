import { fail, ok, parsePositiveInt } from '@/lib/api/helpers'
import { countUnread, listThreads, markStaffRead, messagesOf } from '@/lib/chat/store'
import { getAdminUserWithPermission } from '@/lib/session'

export const dynamic = 'force-dynamic'

function fresh(data: unknown) {
  const res = ok(data)
  res.headers.set('Cache-Control', 'private, no-store')
  return res
}

/** Polled by the admin: `?count` for the alert, `?thread=ID` for the open conversation, else the list. */
export async function GET(req: Request) {
  if (!(await getAdminUserWithPermission('chat'))) return fail('unauthorized', 401)
  const params = new URL(req.url).searchParams
  if (params.has('count')) return fresh({ unread: await countUnread() })
  const id = parsePositiveInt(params.get('thread'))
  if (id != null) {
    await markStaffRead(id)
    return fresh({ threads: await listThreads(), messages: await messagesOf(id) })
  }
  return fresh({ threads: await listThreads(), messages: [] })
}
