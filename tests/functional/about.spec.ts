import { test } from '@japa/runner'

test.group('About page (/a-propos)', () => {
  test('GET /a-propos returns HTTP 200 and renders Inertia a-propos page', async ({ assert }) => {
    const res = await fetch(`${process.env.APP_URL || 'http://127.0.0.1:3333'}/a-propos`)
    assert.equal(res.status, 200)

    const html = await res.text()
    assert.include(html, '&quot;component&quot;:&quot;a-propos&quot;')
    assert.include(html, 'Phila')
  })
})
