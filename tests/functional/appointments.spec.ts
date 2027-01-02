import { test } from '@japa/runner'

interface InertiaPagePayload {
  component: string
  props: {
    recaptchaSiteKey: string
    todayIso: string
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

test.group('Rendez-vous pastoral (/rendez-vous)', () => {
  test('GET /rendez-vous returns HTTP 200 and renders Inertia rendez-vous page with valid props', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/rendez-vous`)
    assert.equal(res.status, 200)

    const html = await res.text()
    assert.include(html, 'Rendez-vous')

    const page = extractInertiaPage(html)
    assert.isNotNull(page)
    assert.equal(page!.component, 'rendez-vous')
    assert.isString(page!.props.recaptchaSiteKey)
    assert.match(page!.props.todayIso, /^\d{4}-\d{2}-\d{2}$/)
  })

  test('POST /rendez-vous rejects empty payload without returning 200', async ({ assert }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/rendez-vous`, {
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
