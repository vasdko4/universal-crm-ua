import { describe, expect, it, vi } from 'vitest'

const list = vi.hoisted(() => vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 10, totalPages: 0 })))
vi.mock('@/lib/session', () => ({}))
vi.mock('@/app/actions/articles', () => ({ getPublicPublishedArticles: list, getPublicPublishedArticleById: list }))
vi.mock('@/app/actions/pages', () => ({ getPublicPublishedPages: list, getPublicPublishedPageById: list }))
vi.mock('@/app/actions/feedback', () => ({ getPublicApprovedReviews: list, getPublicAnsweredQuestions: list }))

import { GET as articles } from '@/app/api/articles/route'
import { GET as article } from '@/app/api/articles/[id]/route'
import { GET as pages } from '@/app/api/pages/route'
import { GET as page } from '@/app/api/pages/[id]/route'
import { GET as reviews } from '@/app/api/reviews/route'
import { GET as questions } from '@/app/api/questions/route'

describe('public reads share one budget per address', () => {
  it('serves 60 a minute, then refuses every list and item', async () => {
    const req = () => new Request('https://shop.test/api/x')
    const params = Promise.resolve({ id: '1' })
    for (let i = 0; i < 60; i++) expect((await reviews(req())).status).toBe(200)
    const calls = list.mock.calls.length
    const refused = await Promise.all([
      articles(req()),
      article(req(), { params }),
      pages(req()),
      page(req(), { params }),
      reviews(req()),
      questions(req()),
    ])
    expect(refused.map((r) => r.status)).toEqual([429, 429, 429, 429, 429, 429])
    expect(list.mock.calls.length).toBe(calls)
  })
})
