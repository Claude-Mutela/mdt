import { test } from '@japa/runner'

interface InertiaPagePayload {
  component: string
  props: {
    recaptchaSiteKey: string
  }
}

function extractInertiaPage(html: string): InertiaPagePayload | null {
  const match = html.match(/data-page="([^"]+)"/)
  if (!match) return null
  const decoded = match[1]
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
  return JSON.parse(decoded) as InertiaPagePayload
}

test.group('Contact page (/contact)', () => {
  test('GET /contact returns HTTP 200 and renders Inertia contact page with valid props', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/contact`)
    assert.equal(res.status, 200)

    const html = await res.text()
    assert.include(html, 'Contactez-nous')

    const page = extractInertiaPage(html)
    assert.isNotNull(page)
    assert.equal(page!.component, 'contact')
    assert.isString(page!.props.recaptchaSiteKey)
  })

  test('POST /contact rejects empty payload with 403, 419, or 422', async ({ assert }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/contact`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({}),
      redirect: 'manual',
    })

    // CSRF (403/419) or VineJS validation error (422) — never 200/201/404/500
    assert.include([403, 419, 422], res.status)
  })
})
