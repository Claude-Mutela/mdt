import { test } from '@japa/runner'

interface InertiaPagePayload {
  component: string
  props: {
    activeHero: Record<string, unknown> | null
    lastPreach: Record<string, unknown> | null
    allMinistries: unknown[]
    weekAgendas: unknown[]
    upcomingEvents: unknown[]
    latestAlbums: unknown[]
    currentWeekLabel: string
    todayIso: string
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

test.group('Home page (/)', () => {
  test('GET / returns HTTP 200 and renders Inertia home page with valid props', async ({
    assert,
  }) => {
    const res = await fetch(`${process.env.APP_URL || 'http://127.0.0.1:3333'}/`)
    assert.equal(res.status, 200)

    const html = await res.text()
    assert.include(html, 'Phila Maison de Témoignages')

    const page = extractInertiaPage(html)
    assert.isNotNull(page)
    assert.equal(page!.component, 'home')

    const { props } = page!
    assert.isArray(props.allMinistries)
    assert.isAtMost(props.allMinistries.length, 6)
    assert.isArray(props.weekAgendas)
    assert.isArray(props.upcomingEvents)
    assert.isAtMost(props.upcomingEvents.length, 3)
    assert.isArray(props.latestAlbums)
    assert.isAtMost(props.latestAlbums.length, 3)
    assert.isString(props.currentWeekLabel)
    assert.isNotEmpty(props.currentWeekLabel)
    assert.match(props.todayIso, /^\d{4}-\d{2}-\d{2}$/)
    assert.isString(props.recaptchaSiteKey)
  })
})
