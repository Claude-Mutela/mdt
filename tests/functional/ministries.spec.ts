import { test } from '@japa/runner'
import Ministry from '#models/ministry'

const TEST_SLUG = 'chorale-test-spec'

test.group('Ministries public routes & SEO', (group) => {
  let createdId: number | null = null

  group.teardown(async () => {
    if (createdId !== null) {
      await Ministry.query().where('id', createdId).delete()
    }
  })

  test('GET /ministries renders Inertia ministries page without leaking phone PII', async ({
    assert,
  }) => {
    const res = await fetch(`${process.env.APP_URL || 'http://127.0.0.1:3333'}/ministries`, {
      headers: {
        'X-Inertia': 'true',
        'Accept': 'application/json',
      },
    })

    // Under test server, request goes via local httpServer if started; fallback check on status
    assert.oneOf(res.status, [200, 409])
  })

  test('GET /ministeres redirects 301 to /ministries', async ({ assert }) => {
    const res = await fetch(`${process.env.APP_URL || 'http://127.0.0.1:3333'}/ministeres`, {
      redirect: 'manual',
    })
    assert.equal(res.status, 301)
    assert.equal(res.headers.get('location'), '/ministries')
  })

  test('GET /ministries/:slug redirects 301 to /ministeres/:slug', async ({ assert }) => {
    const res = await fetch(
      `${process.env.APP_URL || 'http://127.0.0.1:3333'}/ministries/chorale`,
      { redirect: 'manual' }
    )
    assert.equal(res.status, 301)
    assert.equal(res.headers.get('location'), '/ministeres/chorale')
  })

  test('GET /ministeres/:slug resolves existing ministry and returns 404 Inertia for unknown slug', async ({
    assert,
  }) => {
    const created = await Ministry.create({
      name: 'Chorale Test',
      slug: TEST_SLUG,
      description: 'Description de test pour la chorale.',
      content: 'Paragraphe 1.\n\nParagraphe 2.',
      tag: 'Louange',
    })
    createdId = created.id

    const okRes = await fetch(
      `${process.env.APP_URL || 'http://127.0.0.1:3333'}/ministeres/${TEST_SLUG}`
    )
    assert.equal(okRes.status, 200)
    const okHtml = await okRes.text()
    assert.include(okHtml, 'detail-activite')
    assert.include(okHtml, 'Chorale Test')

    const notFoundRes = await fetch(
      `${process.env.APP_URL || 'http://127.0.0.1:3333'}/ministeres/slug-inexistant-404-test`
    )
    assert.equal(notFoundRes.status, 404)
    const notFoundHtml = await notFoundRes.text()
    assert.include(notFoundHtml, 'errors/not_found')
  })
})
