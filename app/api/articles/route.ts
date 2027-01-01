import { getPublicPublishedArticles, createArticle, type ArticleInput } from '@/app/actions/articles'
import { ok, fail, parseListParams, readJson, parsePositiveInt } from '@/lib/api/helpers'
import { getAdminUserWithWritePermission } from '@/lib/session'
import { isPublicReadLimited } from '@/lib/api/rate-limit'
import { csrfCheck } from '@/lib/api/csrf'
import { localeFromRequest } from '@/lib/i18n/request-locale'
import { localizeContent } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'

export async function GET(req: Request) {
  if (await isPublicReadLimited(req)) return fail('rate_limited', 429)
  const { page, pageSize, search, searchParams, error } = parseListParams(req.url)
  if (error) return fail(error, 400)
  const catParam = searchParams.get('categoryId')
  let categoryId: number | 'all' = 'all'
  if (catParam != null && catParam !== '') {
    const parsed = parsePositiveInt(catParam)
    if (parsed == null) return fail('Некорректный categoryId', 400)
    categoryId = parsed
  }
  const locale = localeFromRequest(req)
  const dict = getDictionary(locale)
  const result = await getPublicPublishedArticles({
    page,
    pageSize,
    search,
    categoryId,
  })
  const items = result.items.map((a) => {
    return {
      ...localizeContent(a, locale),
      categoryName: a.categorySlug
        ? (dict.articles.categoryNames[a.categorySlug] ?? a.categoryName)
        : a.categoryName,
    }
  })
  return ok(items, {
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    totalPages: result.totalPages,
    locale,
  })
}

export async function POST(req: Request) {
  // CSRF first (audit #5): a cross-site POST from an attacker's page runs
  // with the admin's cookies — refuse a foreign Origin before any auth or
  // DB work. No-Origin requests (non-browser clients) are allowed.
  const csrf = csrfCheck(req)
  if (csrf) return csrf
  if (!(await getAdminUserWithWritePermission('articles'))) return fail('Не авторизовано', 403)
  const body = await readJson<ArticleInput>(req)
  if (!body) return fail('Некорректный JSON')
  const result = await createArticle(body)
  if (!result.success) return fail(result.error ?? 'Ошибка создания', 422)
  return ok({ created: true })
}
