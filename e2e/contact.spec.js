import { expect, test } from './fixtures'
import { blockExternal, routeByName, waitForPage, wipTag } from './utils'

const CONTACT = routeByName('contact')

const VALID = {
  Name: 'Ada Lovelace',
  Email: 'ada@example.com',
  'Phone (optional)': '555 0100',
  Subject: 'Hello',
  'Enter your message here': 'Loved the portfolio.',
}

// Fills the contact form by placeholder, then clicks Send
const submitForm = async (page, values) => {
  for (const [placeholder, value] of Object.entries(values)) {
    await page.getByPlaceholder(placeholder, { exact: true }).fill(value)
  }
  await page.getByRole('button', { name: /send/i }).click()
}

// Mocks POST /api/contact with a JSON reply and records each request body
const mockContactApi = async (page, status, body) => {
  const requests = []
  await page.route('**/api/contact', (route) => {
    requests.push(route.request().postDataJSON())
    return route.fulfill({ status, json: body })
  })
  return requests
}

// The toast container that Layout renders
const toast = (page) => page.locator('.Toastify')

// The fixture unlocks maintenance, so the form shows whatever the contact flag is (@wip while flagged)
test.describe('contact form', wipTag(CONTACT), () => {
  test.beforeEach(async ({ page }) => {
    await blockExternal(page)
    await page.goto(CONTACT.path)
    await waitForPage(page)
  })

  // A successful send shows the API's msg, sends the form fields, and resets the form
  test('shows a success toast and resets the form', async ({ page }) => {
    const msg = 'Message delivered. Expect a reply soon.'
    const requests = await mockContactApi(page, 200, { success: true, msg })

    await submitForm(page, VALID)

    await expect(toast(page).getByText(msg)).toBeVisible()
    expect(requests).toEqual([
      {
        name: VALID.Name,
        email: VALID.Email,
        phone: VALID['Phone (optional)'],
        sub: VALID.Subject,
        msg: VALID['Enter your message here'],
      },
    ])
    await expect(page.getByPlaceholder('Name', { exact: true })).toHaveValue('')
  })

  // An API error shows the msg from the error response
  test('shows an error toast when the API fails', async ({ page }) => {
    const msg = 'The carrier pigeon got lost. Try again later?'
    await mockContactApi(page, 500, { success: false, msg })

    await submitForm(page, VALID)

    await expect(toast(page).getByText(msg)).toBeVisible()
  })

  // A malformed email is caught in the browser, so the API is never called
  test('shows a validation toast without calling the API', async ({ page }) => {
    const requests = await mockContactApi(page, 200, { success: true, msg: 'ok' })

    await submitForm(page, { ...VALID, Email: 'not-an-email' })

    await expect(
      toast(page).getByText('That email address looks a little suspicious', {
        exact: false,
      })
    ).toBeVisible()
    expect(requests).toEqual([])
  })
})
