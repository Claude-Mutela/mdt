import { test } from '@japa/runner'

test.group('Admin dashboard (/admin)', () => {
  test('unauthenticated GET /admin redirects to /login without server error', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/admin`, { redirect: 'manual' })

    assert.include([302, 303], res.status)
    const location = res.headers.get('location') || ''
    assert.include(location, '/login')
  })

  test('unauthenticated Inertia GET /admin redirects cleanly without 500', async ({ assert }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/admin`, {
      headers: {
        'X-Inertia': 'true',
        'Accept': 'text/html, application/xhtml+xml',
      },
      redirect: 'manual',
    })

    assert.include([302, 303, 409], res.status)
    const redirectTarget =
      res.headers.get('location') || res.headers.get('x-inertia-location') || ''
    assert.include(redirectTarget, '/login')
  })
})
