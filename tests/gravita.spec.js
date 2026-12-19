import { test, expect } from '@playwright/test'
import { unzipSync } from 'fflate'
import { readFileSync } from 'node:fs'

async function prepareClipboard(page, context) {
  if (context.browser().browserType().name() === 'chromium') {
    await context.grantPermissions(['clipboard-write', 'clipboard-read'])
    return
  }
  // Other engines don't support granting clipboard permissions through Playwright.
  await page.evaluate(() => {
    let value = ''
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          value = text
        },
        readText: async () => value,
      },
    })
  })
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  await page.goto('/')
  await expect(page.locator('.example')).toHaveCount(39)
})
test('ball drag and spring, pause, physics and themes', async ({ page }) => {
  await page.click('#pause')
  await expect(page.locator('#pause')).toHaveAccessibleName('Play animation')
  const orb = page.locator('#orb')
  const initial = await orb.boundingBox()
  const x = initial.x + initial.width / 2,
    y = initial.y + initial.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 125, y + 75, { steps: 10 })
  await expect.poll(async () => (await orb.boundingBox()).x).toBeLessThan(initial.x - 100)
  await page.mouse.up()
  await expect.poll(async () => Math.abs((await orb.boundingBox()).x - initial.x)).toBeLessThan(1)
  await page.click('#settings')
  await page.locator('[data-key=mass]').press('End')
  await expect(page.locator('.mass input')).toHaveValue('2')
  await page.click('#reset')
  await expect(page.locator('.mass input')).toHaveValue('1')
  await page.keyboard.press('Escape')
  await expect(page.locator('#physics')).toBeHidden()
  await page.click('#theme')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})
