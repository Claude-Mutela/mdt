import { test } from '@japa/runner'

interface InertiaPagePayload {
  component: string
  props: Record<string, unknown>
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

test.group('Intercession & Prière (/intercession-priere)', () => {
  test('GET /intercession-priere returns HTTP 200 and renders Inertia intercession-priere page', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/intercession-priere`)
    assert.equal(res.status, 200)

    const html = await res.text()
    assert.include(html, 'Demande de Prière')

    const page = extractInertiaPage(html)
    assert.isNotNull(page)
    assert.equal(page!.component, 'intercession-priere')
  })

  test('POST /intercession-priere is rejected since route is static GET-only', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/intercession-priere`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({}),
      redirect: 'manual',
    })

    assert.include([403, 404, 405, 419], res.status)
  })
})
