export type ChatAuthor = 'visitor' | 'staff'

export type ChatMessage = {
  id: number
  author: ChatAuthor
  staffName: string | null
  body: string
  createdAt: string
}

export type ChatThread = {
  id: number
  name: string | null
  contact: string | null
  page: string | null
  closed: boolean
  /** The visitor has the shop open right now. */
  online: boolean
  unread: number
  last: string
  updatedAt: string
}

/** What the storefront window needs; texts are already in the visitor's language. */
export type PublicChat = { greeting: string; offline: string | null; contactRequired: boolean }

export const MAX_CHAT_TEXT = 2000
export const MAX_STAFF_TEXT = 4000
