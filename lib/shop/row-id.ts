/**
 * The row id in an old `/product/123` or `/category/123` address, or null.
 * A number above the integer column's range makes PostgreSQL throw, and the
 * visitor would get an error page instead of "not found".
 */
export function toRowId(value: string): number | null {
  if (!/^\d{1,10}$/.test(value)) return null
  const id = Number(value)
  return id > 0 && id <= 2_147_483_647 ? id : null
}
