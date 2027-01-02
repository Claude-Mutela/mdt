import { test } from '@japa/runner'

const PROTECTED_ADMIN_ROUTES = [
  '/admin',
  '/admin/users',
  '/admin/membres',
  '/admin/membres/print',
  '/admin/nouveaux-venus',
  '/admin/nouveaux-venus/print',
  '/admin/rendez-vous',
  '/admin/rendez-vous/print',
  '/admin/ministeres',
  '/admin/cellules',
  '/admin/agenda',
  '/admin/evenements',
  '/admin/medias',
  '/admin/galerie',
  '/admin/assets',
  '/admin/newsletter',
  '/admin/finances',
  '/admin/donations',
] as const

test.group('Admin modules & printable routes', () => {
  for (const path of PROTECTED_ADMIN_ROUTES) {
    test(`unauthenticated GET ${path} redirects to /login without server error`, async ({
      assert,
    }) => {
      const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
      const res = await fetch(`${baseUrl}${path}`, { redirect: 'manual' })

      assert.include([302, 303], res.status)
      const location = res.headers.get('location') || ''
      assert.include(location, '/login')
    })
  }

  test('unauthenticated Inertia GET /admin/users redirects cleanly without 500', async ({
    assert,
  }) => {
    const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3333'
    const res = await fetch(`${baseUrl}/admin/users`, {
      headers: { 'X-Inertia': 'true' },
      redirect: 'manual',
    })

    assert.include([302, 303, 409], res.status)
  })
})
