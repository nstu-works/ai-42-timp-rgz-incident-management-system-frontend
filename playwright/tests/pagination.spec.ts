import { test, expect, Page } from '@playwright/test'

const API = process.env.API_URL ?? 'http://localhost:8000/api'
const prefix = `PG-${Date.now()}`

// The API keeps one refresh token per user and rotates it on every refresh, so this spec
// owns its session: it seeds data through the API first, then logs in through the UI as
// the same user and shares that single browser context between the tests.
test.describe.configure({ mode: 'serial' })

let page: Page
const EMAIL = process.env.SEED_EMAIL ?? process.env.ADMIN_EMAIL!
const PASSWORD = process.env.SEED_PASSWORD ?? process.env.ADMIN_PASSWORD!

test.beforeAll(async ({ request, browser }) => {
  const login = await request.post(`${API}/v1/auth/login`, {
    data: { email: EMAIL, password: PASSWORD },
  })
  const token = (await login.json()).data.access_token as string
  const h = { Authorization: `Bearer ${token}` }

  const type = await request.post(`${API}/v1/location-types/`, { headers: h, data: { name: `${prefix}-type` } })
  const typeId = (await type.json()).data.id
  const loc = await request.post(`${API}/v1/locations/`, {
    headers: h,
    data: { name: `${prefix}-loc`, location_type_id: typeId },
  })
  const locId = (await loc.json()).data.id
  const cat = await request.post(`${API}/v1/categories/`, { headers: h, data: { name: `${prefix}-cat` } })
  const catId = (await cat.json()).data.id

  for (let i = 0; i < 25; i++) {
    const r = await request.post(`${API}/v1/incidents/`, {
      headers: h,
      data: {
        title: `${prefix} #${i}`,
        threat_level: 3,
        location_id: locId,
        category_id: catId,
        occurred_at: new Date().toISOString(),
      },
    })
    expect(r.status()).toBe(201)
  }

  const context = await browser.newContext({ baseURL: process.env.BASE_URL ?? 'http://localhost:3000' })
  page = await context.newPage()
  await page.goto('/login')
  await page.fill('input[type="email"]', EMAIL)
  await page.fill('input[type="password"]', PASSWORD)
  await page.click('button[type="submit"]')
  await page.waitForURL('**/incidents')
})

test('pager shows pages and moves to the next one', async () => {
  await page.goto(`/incidents?q=${encodeURIComponent(prefix)}`)
  await expect(page.getByText('Страница 1 из 2')).toBeVisible()
  await expect(page.getByText('Всего: 25')).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(20)

  await page.getByRole('button', { name: 'Вперёд' }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByText('Страница 2 из 2')).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(5)
})

test('page size selector shows everything on one page', async () => {
  await page.goto(`/incidents?q=${encodeURIComponent(prefix)}`)
  await page.getByLabel('Размер страницы').selectOption('50')
  await expect(page.getByText('Страница 1 из 1')).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(25)
})

test('search box filters by title', async () => {
  await page.goto('/incidents')
  await page.getByPlaceholder('Поиск по заголовку').fill(`${prefix} #7`)
  await expect(page.getByText('Всего: 1')).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(1)
})

test('status filter narrows the list', async () => {
  await page.goto(`/incidents?q=${encodeURIComponent(prefix)}&status=closed`)
  await expect(page.getByText('Всего: 0')).toBeVisible()
})

test.afterAll(async () => {
  await page.context().close()
})

test('search box keeps characters typed while a navigation is still in flight', async () => {
  // Slow down soft navigations so the URL update lands after the next keystroke.
  await page.route(/_rsc=/, async (route) => {
    await new Promise((r) => setTimeout(r, 250))
    await route.continue()
  })
  await page.goto('/incidents')
  const box = page.getByPlaceholder('Поиск по заголовку')
  await box.fill('')
  // Record every value the input ever shows: it must only grow while the user types.
  await page.evaluate(() => {
    ;(window as any).__vals = []
    setInterval(() => {
      const input = document.querySelector('input[placeholder="Поиск по заголовку"]') as HTMLInputElement | null
      if (input) (window as any).__vals.push(input.value)
    }, 20)
  })
  await box.pressSequentially('abcd', { delay: 450 })
  await page.waitForTimeout(2500)
  const vals: string[] = await page.evaluate(() => (window as any).__vals)
  for (let i = 1; i < vals.length; i++) {
    expect(vals[i].length, `value regressed from "${vals[i - 1]}" to "${vals[i]}"`).toBeGreaterThanOrEqual(
      vals[i - 1].length
    )
  }
  await expect(box).toHaveValue('abcd')
  await expect(page).toHaveURL(/q=abcd/)
  await page.unroute(/_rsc=/)
})
