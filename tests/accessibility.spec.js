import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test.use({ reducedMotion: 'reduce' })

const pages = [
  '/',
  '/#documentation',
  '/example.html',
  '/live.html',
  '/live.html#projects',
  '/live.html#project-0',
  '/live.html#library',
  '/live.html#analytics',
  '/live.html#settings',
]

for (const path of pages) {
  for (const theme of path.startsWith('/live') ? ['dark'] : ['dark', 'light']) {
    test(`WCAG A/AA automated checks on ${path} (${theme})`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'Run axe once per view in Chromium.')
      if (theme === 'light')
        await page.addInitScript(() => localStorage.setItem('gravita-theme', 'light'))
      await page.goto(path)
      if (path === '/example.html' && theme === 'light') {
        await page.locator('main > .g-menu summary').click()
        await page.click('[data-color=light]')
      }
      await expect(page.locator('main:visible h1')).toBeVisible()
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.allSettled(
          document
            .getAnimations()
            .filter((a) => a instanceof CSSTransition)
            .map((a) => a.finished),
        )
      })
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(
        results.violations.map(({ id, nodes }) => [
          id,
          nodes.map((n) => [n.target, n.failureSummary]),
        ]),
      ).toEqual([])
    })
  }
}

test('skip links move keyboard focus to the visible main content', async ({ page }) => {
  for (const [path, destination] of [
    ['/', '#components'],
    ['/#documentation', '#documentation'],
  ]) {
    await page.goto(path)
    await page.locator('.skip').press('Enter')
    await expect(page.locator(destination)).toBeFocused()
    await expect(page.locator(destination)).toBeInViewport()
  }
})
