import { test, expect } from '@playwright/test'

test.beforeEach(async ({ context, baseURL }) => {
  // No language question over the page.
  await context.addCookies([{ name: 'locale', value: 'uk', url: baseURL! }])
})

test('a missing page keeps the header and the footer', async ({ page }) => {
  for (const path of ['/product/no-such-product', '/no-such-page']) {
    expect((await page.goto(path))?.status()).toBe(404)
    await expect(page.locator('header').first()).toBeVisible()
    await expect(page.locator('footer').first()).toBeVisible()
  }
})

test('the category menu closes by a second click and by Escape', async ({ page }) => {
  await page.goto('/articles')
  await expect(page.locator('[data-testid="cart-ready"]')).toHaveAttribute('data-ready', '1')
  const button = page.locator('.tpl-catalog-btn').first()
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  await page.waitForTimeout(600)
  await button.click()
  await expect(button).toHaveAttribute('aria-expanded', 'false')
  await button.click()
  await page.keyboard.press('Escape')
  await expect(button).toHaveAttribute('aria-expanded', 'false')
})
