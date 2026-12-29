import { test } from '@japa/runner'
import Event from '#models/event'
import CatEvent from '#models/cat_event'
import { DateTime } from 'luxon'

const TEST_SLUG = 'seminaire-jireh-test-spec'

test.group('Events public routes & 404', (group) => {
  let createdEventId: number | null = null

  group.teardown(async () => {
    if (createdEventId !== null) {
      await Event.query().where('id', createdEventId).delete()
    }
  })

  test('GET /evenements renders Inertia evenements page', async ({ assert }) => {
    const res = await fetch(`${process.env.APP_URL || 'http://127.0.0.1:3333'}/evenements`)
    assert.equal(res.status, 200)
    const html = await res.text()
    assert.include(html, 'evenements')
  })

  test('GET /evenements/:slug resolves existing event and returns 404 Inertia for unknown slug', async ({
    assert,
  }) => {
    let cat = await CatEvent.first()
    if (!cat) {
      cat = await CatEvent.create({ name: 'Séminaire' })
    }

    const created = await Event.create({
      name: 'Séminaire Jireh Test',
      slug: TEST_SLUG,
      description: 'Description courte du séminaire.',
      content: 'Premier paragraphe.\n\nDeuxième paragraphe.',
      place: "Temple de l'Église",
      date: DateTime.now().plus({ days: 7 }),
      startTime: '17:30:00',
      endTime: '19:30:00',
      status: 'a_venir',
      catEventId: cat.id,
    })
    createdEventId = created.id

    const okRes = await fetch(
      `${process.env.APP_URL || 'http://127.0.0.1:3333'}/evenements/${TEST_SLUG}`
    )
    assert.equal(okRes.status, 200)
    const okHtml = await okRes.text()
    assert.include(okHtml, 'detail-evenement')
    assert.include(okHtml, 'Séminaire Jireh Test')

    const notFoundRes = await fetch(
      `${process.env.APP_URL || 'http://127.0.0.1:3333'}/evenements/slug-inexistant-404-test`
    )
    assert.equal(notFoundRes.status, 404)
    const notFoundHtml = await notFoundRes.text()
    assert.include(notFoundHtml, 'errors/not_found')
  })
})
