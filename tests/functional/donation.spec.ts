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
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
  return JSON.parse(decoded) as InertiaPagePayload
}

test.group('Donation page (/donation)', () => {
  test('GET /donation returns HTTP 200 and renders Inertia donation page', async ({ assert }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/donation`)
    assert.equal(res.status, 200)

    const html = await res.text()
    assert.include(html, 'Phila Maison de Témoignages')

    const page = extractInertiaPage(html)
    assert.isNotNull(page)
    assert.equal(page!.component, 'donation')
  })

  test('POST /donation is rejected since route is static GET-only', async ({ assert }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/donation`, {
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