test('magnet, neighboring cards, switch, menu and modal', async ({ page }) => {
  await page.click('.actions a')
  await page.waitForURL('**/#components')
  const button = page.locator('.magnet button')
  await button.evaluate((element) => element.scrollIntoView({ block: 'center' }))
  await expect(button).toBeInViewport()
  const rect = await button.boundingBox()
  await page.mouse.move(rect.x - 12, rect.y + 18)
  await expect.poll(async () => (await button.boundingBox()).x).toBeLessThan(rect.x - 3)
  const cards = page.locator('.g-card')
  await cards.first().click()
  await expect(cards.first()).toHaveAttribute('aria-pressed', 'true')
  await expect(cards.nth(1)).toHaveAttribute('aria-pressed', 'false')
  await page.click('.modal>button')
  await expect(page.locator('#gravita')).toBeVisible()
  await expect(page.locator('.example[data-displaced]')).toHaveCount(39)
  await page.click('#gravita button')
  await expect(page.locator('#gravita')).toBeHidden()
  await expect(page.locator('.example[data-displaced]')).toHaveCount(0)
  await page.click('.toggle input')
  await expect(page.locator('[data-key=pull]')).toHaveValue('0')
  await page.click('.menu .g-menu summary')
  await expect(page.locator('.g-menu a').last()).toBeVisible()
  await page.click('.g-menu a:last-child')
  await expect(page.locator('.docs')).toBeVisible()
  await page.locator('.doc-links').getByRole('button', { name: 'Gravita modal' }).click()
  await page.click('#detail .modal>button')
  await expect(page.locator('#gravita-full')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#gravita-full')).toBeHidden()
  await expect(page.locator('#detail')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#detail')).toBeHidden()
})
test('copy and expand all thirty-nine components', async ({ page, context }) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await prepareClipboard(page, context)
  await page.click('#code')
  await expect(page.locator('#gallery pre:visible')).toHaveCount(39)
  await page.locator('.example:has(.magnet) .copy').click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('g-magnet')
  await page.click('#preview')
  for (const button of await page.locator('.expand').all()) {
    await button.click()
    await expect(page.locator('#detail pre')).toBeVisible()
    await page.click('#detail .row button')
    await expect(page.locator('#detail')).toBeHidden()
  }
})
test('mobile, reduced motion and keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 375, height: 720 })
  await page.reload()
  await expect(page.locator('#pause')).toHaveAccessibleName('Play animation')
  await page.click('#nav-toggle')
  await page.click('#nav a[href="#components"]')
  await expect(page.locator('#nav')).toBeHidden()
  await page.locator('.g-card').last().press('Enter')
  await expect(page.locator('.g-card').last()).toHaveAttribute('aria-pressed', 'true')
  await page.click('#code')
  for (const width of [320, 375, 700, 780, 1000, 1440]) {
    await page.setViewportSize({ width, height: 750 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})
test('the downloaded package runs independently', async ({ page }) => {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('.download')])
  const files = unzipSync(readFileSync(await download.path()))
  expect(Object.keys(files)).toEqual([
    'lib/gravita.css',
    'lib/gravita.js',
    'lib/gravita.d.ts',
    'lib/gravita.css.d.ts',
    'LICENSE',
    'ARTWORK.md',
    'README.md',
    'example.html',
    'studio.css',
    'studio.js',
    'studio.woff2',
    'live.html',
    'studio-icons.svg',
    'studio-licenses.txt',
    'scenes/lyra.webp',
    'scenes/sol.webp',
    'scenes/cygnus.webp',
    'scenes/dusk.webp',
  ])
  expect(Buffer.from(files.LICENSE)).toEqual(readFileSync('LICENSE'))
  await page.route('http://localhost:4999/**', (route) => {
    const file = files[new URL(route.request().url()).pathname.slice(1)]
    const contentType = route.request().url().endsWith('.svg')
      ? 'image/svg+xml'
      : route.request().url().endsWith('.woff2')
        ? 'font/woff2'
        : route.request().url().endsWith('.webp')
          ? 'image/webp'
          : route.request().url().endsWith('.css')
            ? 'text/css'
            : route.request().url().endsWith('.js')
              ? 'text/javascript'
              : 'text/html'
    return file
      ? route.fulfill({ body: Buffer.from(file), contentType })
      : route.fulfill({ status: 404 })
  })
  await page.goto('http://localhost:4999/example.html')
  await expect(page.locator('main > h2')).toHaveCount(5)
  await page.getByRole('button', { name: 'Increase Team seats' }).click()
  await expect(page.getByRole('spinbutton', { name: 'Team seats' })).toHaveValue('4')
  await page.getByLabel('Project notes').fill('Orbit')
  await expect(page.locator('.g-textarea small')).toHaveText('5 / 240')
  await page.locator('.g-multiselect summary').click()
  await page.getByLabel('Filter clients').fill('form')
  await expect(page.locator('.g-multiselect label:visible')).toHaveCount(1)
  await page.locator('.g-chart button[data-color]').first().click()
  await expect(page.locator('html')).not.toHaveAttribute('data-theme')
  await page.click('[data-read-all]')
  await expect(page.locator('[data-unread-only] span')).toHaveText('0')
  await page.locator('.g-timeline summary').first().click()
  await expect(page.locator('.g-timeline details[open]')).toHaveCount(2)
  await page.click('.g-progress button')
  await expect(page.locator('.g-progress button')).toHaveAccessibleName('Pause progress')
  await page.click('.g-progress button')
  await page.locator('.g-table th button').last().click()
  await expect(page.locator('.g-table tbody tr').first()).toContainText('Nova')
  await page.locator('.g-password input').fill('sample input')
  await expect(page.locator('.g-length span')).toHaveText('Minimum length met')
  await page.click('[data-add-tag=Motion]')
  await expect(page.locator('.g-tags input[type=hidden]')).toHaveCount(3)
  await page.locator('.g-rating input[value="3"]').check()
  await expect(page.locator('.g-rating output')).toHaveText('3 out of 5')
  await page.locator('.g-area-plot').press('Home')
  await expect(page.locator('.g-area-value strong')).toHaveText('840')
  await page.click('[aria-label="Move Sol up"]')
  await expect(page.locator('.g-sort li').first()).toHaveAttribute('data-id', 'sol')
  await page.click('[data-swatch="#638bff"]')
  await expect(page.locator('.g-color input[type=color]')).toHaveValue('#638bff')
  await page.locator('.g-table .g-row-button').first().click()
  await expect(page.locator('.g-row-view')).toHaveAccessibleName('Nova')
  await page.click('.g-row-view button')
  await page.locator('.g-date:has(> input[type=date]) .g-date-open').click()
  await page.locator('.g-calendar [data-clear]').click()
  await expect(page.locator('.g-date input[type=date]')).toHaveValue('')
  await page.locator('.g-date:has(> input[type=time]) .g-date-open').click()
  await page.selectOption('.g-clock [aria-label=Period]', 'PM')
  await page.click('.g-calendar [data-apply]')
  await expect(page.locator('.g-date input[type=time]')).toHaveValue('21:30')
  await page.click('.g-command > button')
  await page.click('.g-results a[href="#price"]')
  await expect(page.locator('.g-interval output')).toHaveText('$45 – $185')
  await expect(page.locator('.g-step-rail [aria-current]')).toContainText('Name')
  await page
    .locator('.g-dropzone input')
    .setInputFiles({ name: 'demo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('demo') })
  await expect(page.locator('.g-file-list')).toContainText('demo.pdf')
  await page.getByRole('radio', { name: 'List' }).check()
  await expect(page.getByRole('radio', { name: 'Grid' })).not.toBeChecked()
  await page.getByRole('textbox', { name: 'Email address' }).fill('user@example.com')
  await expect(page.locator('.g-field')).toHaveAttribute('data-valid', '')
  await page.getByRole('checkbox', { name: 'All channels' }).click()
  await expect(page.locator('.g-checks input:checked')).toHaveCount(4)
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.locator('.g-pagination li:visible').first()).toContainText('Cygnus')

  await expect
    .poll(() =>
      page
        .locator('.g-carousel img, .g-compare img')
        .evaluateAll((imgs) => imgs.filter((img) => img.naturalWidth > 0).length),
    )
    .toBe(5)
  await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(page.locator('.g-carousel figure:visible figcaption')).toHaveText('Sol')
  await expect(page.locator('.g-chart-value strong')).toHaveText('64%')
  await expect(page.locator('.g-compare input')).toHaveAttribute('aria-valuetext', '48% Dusk')
  await page.getByRole('tab', { name: 'Week' }).click()
  await expect(page.getByRole('tabpanel')).toContainText('8,612')
  await page.click('[data-g-toast]')
  await expect(page.locator('.g-toast')).toContainText('saved')
  await page.click('.g-toast button')
  await page.getByRole('combobox').fill('nep')
  await page.getByRole('option', { name: 'Neptune' }).click()
  await expect(page.getByRole('combobox')).toHaveValue('Neptune')
  await page.locator('.g-accordion summary').last().click()
  await expect(page.locator('.g-accordion details[open]')).toHaveCount(1)
  await page.locator('.g-info').focus()
  await expect(page.getByRole('tooltip')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.click('[data-g-open]')
  await expect(page.locator('dialog')).toBeVisible()
  await page.click('dialog button')
  await page.click('main > .g-menu summary')
  await page.click('[data-color=light]')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.goto('http://localhost:4999/live.html')
  await expect(page.getByRole('heading', { name: 'Studio overview' })).toBeVisible()
  await page.click('[aria-label="View Lyra"]')
  await expect(page.locator('h1')).toHaveText('Lyra')
  await expect(page.locator('.single img').first()).toHaveJSProperty('complete', true)
})
test('tabs support keyboard navigation and independent previews', async ({ page }) => {
  const tabs = page.locator('#gallery [role=tab]')
  const panel = page.locator('#gallery [role=tabpanel]:visible')
  await tabs.nth(1).click()
  await expect(panel).toContainText('8,612')
  await expect(panel).toHaveAccessibleName('Week')
  await tabs.nth(1).press('End')
  await expect(tabs.last()).toBeFocused()
  await tabs.last().press('ArrowRight')
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true')
  await tabs.first().press('ArrowLeft')
  await expect(panel).toContainText('34,901')
  await page.getByRole('button', { name: 'Expand Spring tabs' }).click()
  await expect(page.locator('#detail [role=tabpanel]:visible')).toContainText('1,284')
  await page.locator('#detail [role=tab]').last().click()
  await page.locator('#detail [role=tab]').last().press('Home')
  await expect(page.locator('#detail [role=tab]').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel).toContainText('34,901')
})

test('toasts stack, dismiss, expire, and stay usable inside the preview dialog', async ({
  page,
}) => {
  const trigger = page.locator('#gallery [data-g-toast]')
  await trigger.scrollIntoViewIfNeeded()
  for (let i = 0; i < 4; i++) await trigger.press('Enter')
  const items = page.locator('.g-toast')
  await expect(items).toHaveCount(3)
  await items.first().locator('button').press('Escape')
  await expect(items).toHaveCount(2)
  await page.getByRole('button', { name: 'Expand Toast notifications' }).click()
  await page.locator('#detail [data-g-toast]').click()
  await expect(page.locator('#detail .g-toast')).toContainText('Your changes have been saved.')
  await page.locator('#detail .g-toast button').click()
  await expect(items).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.mouse.move(1, 1)
  await trigger.press('Enter')
  await expect(items).toHaveCount(1)
  await expect(items).toHaveCount(0, { timeout: 8000 })
})

test('autocomplete filters and selects with pointer or keyboard, including in dialogs', async ({
  page,
}) => {
  const field = page.getByRole('combobox')
  await field.fill('m')
  await expect(page.getByRole('option')).toHaveText(['Mercury', 'Mars'])
  await field.press('ArrowUp')
  await field.press('Enter')
  await expect(field).toHaveValue('Mars')
  await expect(field).toHaveAttribute('aria-expanded', 'false')
  await field.fill('abc')
  await expect(page.locator('.g-combobox [role=status]')).toHaveText('No matches')
  await field.fill('ur')
  await page.getByRole('option', { name: 'Saturn' }).click()
  await expect(field).toHaveValue('Saturn')
  await page.getByRole('button', { name: 'Expand Autocomplete' }).click()
  const deep = page.locator('#detail input')
  await deep.fill('ea')
  await deep.press('ArrowDown')
  await deep.press('Escape')
  await expect(deep).toHaveValue('ea')
  await expect(deep).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('#detail')).toBeVisible()
})
test('accordions are independent and respond to keyboard controls', async ({ page }) => {
  const group = page.locator('#gallery .g-accordion')
  await group.locator('summary').last().press('Enter')
  await expect(group.locator('details[open] summary')).toHaveText('What is bounce?')
  await page.getByRole('button', { name: 'Expand Accordion' }).click()
  const preview = page.locator('#detail .g-accordion')
  await expect(preview.locator('details[open] summary')).toHaveText('What is mass?')
  await preview.locator('summary').last().press('Space')
  await expect(preview.locator('details[open] summary')).toHaveText('What is bounce?')
  await page.keyboard.press('Escape')
  await expect(group.locator('details[open] summary')).toHaveText('What is bounce?')
})
test('tooltip works with hover, focus, Escape and touch', async ({ page, browser }) => {
  const info = page.locator('.g-info')
  const tip = page.locator('[role=tooltip]')
  await info.evaluate((element) => element.scrollIntoView({ block: 'center' }))
  await info.hover()
  await expect(tip).toBeVisible()
  await tip.hover()
  await expect(tip).toBeVisible()
  await page.mouse.move(1, 1)
  await expect(tip).toBeHidden()
  await info.focus()
  await expect(info).toHaveAccessibleDescription('6.8 GB of 10 GB used')
  await expect(tip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tip).toBeHidden()
  const touch = await browser.newPage({ hasTouch: true, viewport: { width: 360, height: 720 } })
  try {
    await touch.goto(page.url())
    await touch.locator('.g-info').tap()
    await expect(touch.getByRole('tooltip')).toBeVisible()
    await touch.locator('.storage strong').tap()
    await expect(touch.locator('[role=tooltip]')).toBeHidden()
    await touch.getByRole('combobox').tap()
    await touch.getByRole('option', { name: 'Earth' }).tap()
    await expect(touch.getByRole('combobox')).toHaveValue('Earth')
  } finally {
    await touch.close()
  }
})

test('orbit carousel wraps, swipes and tracks the active page independently', async ({ page }) => {
  const carousel = page.locator('#gallery .g-carousel')
  await carousel.scrollIntoViewIfNeeded()
  const caption = carousel.locator('figure:visible figcaption')
  const next = carousel.getByRole('button', { name: 'Next slide' })
  await expect(caption).toHaveText('Lyra')
  await next.click()
  await expect(caption).toHaveText('Sol')
  await next.press('ArrowRight')
  await expect(caption).toHaveText('Cygnus')
  await next.click()
  await expect(caption).toHaveText('Lyra')
  const { x, y, width, height } = await carousel.boundingBox()
  await page.mouse.move(x + width * 0.8, y + height * 0.4)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.2, y + height * 0.4, { steps: 10 })
  await page.mouse.up()
  await expect(caption).toHaveText('Sol')
  await expect(carousel.locator('[aria-current=true]')).toHaveAccessibleName('Show Sol')
  await page.getByRole('button', { name: 'Expand Orbit carousel' }).click()
  await page.setViewportSize({ width: 320, height: 780 })
  await expect
    .poll(() => page.locator('#detail').evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBe(0)
  await page.locator('#detail').getByRole('button', { name: 'Show Cygnus' }).click()
  await expect(page.locator('#detail figure:visible figcaption')).toHaveText('Cygnus')
  await page.keyboard.press('Escape')
  await expect(caption).toHaveText('Sol')
})

test('chart segments preview shares and legend selection persists', async ({ page }) => {
  const chart = page.locator('#gallery .g-chart')
  await chart.scrollIntoViewIfNeeded()
  const readout = chart.locator('.g-chart-value strong')
  await expect(readout).toHaveText('64%')
  const ring = await chart.locator('.g-chart-dial').boundingBox()
  await page.mouse.move(ring.x + ring.width * 0.13, ring.y + ring.height * 0.5)
  await expect(readout).toHaveText('24%')
  await page.mouse.down()
  await page.mouse.up()
  await page.mouse.move(1, 1)
  await expect(chart.getByRole('button', { name: /Videos/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await chart.getByRole('button', { name: /Files/ }).press('Enter')
  await expect(readout).toHaveText('12%')
  await page.mouse.move(10, 10)
  await expect(readout).toHaveText('12%')
})

test('comparison tracks pointer drag and keyboard values', async ({ page }) => {
  const slider = page.getByRole('slider', { name: 'Compare dusk and night' })
  await slider.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await slider.boundingBox()
  await page.mouse.move(x + width * 0.48, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.8, y + height / 2, { steps: 8 })
  await page.mouse.up()
  expect(Number(await slider.inputValue())).toBeCloseTo(80, 0)
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuetext', '0% Dusk')
  await slider.press('End')
  await expect(slider).toHaveAttribute('aria-valuetext', '100% Dusk')
  await slider.press('ArrowLeft')
  await expect(slider).toHaveValue('99')
})

test('text fields validate on blur, recover, and clear without losing focus', async ({ page }) => {
  const field = page.getByRole('textbox', { name: 'Email address' })
  await field.fill('incomplete')
  await expect(field).toHaveAttribute('aria-invalid', 'false')
  await field.press('Tab')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('.g-error')).toContainText('name@example.com')
  await field.fill('hello@example.com')
  await expect(field).toHaveAttribute('aria-invalid', 'false')
  await expect(page.locator('.g-field')).toHaveAttribute('data-valid', '')
  await page.getByRole('button', { name: 'Clear Email address' }).click()
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('')
  await field.blur()
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Expand Text field' }).click()
  const modalField = page.locator('#detail .g-field input')
  await page.locator('#detail .g-field label').click()
  await expect(modalField).toBeFocused()
  await expect(modalField).toHaveAttribute('aria-invalid', 'false')
})

test('select all, partial state, disabled options and form reset', async ({ page }) => {
  const group = page.locator('.g-checks')
  const master = group.getByRole('checkbox', { name: 'All channels' })
  const selected = group.locator('input[name=channels]:checked')
  await expect(master).toHaveJSProperty('indeterminate', true)
  await master.press('Space')
  await expect(selected).toHaveCount(3)
  await expect(master).toBeChecked()
  await master.click()
  await expect(selected).toHaveCount(0)
  await group.getByRole('checkbox', { name: 'SMS' }).check()
  await expect(master).toHaveJSProperty('indeterminate', true)
  await group.evaluate((el) => {
    const form = document.createElement('form')
    el.before(form)
    form.append(el)
    form.reset()
  })
  await expect(selected).toHaveCount(2)
  await group.locator('input[value=sms]').evaluate((el) => (el.disabled = true))
  await master.click()
  await expect(group.locator('input[value=sms]')).not.toBeChecked()
  await expect(master).toHaveJSProperty('indeterminate', false)
})

test('pagination changes the list, handles keyboard navigation and keeps previews independent', async ({
  page,
}) => {
  const group = page.locator('#gallery .g-pagination')
  const rows = group.locator('li:visible')
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('Lyra')
  await expect(group.getByRole('button', { name: 'Previous page' })).toBeDisabled()
  await group.getByRole('button', { name: 'Next page' }).click()
  await expect(rows.first()).toContainText('Cygnus')
  await expect(group.getByRole('status')).toHaveText('3–4 of 6')
  await page.keyboard.press('End')
  await expect(rows.first()).toContainText('Gravita.css')
  await expect(group.getByRole('button', { name: 'Next page' })).toBeDisabled()
  await page.keyboard.press('ArrowLeft')
  await expect(group.locator('[aria-current]')).toHaveText('2')
  await page.getByRole('button', { name: 'Expand Pagination' }).click()
  await expect(page.locator('#detail .g-pagination li:visible').first()).toContainText('Lyra')
  await page.keyboard.press('Escape')
  await expect(group.locator('[aria-current]')).toHaveText('2')
})

test('date picker supports leap days, bounds, keyboard controls, clearing and independent dialogs', async ({
  page,
}) => {
  const field = page.locator('#gallery .g-date input')
  await field.evaluate((input) => {
    input.value = '2028-01-31'
    input.min = '2028-01-30'
    input.max = '2028-03-04'
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  const trigger = page.locator('#gallery .g-date-open')
  await trigger.click()
  await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled()
  await page.keyboard.press('PageDown')
  await expect(page.locator('.g-calendar button:focus')).toHaveAttribute('data-date', '2028-02-29')
  await page.keyboard.press('Enter')
  await expect(field).toHaveValue('2028-02-29')
  await trigger.click()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('.g-calendar button:focus')).toHaveAttribute('data-date', '2028-03-04')
  await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(field).toHaveValue('2028-02-29')
  await expect(page.locator('.g-calendar')).toHaveCount(0)
  await page.locator('#gallery .g-week [data-date="2028-03-01"]').click()
  await expect(field).toHaveValue('2028-03-01')
  await trigger.click()
  await page.locator('.g-calendar [data-clear]').click()
  await expect(field).toHaveValue('')
  await page.getByRole('button', { name: 'Expand Date picker' }).click()
  await page.locator('#detail .g-date-open').click()
  await page.locator('#detail .g-calendar [data-today]').click()
  await expect(page.locator('#detail')).toBeVisible()
  await expect(field).toHaveValue('')
})
test('dropzone filters files, supports dropping and removes files from the native input', async ({
  page,
}) => {
  const input = page.locator('.g-dropzone input')
  const zone = page.locator('.g-dropzone')
  await input.setInputFiles([
    { name: 'stars.PNG', mimeType: 'image/png', buffer: Buffer.from('test') },
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('text') },
    { name: 'large.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(5242881) },
  ])
  await expect(zone.locator('[role=status]')).toContainText('notes.txt')
  await expect(zone.locator('[role=status]')).toContainText('large.pdf')
  await expect(zone.locator('.g-file-list > div')).toHaveCount(1)
  await expect
    .poll(() => input.evaluate((i) => Array.from(i.files, (f) => f.name)))
    .toEqual(['stars.PNG'])
  await zone.evaluate((el) => {
    const dataTransfer = new DataTransfer()
    for (const name of ['one.pdf', 'two.pdf'])
      dataTransfer.items.add(new File(['demo'], name, { type: 'application/pdf' }))
    for (const event of ['dragenter', 'dragover', 'drop'])
      el.dispatchEvent(new DragEvent(event, { dataTransfer, bubbles: true, cancelable: true }))
  })
  await expect(zone.locator('[role=status]')).toBeEmpty()
  await expect(zone.locator('.g-file-list > div')).toHaveCount(2)
  await page.getByRole('button', { name: 'Remove one.pdf' }).click()
  await expect(page.getByRole('button', { name: 'Remove two.pdf' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(input).toBeFocused()
  expect(await input.evaluate((i) => i.files.length)).toBe(0)
})
test('radio cards support arrow keys and preserve separate preview selections', async ({
  page,
}) => {
  const grid = page.getByRole('radio', { name: 'Grid' })
  await expect(grid).toBeChecked()
  await grid.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Board' })).toBeChecked()
  await page.getByRole('button', { name: 'Expand Radio cards' }).click()
  await expect(page.locator('#detail input[value=grid]')).toBeChecked()
  await page.locator('#detail .g-radios label').first().click()
  await expect(page.locator('#detail input[value=list]')).toBeChecked()
  await page.keyboard.press('Escape')
  await expect(page.locator('#gallery input[value=board]')).toBeChecked()
})

test('picker settings update the preview and code and preserve local hours across modes', async ({
  page,
}) => {
  await page.click('[aria-label="Expand Date picker"]')
  const demo = page.locator('#detail')
  const field = demo.locator('.g-date > input')
  const clock = demo.locator('.g-clock')
  await demo.locator('[data-mode=datetime-local]').click()
  await demo.locator('[data-option=format]').selectOption('medium')
  await demo.locator('[data-option=clock]').selectOption('12')
  await demo.locator('[data-option=week]').selectOption('0')
  await demo.locator('[data-option=step]').selectOption('600')
  await expect(demo.locator('.g-week small').first()).toHaveText('Sun')
  await demo.locator('[data-option=layout]').selectOption('compact')
  await expect(demo.locator('.g-week')).toBeHidden()
  for (const attr of [
    'type="datetime-local"',
    'data-clock="12"',
    'data-format="medium"',
    'data-compact',
    'data-week-start="0"',
    'step="600"',
  ]) {
    await expect(demo.locator('code')).toContainText(attr)
  }
  await demo.locator('.g-date-open').click()
  await expect(demo.locator('.g-weekdays span').first()).toHaveText('Su')
  await clock.locator('[aria-label=Period]').selectOption('PM')
  await clock.locator('[aria-label=Hours]').selectOption('14')
  await clock.locator('[aria-label=Minutes]').selectOption('40')
  await demo.locator('[data-apply]').click()
  const date = (await field.inputValue()).slice(0, 10)
  await expect(field).toHaveValue(date + 'T14:40')
  await expect(demo.locator('.g-date-open')).toContainText('2:40 PM')
  await demo.locator('[data-mode=time]').click()
  await expect(field).toHaveValue('14:40')
  await expect(demo.locator('[data-option=week]')).toBeHidden()
  await demo.locator('.g-date-open').click()
  await expect(demo.locator('.g-days')).toHaveCount(0)
  await clock.locator('[aria-label=Minutes]').selectOption('50')
  await page.keyboard.press('Escape')
  await expect(field).toHaveValue('14:40')
  await demo.locator('[data-mode=date]').click()
  await expect(field).toHaveValue(date)
  await demo.locator('[data-mode=datetime-local]').click()
  await expect(field).toHaveValue(date + 'T14:40')
  await page.keyboard.press('Escape')
  await expect(page.locator('#gallery .due + .source code')).toContainText('data-clock="12"')
})

test('datetime limits trim available times, constrain the week and defer commits until Apply', async ({
  page,
}) => {
  await page.click('[data-mode=datetime-local]')
  const field = page.locator('.g-date > input')
  await field.evaluate((input) => {
    input.value = '2028-02-28T15:00'
    input.min = '2028-02-28T14:30'
    input.max = '2028-02-29T10:15'
    input.required = true
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await page.click('.g-date-open')
  await expect(page.locator('.g-calendar [data-clear]')).toBeHidden()
  await expect(page.locator('.g-days [data-date="2028-02-27"]')).toBeDisabled()
  await expect(page.locator('[aria-label=Hours] option').first()).toHaveText('14')
  await page.click('.g-days [data-date="2028-02-29"]')
  await expect(page.locator('[aria-label=Minutes] option')).toHaveText(['00', '15'])
  await expect(field).toHaveValue('2028-02-28T15:00')
  await page.click('.g-calendar [data-apply]')
  await expect(field).toHaveValue('2028-02-29T10:15')
  await page.click('.g-week [data-date="2028-02-28"]')
  await expect(field).toHaveValue('2028-02-28T14:30')
  await expect(field).toHaveJSProperty('validationMessage', '')
})

test('command palette searches, navigates, restores focus and opens links', async ({ page }) => {
  const trigger = page.locator('.g-command > button')
  await trigger.click()
  const search = page.getByRole('searchbox', { name: 'Search commands' })
  await expect(search).toBeFocused()
  await search.fill('zzz')
  await expect(page.locator('.g-palette [role=status]')).toHaveText('No matching commands')
  await search.fill('')
  await search.press('ArrowUp')
  await expect(page.locator('.g-results [data-active]')).toHaveText('Download library')
  await search.press('Escape')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Control+k')
  await expect(search).toBeFocused()
  await page.evaluate(() => {
    const shortcut = () =>
      document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, key: 'k', ctrlKey: true }),
      )
    shortcut()
    shortcut()
  })
  await expect(search).toBeFocused()
  await search.fill('doc')
  await search.press('Enter')
  await expect(page.locator('.docs')).toBeVisible()
  await page.locator('.doc-links').getByRole('button', { name: 'Command palette' }).click()
  await page.keyboard.press('Meta+k')
  await expect(page.locator('#detail .g-palette')).toBeVisible()
  await page.click('#detail .g-results a[href="#components"]')
  await expect(page.locator('#detail')).toBeHidden()
})

test('range handles support keys, gap constraints, track clicks and dragging', async ({ page }) => {
  const low = page.locator('.g-interval [name=low]')
  const high = page.locator('.g-interval [name=high]')
  await low.press('End')
  await expect(low).toHaveValue('175')
  await high.press('Home')
  await expect(high).toHaveValue('185')
  await low.press('Home')
  await high.press('End')
  const track = page.locator('.g-track')
  await track.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await track.boundingBox()
  await page.mouse.click(x + width * 0.2, y + 20)
  await expect(low).toHaveValue('50')
  await page.mouse.move(x + width * 0.99, y + height - 2)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.7, y + height + 40, { steps: 5 })
  await page.mouse.up()
  await expect(high).toHaveValue('175')
  await expect(page.locator('.g-interval output')).toHaveText('$50 – $175')
  await expect(high).toHaveAttribute('aria-valuetext', '$175')
})

test('multi-step forms validate, preserve edits, expose FormData and restart', async ({ page }) => {
  const form = page.locator('.g-steps')
  const input = form.locator('input')
  const next = form.locator('[type=submit]')
  await form.evaluate((el) =>
    el.addEventListener(
      'g-complete',
      (event) => (el.dataset.result = JSON.stringify(Object.fromEntries(event.detail))),
    ),
  )
  await next.click()
  await expect(input).toBeFocused()
  await input.fill('Luna')
  await input.press('Enter')
  await form.locator('select').selectOption({ index: 1 })
  await next.click()
  await expect(form.locator('[data-step=Review]')).toContainText('Luna')
  await form.locator('[data-back]').click()
  await expect(form.locator('select')).toHaveValue('Anyone with a link')
  await next.click()
  await next.click()
  await expect(form).toHaveAttribute(
    'data-result',
    JSON.stringify({ workspace: 'Luna', access: 'Anyone with a link' }),
  )
  await expect(form.locator('[data-complete]')).toBeVisible()
  await form.locator('[type=reset]').click()
  await expect(input).toHaveValue('')
  await expect(input).toBeFocused()
})

test('touch controls work on narrow screens with time-only overnight bounds', async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 320, height: 680 },
    reducedMotion: 'reduce',
  })
  await page.goto('/')
  const track = page.locator('.g-track')
  const box = await track.boundingBox()
  await track.tap({ position: { x: box.width * 0.3, y: box.height - 10 } })
  await expect(page.locator('.g-interval input[name=low]')).toHaveValue('75')
  await track.tap({ position: { x: box.width * 0.9, y: 30 } })
  await expect(page.locator('.g-interval input[name=high]')).toHaveValue('225')
  await page.tap('[data-mode=time]')
  const field = page.locator('.g-date input')
  await field.evaluate((input) => {
    input.value = '23:30'
    input.min = '22:00'
    input.max = '02:00'
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await page.tap('.g-date-open')
  await expect(page.locator('[aria-label=Hours] option')).toHaveText(['00', '01', '02', '22', '23'])
  await page.selectOption('[aria-label=Hours]', '0')
  await page.tap('.g-calendar [data-apply]')
  await expect(field).toHaveValue('00:30')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.close()
})

test('area chart previews and pins points and keeps expanded charts independent', async ({
  page,
}) => {
  const plot = page.locator('#gallery .g-area-plot')
  const value = page.locator('#gallery .g-area-value strong')
  await expect(value).toHaveText('3,420')
  await expect(page.locator('.g-area-delta')).toContainText('18.3%')
  await plot.scrollIntoViewIfNeeded()
  const { x, y, width } = await plot.boundingBox()
  await page.mouse.move(x + (width * 2) / 13, y + 20)
  await expect(value).toHaveText('1,070')
  await expect(page.locator('.g-area-delta')).toHaveAttribute('data-down', '')
  await page.mouse.move(1, 1)
  await expect(value).toHaveText('3,420')
  await page.mouse.click(x + (width * 2) / 13, y + 18)
  await page.mouse.move(1, 1)
  await expect(plot).toHaveAttribute('aria-valuetext', 'May 3, 1,070')
  await plot.press('ArrowRight')
  await expect(value).toHaveText('1,720')
  await plot.press('Home')
  await expect(page.locator('.g-area-delta')).toBeHidden()
  await page.click('[aria-label="Expand Area chart"]')
  await expect(page.locator('#detail .g-area-value strong')).toHaveText('3,420')
  await page.keyboard.press('Escape')
  await expect(value).toHaveText('840')
})

test('sortable list supports buttons, keys, drag, cancellation and order events', async ({
  page,
}) => {
  const list = page.locator('#gallery .g-sort')
  const labels = list.locator('li > span:not(.g-grip)')
  await list.evaluate((list) =>
    list.addEventListener('g-reorder', (e) => (list.dataset.result = e.detail.order.join(','))),
  )
  await list.getByRole('button', { name: 'Move Lyra down' }).click()
  await expect(labels).toHaveText(['Sol', 'Lyra', 'Cygnus'])
  await expect(list).toHaveAttribute('data-result', 'sol,lyra,cygnus')
  const grip = list.locator('[data-id=lyra] .g-grip')
  await grip.press('End')
  await expect(labels).toHaveText(['Sol', 'Cygnus', 'Lyra'])
  await expect(grip).toBeFocused()
  await grip.press('Home')
  await expect(labels).toHaveText(['Lyra', 'Sol', 'Cygnus'])
  await grip.hover()
  const { x, y } = await grip.boundingBox()
  const last = await list.locator('li').last().boundingBox()
  await page.mouse.down()
  await page.mouse.move(x + 10, last.y + 15, { steps: 6 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(labels).toHaveText(['Lyra', 'Sol', 'Cygnus'])
  await page.mouse.move(x + 10, y + 10)
  await page.mouse.down()
  await page.mouse.move(x + 10, last.y + 20, { steps: 6 })
  await page.mouse.up()
  await expect(labels).toHaveText(['Sol', 'Cygnus', 'Lyra'])
  await expect(list).toHaveAttribute('data-result', 'sol,cygnus,lyra')
  await expect(list.locator('li').last().locator('[data-move="1"]')).toBeDisabled()
  await page.click('#code')
  await page.click('#preview')
  await expect(labels).toHaveText(['Sol', 'Cygnus', 'Lyra'])
})

test('color picker syncs the native input, swatches, hex, hue and brightness', async ({ page }) => {
  const group = page.locator('#gallery .g-color')
  const native = group.locator('input[type=color]')
  const field = group.getByRole('textbox', { name: 'Hex color' })
  const pad = group.locator('.g-sv')
  await group.locator('[data-swatch="#40dcca"]').click()
  await expect(native).toHaveValue('#40dcca')
  await expect(field).toHaveValue('#40DCCA')
  await field.fill('ffffff')
  await field.press('Enter')
  await expect(native).toHaveValue('#ffffff')
  await field.fill('invalid')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await field.press('Tab')
  await expect(field).toHaveValue('#FFFFFF')
  await field.fill('#ff0000')
  await field.press('Enter')
  await pad.press('Shift+ArrowDown')
  await expect(native).toHaveValue('#e60000')
  await group.locator('.g-hue').press('End')
  await expect(group.locator('.g-hue')).toHaveValue('360')
  await pad.click()
  const selected = await native.inputValue()
  expect(selected).toMatch(/^#(7f|80|81)(3f|40|41)(3f|40|41)$/)
  await expect(field).toHaveValue(selected.toUpperCase())
  await page.click('#code')
  await page.click('#preview')
  await expect(native).toHaveValue(selected)
  await page.click('[aria-label="Expand Color picker"]')
  await page.locator('#detail .g-hex').fill('127acc')
  await expect(page.locator('#detail .g-color input[type=color]')).toHaveValue('#127acc')
  await expect(native).toHaveValue(selected)
})

test('new components fit and respond to taps on narrow screens', async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 320, height: 680 },
    reducedMotion: 'reduce',
  })
  await page.goto('/')
  const plot = page.locator('.g-area-plot')
  await plot.tap({ position: { x: 3, y: 20 } })
  await expect(plot).toHaveAttribute('aria-valuenow', '1')
  await page.tap('[aria-label="Move Sol up"]')
  await expect(page.locator('.g-sort li').first()).toHaveAttribute('data-id', 'sol')
  await page.tap('[data-swatch="#ff6899"]')
  await expect(page.locator('.g-hex')).toHaveValue('#FF6899')
  for (const name of ['Color picker', 'Area chart', 'Sortable list']) {
    await page.tap('[aria-label="Expand ' + name + '"]')
    await expect
      .poll(() => page.locator('#detail').evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBe(0)
    await page.tap('[aria-label="Close preview"]')
  }
  await page.close()
})

test('category links, search, code and documentation cover all 39 components', async ({ page }) => {
  const groups = page.locator('#gallery .topic')
  await expect(groups).toHaveCount(5)
  const names = await page.locator('#gallery .component-name').allTextContents()
  expect(new Set(names).size).toBe(39)
  for (const group of await groups.all()) {
    const count = ['data', 'forms', 'feedback'].includes(await group.getAttribute('data-topic'))
      ? 9
      : 6
    await expect(group.locator('.example')).toHaveCount(count)
  }
  await page.locator('.back-index:visible').last().click()
  await expect(page.locator('.topics [aria-current]')).toBeFocused()
  await page.click('.topics a[href="#forms"]')
  await expect(page.locator('#gallery .topic:visible')).toHaveCount(1)
  await expect(page.locator('#gallery .topic:visible')).toHaveAttribute('data-topic', 'forms')
  await expect(page.locator('.example:visible')).toHaveCount(9)
  await page.reload()
  await expect(page.locator('.topics [aria-current]')).toHaveAttribute('href', '#forms')
  const search = page.getByRole('searchbox', { name: 'Search components' })
  await search.fill('FIELD')
  await expect(page.locator('.example:visible .component-name')).toHaveText([
    'Text field',
    'Password field',
  ])
  await page.click('#code')
  await expect(page.locator('#gallery pre:visible')).toHaveCount(2)
  await page.click('#preview')
  await search.fill('not found')
  await expect(page.locator('.catalog-empty')).toBeVisible()
  await page.click('.catalog-empty a')
  await expect(page.locator('.example:visible')).toHaveCount(39)
  await search.fill('chart')
  await expect(page.locator('.example:visible .component-name')).toHaveText([
    'Ring chart',
    'Area chart',
  ])
  await page.click('#nav a[href="#documentation"]')
  await expect(page.locator('.doc-links section')).toHaveCount(5)
  await expect(page.locator('.doc-links .component-name')).toHaveText(names)
  await page.locator('.doc-links').getByRole('button', { name: 'Tag input' }).click()
  await expect(page.locator('#detail .g-tags')).toBeVisible()
})

test('data table sorts numeric and text columns without altering independent previews', async ({
  page,
}) => {
  const table = page.locator('#gallery .g-table')
  const headers = table.locator('th[data-sort]')
  const names = table.locator('tbody tr td:first-child')
  await headers.last().locator('button').press('Enter')
  await expect(headers.last()).toHaveAttribute('aria-sort', 'ascending')
  await expect(names).toHaveText(['Nova', 'Helix', 'Atlas'])
  await headers.last().locator('button').click()
  await expect(names).toHaveText(['Atlas', 'Helix', 'Nova'])
  await headers.first().locator('button').click()
  await expect(headers.last()).not.toHaveAttribute('aria-sort', 'descending')
  await headers.first().locator('button').press('Space')
  await expect(names).toHaveText(['Nova', 'Helix', 'Atlas'])
  await page.click('[aria-label="Expand Data table"]')
  await expect(page.locator('#detail .g-table tbody tr').first()).toContainText('Helix')
})

test('tag input supports keyboard, paste, limits, form values and reset', async ({ page }) => {
  const group = page.locator('#gallery .g-tags')
  const field = group.getByRole('textbox', { name: 'Skills' })
  const values = () => group.evaluate((el) => new FormData(el.closest('form')).getAll('skills'))
  await group.evaluate((el) => {
    const form = document.createElement('form')
    el.before(form)
    form.append(el)
  })
  await field.fill('Testing')
  await field.press('Enter')
  await field.fill('design')
  await field.press(',')
  await expect(group.getByRole('status')).toHaveText('Already added')
  expect(await values()).toEqual(['Design', 'Prototyping', 'Testing'])
  await field.press('Backspace')
  await group.locator('[data-add-tag=Motion]').click()
  await field.evaluate((input) => {
    const data = new DataTransfer()
    data.setData('text/plain', 'UX, UI, Packaging')
    // Firefox ignores clipboardData passed to the synthetic ClipboardEvent constructor.
    const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true })
    Object.defineProperty(paste, 'clipboardData', { value: data })
    input.dispatchEvent(paste)
  })
  expect(await values()).toEqual(['Design', 'Prototyping', 'Motion', 'UX', 'UI'])
  await expect(group.getByRole('status')).toHaveText('Tag limit reached')
  await group.getByRole('button', { name: 'Remove UX' }).click()
  await expect(field).toBeFocused()
  await page.click('.topics a[href="#data"]')
  await page.click('.topics a[href="#forms"]')
  expect(await values()).toEqual(['Design', 'Prototyping', 'Motion', 'UI'])
  await group.evaluate((el) => el.closest('form').reset())
  expect(await values()).toEqual(['Design', 'Prototyping'])
})

test('password toggling preserves the value and form reset masks it again', async ({ page }) => {
  const group = page.locator('#gallery .g-password')
  const input = group.locator('input')
  await group.evaluate((el) => {
    const form = document.createElement('form')
    el.before(form)
    form.append(el)
  })
  await group.locator('label').click()
  await expect(input).toBeFocused()
  await input.fill('demo')
  await expect(group.locator('.g-length b')).toHaveText('4 / 12')
  await group.getByRole('button', { name: 'Show password' }).click()
  await expect(input).toHaveAttribute('type', 'text')
  await expect(input).toHaveValue('demo')
  await input.fill('a demo value')
  await expect(group.locator('.g-length span')).toHaveText('Minimum length met')
  await group.getByRole('button', { name: 'Hide password' }).press('Enter')
  await expect(input).toHaveAttribute('type', 'password')
  await group.locator('button').click()
  await input.evaluate((el) => el.form.reset())
  await expect(input).toHaveAttribute('type', 'password')
  await expect(input).toHaveValue('')
  await expect(group.locator('.g-length b')).toHaveText('0 / 12')
})

test('star rating previews, selects, clears and supports keyboard navigation', async ({ page }) => {
  const group = page.locator('#gallery .g-rating')
  const stars = group.getByRole('radio')
  await expect(stars.nth(3)).toBeChecked()
  await stars.nth(1).hover()
  await expect(group.locator('output')).toHaveText('2 out of 5')
  await expect(stars.nth(3)).toBeChecked()
  await page.mouse.move(1, 1)
  await expect(group.locator('output')).toHaveText('4 out of 5')
  await stars.nth(1).check()
  await stars.nth(1).press('ArrowRight')
  await expect(stars.nth(2)).toBeChecked()
  await expect(group.locator('[data-lit]')).toHaveCount(3)
  await group.getByRole('button', { name: 'Clear rating' }).click()
  await expect(group.locator('input:checked')).toHaveCount(0)
  await expect(group.locator('output')).toHaveText('Not rated')
  await page.click('[aria-label="Expand Star rating"]')
  await page.locator('#detail .g-rating input[value="5"]').check()
  await expect(group.locator('input:checked')).toHaveCount(0)
})

test('catalog and new component previews fit a 320 pixel touch screen', async ({ browser }) => {
  const touch = await browser.newPage({
    hasTouch: true,
    viewport: { width: 320, height: 680 },
    reducedMotion: 'reduce',
  })
  await touch.goto('/#components')
  for (const [id, names] of [
    ['data', ['Data table']],
    [
      'forms',
      [
        'Tag input',
        'Password field',
        'Searchable multi-select',
        'Number stepper',
        'Growing textarea',
      ],
    ],
    ['feedback', ['Star rating', 'Progress bar', 'Notification center', 'Activity timeline']],
  ]) {
    await touch.tap('.topics a[href="#' + id + '"]')
    await expect(touch.locator('.example:visible')).toHaveCount(
      ['data', 'forms', 'feedback'].includes(id) ? 9 : 6,
    )
    for (const name of names) {
      await touch.tap('[aria-label="Expand ' + name + '"]')
      await expect
        .poll(() => touch.locator('#detail').evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBe(0)
      if (name === 'Star rating') {
        await touch.tap('#detail .g-rating input[value="1"]')
        await expect(touch.locator('#detail .g-rating output')).toHaveText('1 out of 5')
      }
      await touch.tap('[aria-label="Close preview"]')
    }
    await expect.poll(() => touch.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  await touch.close()
})

test('multi-step primary buttons stay opaque and legible on hover in both themes', async ({
  page,
}) => {
  const button = page.locator('.g-steps button[type=submit]')
  for (const light of [false, true]) {
    if (light) await page.click('#theme')
    await button.hover()
    const contrast = await button.evaluate((el) => {
      const css = getComputedStyle(el)
      const context = document.createElement('canvas').getContext('2d')
      function read(color) {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
        const linear = (n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
        return {
          alpha: a,
          l: 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255),
        }
      }
      const bg = read(css.backgroundColor),
        fg = read(css.color)
      return bg.alpha === 255 ? (Math.max(bg.l, fg.l) + 0.05) / (Math.min(bg.l, fg.l) + 0.05) : 0
    })
    expect(contrast).toBeGreaterThanOrEqual(4.5)
  }
})

test('elastic menu stays above accordion, handles double clicks and arrow keys', async ({
  page,
}) => {
  await page.goto('/#navigation')
  const menu = page.locator('.menu .g-menu')
  const trigger = menu.locator('summary')
  await trigger.dblclick({ delay: 25 })
  await expect(menu).not.toHaveAttribute('open', '')
  expect(await page.evaluate(() => window.getSelection().toString())).toBe('')
  await trigger.click()
  const last = menu.locator('a').last()
  await expect(last).toBeVisible()
  await expect
    .poll(() =>
      last.evaluate((el) => {
        const box = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 4))
      }),
    )
    .toBe(true)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.press('ArrowDown')
  await expect(menu.locator('a').first()).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(last).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.docs')).toBeVisible()
})

test('table actions work on the sorted row and switchable previews update their code', async ({
  page,
  context,
}) => {
  await prepareClipboard(page, context)
  await page.click('[aria-label="Expand Data table"]')
  const detail = page.locator('#detail')
  const table = detail.locator('.g-table')
  const mode = detail.locator('.table-options select')
  await table.getByRole('button', { name: 'Visits' }).click()
  const row = table.locator('tbody tr').last()
  await row.locator('.g-row-button').click()
  await expect(detail.locator('.g-row-view')).toHaveAccessibleName('Atlas')
  await detail.locator('.g-row-view button').click()
  await row.locator('summary').click()
  await row.locator('[data-g-row=copy]').click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('Atlas\tLive\t12,600')
  await row.locator('summary').click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    row.locator('[data-g-row=download]').click(),
  ])
  expect(JSON.parse(readFileSync(await file.path(), 'utf8'))).toEqual({
    Project: 'Atlas',
    Status: 'Live',
    Visits: '12,600',
  })
  await mode.selectOption('menu')
  await expect(table.locator('.g-row-button')).toHaveCount(0)
  await expect(detail.locator('code')).toContainText('View details')
  await row.locator('summary').click()
  await row.locator('[data-g-row=view]').click()
  await expect(table.locator('.g-row-view')).toBeVisible()
  await page.keyboard.press('Escape')
  await mode.selectOption('button')
  await expect(table.locator('summary')).toHaveCount(0)
  await expect(table.locator('.g-row-button')).toHaveCount(3)
  await mode.selectOption('none')
  await expect(detail.locator('code')).not.toContainText('data-g-row')
  await expect(table.locator('th')).toHaveCount(3)
  await mode.selectOption('both')
  await row.locator('summary').click()
  await page.keyboard.press('Escape')
  await expect(row.locator('.g-menu')).not.toHaveAttribute('open', '')
  await expect(detail).toBeVisible()
})

test('inbox filters, updates unread count, and reports remaining message IDs', async ({ page }) => {
  const group = page.locator('#gallery .g-inbox')
  await group.evaluate((el) =>
    el.addEventListener(
      'g-inbox-change',
      (e) => (el.dataset.remaining = e.detail.unread.join(',')),
    ),
  )
  const filter = group.locator('[data-unread-only]')
  await filter.click()
  await expect(group.locator('> button:visible')).toHaveCount(2)
  await group.locator('[data-id=invite]').click()
  await expect(group).toHaveAttribute('data-remaining', 'review')
  await expect(filter.locator('span')).toHaveText('1')
  await group.locator('[data-read-all]').click()
  await expect(group.getByRole('status')).toHaveText('All caught up')
  await filter.click()
  await group.locator('[data-id=note]').click()
  await expect(group).toHaveAttribute('data-remaining', 'note')
  await page.click('[aria-label="Expand Notification center"]')
  await expect(page.locator('#detail .g-inbox [data-unread]')).toHaveCount(2)
})

test('timeline supports independent expansion and keyboard control', async ({ page }) => {
  const group = page.locator('#gallery .g-timeline')
  const summaries = group.locator('summary')
  await expect(group.locator('details[open]')).toHaveCount(1)
  await summaries.first().press('Enter')
  await summaries.last().click()
  await expect(group.locator('details[open]')).toHaveCount(3)
  await summaries.nth(1).press('Space')
  await expect(group.locator('details[open]')).toHaveCount(2)
})

test('progress can pause, complete and replay using the native progress value', async ({
  page,
}) => {
  const group = page.locator('#gallery .g-progress')
  const button = group.locator('button')
  const bar = group.locator('progress')
  await expect(bar).toHaveAccessibleName('Exporting artwork')
  await button.click()
  await expect.poll(() => bar.evaluate((el) => el.value)).toBeGreaterThan(64)
  await button.click()
  const paused = await bar.evaluate((el) => el.value)
  await page.waitForTimeout(170)
  expect(await bar.evaluate((el) => el.value)).toBe(paused)
  await group.evaluate((el) => {
    el.dataset.duration = '0.5'
    el.addEventListener('g-progress-complete', () => (el.dataset.done = 'yes'))
  })
  await button.click()
  await expect(group).toHaveAttribute('data-done', 'yes')
  await expect(group.locator('output')).toHaveText('100%')
  await expect(button).toHaveAccessibleName('Replay progress')
  await button.click()
  await expect(button).toHaveAccessibleName('Pause progress')
})

test('progress reflects native changes and supports indeterminate state', async ({ page }) => {
  const group = page.locator('#gallery .g-progress')
  const bar = group.locator('progress')
  await bar.evaluate((el) => {
    el.max = 80
    el.value = 20
  })
  await expect(group.locator('output')).toHaveText('25%')
  await bar.evaluate((el) => el.removeAttribute('value'))
  await expect(group.locator('output')).toHaveText('…')
})

test('lightbox supports keyboard navigation, zoom, panning and focus return', async ({ page }) => {
  const first = page.locator('#gallery .g-lightbox button').first()
  await first.click()
  const viewer = page.locator('dialog.g-viewer')
  await expect(viewer.locator('strong')).toHaveText('Cygnus')
  await page.keyboard.press('ArrowLeft')
  await expect(viewer.locator('strong')).toHaveText('Lyra')
  await viewer.getByLabel('Zoom in').click()
  await expect(viewer.locator('[data-fit]')).toHaveText('150%')
  const box = await viewer.locator('.g-view-stage').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2)
  await page.mouse.up()
  await expect(viewer.locator('img')).toHaveAttribute('style', /translate\(40px/)
  await page.keyboard.press('0')
  await expect(viewer.locator('[data-fit]')).toHaveText('100%')
  await page.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  await expect(first).toBeFocused()
})
test('cropper moves the image, resets and exports a real PNG', async ({ page }) => {
  const crop = page.locator('#gallery .g-crop')
  await crop.locator('input').press('End')
  await expect(crop.locator('output')).toHaveText('300%')
  const x = () => crop.locator('img').evaluate((img) => img.offsetLeft)
  const initial = await x()
  await crop.locator('.g-crop-frame').press('ArrowRight')
  expect(await x()).toBeGreaterThan(initial)
  await crop.locator('[data-reset]').click()
  await expect(crop.locator('output')).toHaveText('100%')
  const downloaded = page.waitForEvent('download')
  await crop.locator('[data-crop]').click()
  const png = readFileSync(await (await downloaded).path())
  expect(png.toString('ascii', 1, 4)).toBe('PNG')
  expect(png.readUInt32BE(16) / png.readUInt32BE(20)).toBeCloseTo(2, 1)
})
test('heatmap previews values and selects days across weeks', async ({ page }) => {
  const map = page.locator('#gallery .g-heatmap')
  const days = map.locator('button')
  await expect(days).toHaveCount(112)
  await days.first().click()
  await days.first().press('ArrowRight')
  await expect(days.nth(7)).toBeFocused()
  await expect(map.locator('output')).toHaveText('Mar 9, 2026 · 3')
  await days.nth(1).hover()
  await expect(map.locator('output')).toHaveText('Mar 3, 2026 · 1')
  await page.mouse.move(0, 0)
  await expect(map.locator('output')).toHaveText('Mar 9, 2026 · 3')
  await expect(map.locator('[tabindex="0"]')).toHaveCount(1)
})
test('studio project workflow preserves the new cover, tags, rating and checklist', async ({
  page,
}) => {
  await page.click('#nav a[href="./live.html"]')
  await page.click('[data-g-open=create]')
  await page.fill('input[name=name]', 'Project <Nova>')
  await page.fill('input[name=client]', 'Lum')
  await page.getByRole('option', { name: 'Lumen' }).click()
  await page.click('.g-step-actions [type=submit]')
  await page.click('.g-deck button:first-child')
  await page.fill('.g-tags input[type=text]', 'Local')
  await page.keyboard.press('Enter')
  await page.click('.g-step-actions [type=submit]')
  await expect(page.locator('[data-field=tags]')).toHaveText('Local')
  await page.click('.g-step-actions [type=submit]')
  await expect(page.locator('h1')).toHaveText('Project <Nova>')
  await expect(page.locator('.metadata')).toContainText('Lumen')
  await page.click('.g-checks [data-select-all]')
  await expect(page.locator('.g-progress output')).toHaveText('100%')
  await page.locator('.g-rating [value="3"]').check()
  await page.click('[data-g-open=crop]')
  await page.locator('.g-crop input').press('End')
  await page.click('[data-crop]')
  await expect(page.locator('.single img').first()).toHaveAttribute('src', /^data:image\//)
  await page.reload()
  await expect(page.locator('.g-rating output')).toHaveText('3 out of 5')
  await expect(page.locator('#status')).toHaveText('Live')
  await page.click('[data-g-open=crop]')
  await expect(page.locator('.g-crop output')).toHaveText('300%')
  await page.keyboard.press('Escape')
  await page.click('nav [href="#overview"]')
  await expect(page.locator('.g-carousel figure:visible img')).toHaveAttribute(
    'src',
    /^data:image\//,
  )
  await expect(page.locator('.g-timeline')).toContainText('Project <Nova> updated')
  await page.click('.bell')
  await page.click('[data-read-all]')
  await page.keyboard.press('Escape')
  await expect(page.locator('.bell i')).toBeHidden()
})
test('studio filters projects, paginates sorted rows and imports local images', async ({
  page,
}) => {
  await page.goto('/live.html#projects')
  await page.click('[aria-label="Next page"]')
  await expect(page.locator('tbody tr:visible')).toHaveCount(2)
  await page.click('th[data-sort=number] button')
  await expect(page.locator('tbody tr:visible').first()).toContainText('Solar winds')
  await expect(page.locator('tbody tr:visible')).toHaveCount(4)
  await page.locator('.g-interval input').last().press('Home')
  await expect(page.locator('#rows')).toContainText('No projects')
  await page.locator('.g-interval input').last().press('End')
  await page.fill('#filter', 'North')
  await expect(page.locator('tbody tr')).toHaveCount(2)
  await page.click('[aria-label="View Cygnus"]')
  await expect(page.locator('h1')).toHaveText('Cygnus')
  await page.getByRole('link', { name: 'Change' }).click()
  await page.setInputFiles('input[type=file]', 'public/scenes/dusk.webp')
  await page.click('#import .g-button')
  await page.locator('.album button:has-text("dusk.webp")').click()
  await expect(page.locator('.single img').first()).toHaveAttribute('src', /^data:image\//)
  await page.click('nav [href="#library"]')
  await page.click('[aria-label="Move Cygnus up"]')
  await page.click('nav [href="#overview"]')
  await expect(page.locator('.g-carousel figure:visible')).toContainText('Cygnus')
})
test('studio fits mobile widths and keeps all 39 components in working views', async ({ page }) => {
  const selectors =
    'carousel chart compare area table deck lightbox crop heatmap field password tags multiselect stepper textarea combobox dropzone steps date color radios checks interval range command menu tabs pagination accordion sort inbox timeline progress magnet switch rating dialog toast tooltip'.split(
      ' ',
    )
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('/live.html')
  await page.click('.g-row-button')
  await page.locator('.g-rating input[value="3"]').check()
  await expect(page.locator('.g-toast').first()).toBeVisible()
  const found = new Set()
  for (const name of ['project-0', 'overview', 'projects', 'library', 'settings', 'analytics']) {
    if (name !== 'project-0') {
      const link = page.locator('nav a[href="#' + name + '"]')
      await link.click()
      await expect(link).toHaveAttribute('aria-current', 'page')
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const classes = await page.evaluate(() =>
      [...document.querySelectorAll('[class]')].flatMap((el) => [...el.classList]),
    )
    classes.forEach((c) => found.add(c))
  }
  expect(selectors.filter((c) => !found.has('g-' + c))).toEqual([])
  await page.click('.g-info')
  await expect(page.getByRole('tooltip')).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
