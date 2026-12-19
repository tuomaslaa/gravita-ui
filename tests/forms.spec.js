import { test, expect } from '@playwright/test'
import { categories } from '../src/components.js'

async function setupForm(page) {
  page.on('pageerror', (error) => {
    throw error
  })
  // Exercise the standalone library without the gallery's document-wide handlers.
  await page.route('/form-fixture', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="stylesheet" href="/lib/gravita.css"><main><form></form></main>',
    }),
  )
  await page.goto('/form-fixture')
  const forms = categories.find((category) => category.id === 'forms')
  await page.evaluate(
    async (markup) => {
      const { initGravita } = await import('/lib/gravita.js')
      document.querySelector('form').innerHTML = markup
      window.gravita = initGravita(document.querySelector('main'))
      window.gravita.refresh()
    },
    forms.items
      .filter((item) => ['clients', 'quantity', 'notes'].includes(item.type))
      .map((item) => item.html)
      .join(''),
  )
}

test('multi-select retains hidden choices, submits native values and responds to Escape', async ({
  page,
}) => {
  await setupForm(page)
  const summary = page.locator('summary')
  await expect(summary).toContainText('2 selected')
  await summary.press('Enter')
  const search = page.getByLabel('Filter clients')
  await search.fill('NORTH')
  await expect(page.locator('.g-check:visible')).toHaveCount(1)
  await search.press('Enter')
  await page.getByRole('checkbox', { name: 'North' }).press('Space')
  await expect(summary).toContainText('3 selected')
  expect(
    await page.locator('form').evaluate((form) => new FormData(form).getAll('client')),
  ).toEqual(['lumen', 'north', 'orbit'])
  await search.fill('unknown')
  await expect(page.getByRole('status')).toHaveText('No matches')
  await search.press('Escape')
  await expect(search).toHaveValue('')
  await search.press('Escape')
  await expect(summary).toBeFocused()
  await expect(search).toBeHidden()
  await page.locator('form').evaluate((form) => form.reset())
  await expect(summary).toContainText('2 selected')
})

test('stepper handles fractional steps, limits, events, reset and destroy', async ({ page }) => {
  await setupForm(page)
  const input = page.getByRole('spinbutton', { name: 'Team seats' })
  const up = page.getByRole('button', { name: 'Increase Team seats' })
  const down = page.getByRole('button', { name: 'Decrease Team seats' })
  await input.evaluate((field) => {
    Object.assign(field, { min: '0.1', max: '0.65', step: '0.25', defaultValue: '0.1' })
    window.events = []
    for (const type of ['input', 'change'])
      field.form.addEventListener(type, () => window.events.push(type))
    window.gravita.refresh()
  })
  await expect(down).toBeDisabled()
  await up.click()
  await expect(input).toHaveValue('0.35')
  expect(await page.evaluate(() => window.events)).toEqual(['input', 'change'])
  await up.press('Enter')
  await expect(input).toHaveValue('0.6')
  await expect(up).toBeDisabled()
  await down.click()
  await input.press('ArrowDown')
  await expect(down).toBeDisabled()
  await input.fill('0.6')
  await input.evaluate((field) => field.form.reset())
  await expect(input).toHaveValue('0.1')
  await expect(up).toBeEnabled()
  await input.evaluate((field) => {
    field.readOnly = true
    window.gravita.refresh()
  })
  await expect(up).toBeDisabled()
  await input.evaluate((field) => {
    field.readOnly = false
    window.gravita.refresh()
    window.gravita.destroy()
  })
  await up.click()
  await expect(input).toHaveValue('0.1')
})

test('textarea follows native maxlength, grows, resets and hides the optional counter', async ({
  page,
}) => {
  await setupForm(page)
  const notes = page.getByLabel('Project notes')
  const initial = await notes.boundingBox()
  expect(initial.height).toBeGreaterThan(80)
  await notes.fill('Line\n'.repeat(20))
  await expect(notes).toHaveAccessibleDescription('100 / 240')
  if (await page.evaluate(() => CSS.supports('field-sizing: content')))
    expect((await notes.boundingBox()).height).toBeGreaterThan(initial.height)
  await notes.fill('x'.repeat(250))
  await expect(notes).toHaveValue('x'.repeat(240))
  await notes.evaluate((field) => field.form.reset())
  await expect(notes).toHaveAccessibleDescription('0 / 240')
  await notes.evaluate((field) => {
    field.removeAttribute('maxlength')
    window.gravita.refresh()
  })
  await expect(page.locator('.g-textarea small')).toBeHidden()
})

test('studio combines client filters and page size and saves notes as text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/live.html#projects')
  await page.locator('.g-multiselect summary').click()
  await page.getByLabel('Filter clients').fill('lum')
  await page.getByLabel('Lumen', { exact: true }).check()
  await expect(page.locator('tbody tr')).toHaveCount(2)
  await page.getByRole('spinbutton', { name: 'Rows per page' }).fill('1')
  await expect(page.locator('tbody tr:visible')).toHaveCount(1)
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.locator('tbody tr:visible')).toContainText('Afterglow')
  await page.getByRole('button', { name: 'View Afterglow' }).click()
  const notes = page.getByLabel('Project notes')
  const text = 'Review <cover> & crop'
  await notes.fill(text)
  await notes.blur()
  await expect(page.locator('.g-toast')).toContainText('Notes saved')
  await page.reload()
  await expect(notes).toHaveValue(text)
})
