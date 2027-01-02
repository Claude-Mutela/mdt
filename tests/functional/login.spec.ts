import { test } from '@japa/runner'

interface InertiaPagePayload {
  component: string
  props: {
    recaptchaSiteKey: string
    errors?: Record<string, string>
    flash?: {
      success?: string
      error?: string
    }
  }
}

function extractInertiaPage(html: string): InertiaPagePayload | null {
  const match = html.match(/data-page="([^"]+)"/)
  if (!match) return null
  const decoded = match[1]
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
  return JSON.parse(decoded) as InertiaPagePayload
}

test.group('Login page (/login)', () => {
  test('GET /login returns HTTP 200 and renders Inertia auth/login page with valid props', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/login`)
    assert.equal(res.status, 200)

    const html = await res.text()
    assert.include(html, 'data-page=')

    const page = extractInertiaPage(html)
    assert.isNotNull(page)
    assert.equal(page!.component, 'auth/login')
    assert.isString(page!.props.recaptchaSiteKey)
    if (page!.props.flash !== undefined) {
      assert.isObject(page!.props.flash)
    }
    if (page!.props.errors !== undefined) {
      assert.isObject(page!.props.errors)
    }
  })

  test('POST /login rejects empty unauthenticated payload without returning 200', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({}),
      redirect: 'manual',
    })

    assert.include([403, 419, 422], res.status)
  })
})
