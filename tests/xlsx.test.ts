import { describe, it, expect } from 'vitest'
import { buildXlsx } from '@/lib/xlsx'

describe('buildXlsx', () => {
  it('produces a zip with workbook and sheet parts', () => {
    const buf = buildXlsx('Товари', ['Назва', 'Ціна'], [['Кабель & <тест>', 199.5], ['Другий', null]])
    // Zip local file header signature.
    expect(buf.subarray(0, 4).toString('hex')).toBe('504b0304')
    const text = buf.toString('utf8')
    expect(text).toContain('[Content_Types].xml')
    expect(text).toContain('xl/worksheets/sheet1.xml')
    expect(text).toContain('Кабель &amp; &lt;тест&gt;')
    expect(text).toContain('<v>199.5</v>')
    expect(text).toContain('Товари')
  })
})
