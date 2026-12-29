import type { HttpContext } from '@adonisjs/core/http'
import Ministry from '#models/ministry'
import Member from '#models/member'

export default class MinistriesController {
  public async index({ inertia }: HttpContext) {
    const [allMinistries, leadMembers] = await Promise.all([
      Ministry.query().orderBy('name', 'asc').orderBy('id', 'asc'),
      Member.query()
        .where('typeMember', 'responsable')
        .preload('ministry')
        .orderBy('firstname', 'asc')
        .orderBy('lastname', 'asc')
        .orderBy('id', 'asc'),
    ])

    return inertia.render('ministries', {
      ministries: allMinistries.map((min) => ({
        id: min.id,
        name: min.name,
        slug: min.slug?.trim() || null,
        desc: min.description,
        img: min.coverImg || min.urlImg,
        color: min.badgeColor,
        tag: min.tag,
      })),
      responsibles: leadMembers.map((m) => ({
        id: m.id,
        firstname: m.firstname,
        lastname: m.lastname,
        email: m.email,
        coverImg: m.coverImg,
        ministry: m.ministry
          ? { id: m.ministry.id, name: m.ministry.name, slug: m.ministry.slug?.trim() || null }
          : null,
      })),
    } as never)
  }

  public async show({ inertia, params, response }: HttpContext) {
    const rawOrdered = await Ministry.query()
      .select('id', 'name', 'slug')
      .whereNotNull('slug')
      .where('slug', '!=', '')
      .orderBy('name', 'asc')
      .orderBy('id', 'asc')

    const orderedMinistries = rawOrdered.filter((m) => Boolean(m.slug?.trim()))
    const currentIndex = orderedMinistries.findIndex((m) => m.slug?.trim() === params.slug)
    if (currentIndex === -1) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    const currentSummary = orderedMinistries[currentIndex]
    const [ministry, responsibles] = await Promise.all([
      Ministry.find(currentSummary.id),
      Member.query()
        .where('ministryId', currentSummary.id)
        .where('typeMember', 'responsable')
        .orderBy('firstname', 'asc')
        .orderBy('lastname', 'asc')
        .orderBy('id', 'asc'),
    ])

    if (!ministry) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    const prevItem = currentIndex > 0 ? orderedMinistries[currentIndex - 1] : null
    const nextItem =
      currentIndex < orderedMinistries.length - 1 ? orderedMinistries[currentIndex + 1] : null

    return inertia.render('detail-activite', {
      activity: {
        id: ministry.id,
        name: ministry.name,
        slug: ministry.slug,
        desc: ministry.description,
        img: ministry.coverImg || ministry.urlImg,
        color: ministry.badgeColor,
        tag: ministry.tag,
        content: ministry.content,
      },
      responsibles: responsibles.map((m) => ({
        id: m.id,
        firstname: m.firstname,
        lastname: m.lastname,
        email: m.email,
        coverImg: m.coverImg,
      })),
      prevMinistry: prevItem ? { name: prevItem.name, slug: prevItem.slug } : null,
      nextMinistry: nextItem ? { name: nextItem.name, slug: nextItem.slug } : null,
    } as never)
  }
}
