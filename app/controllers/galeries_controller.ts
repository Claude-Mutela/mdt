import type { HttpContext } from '@adonisjs/core/http'
import Galery from '#models/galery'
import Image from '#models/image'
import CatGalery from '#models/cat_galery'

const ALBUMS_PER_PAGE = 12
const PHOTOS_PER_PAGE = 24
const MAX_PAGE_NUMBER = 10_000
const MAX_SEARCH_LENGTH = 100

const toSlug = (title: string, fallbackId?: number) => {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || (fallbackId ? `album-${fallbackId}` : 'album')
}

function parsePositiveInt(raw: unknown, fallback: number, max = MAX_PAGE_NUMBER): number {
  const str = String(raw ?? '').trim()
  if (!/^\d+$/.test(str)) return fallback
  const parsed = Number(str)
  if (!Number.isSafeInteger(parsed) || parsed < 1) return fallback
  return Math.min(parsed, max)
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&')
}

/**
 * Validate and normalize an internal return URL pointing strictly to /gallery
 * with only allowed query parameters (q, cat, page).
 */
function sanitizeBackUrl(raw: string): string {
  if (!raw || !raw.startsWith('/gallery') || raw.startsWith('//')) return '/gallery'
  try {
    const parsed = new URL(raw, 'http://localhost')
    if (parsed.pathname !== '/gallery') return '/gallery'
    const clean = new URLSearchParams()
    const q = (parsed.searchParams.get('q') ?? '').trim().slice(0, MAX_SEARCH_LENGTH)
    const cat = parsePositiveInt(parsed.searchParams.get('cat'), 0, 1_000_000)
    const page = parsePositiveInt(parsed.searchParams.get('page'), 1)
    if (q) clean.set('q', q)
    if (cat > 0) clean.set('cat', String(cat))
    if (page > 1) clean.set('page', String(page))
    const qs = clean.toString()
    return `/gallery${qs ? `?${qs}` : ''}`
  } catch {
    return '/gallery'
  }
}

export default class GaleriesController {
  /**
   * GET /gallery
   * Catalogue paginé des albums (12 / page) avec filtre catégorie et recherche.
   */
  public async index({ request, inertia, response }: HttpContext) {
    const page = parsePositiveInt(request.input('page'), 1)
    const search = String(request.input('q') ?? '')
      .trim()
      .slice(0, MAX_SEARCH_LENGTH)
    const rawCat = String(request.input('cat') ?? 'all').trim()
    const catId = rawCat !== 'all' ? parsePositiveInt(rawCat, 0, 1_000_000) : 0

    const [categories, paginatedAlbums] = await Promise.all([
      CatGalery.query().orderBy('name', 'asc'),
      Galery.query()
        .if(catId > 0, (q) => q.where('cat_galery_id', catId))
        .if(search.length > 0, (q) => q.where('title', 'like', `%${escapeLike(search)}%`))
        .preload('catGalery')
        .withCount('images')
        .orderBy('createdAt', 'desc')
        .orderBy('id', 'desc')
        .paginate(page, ALBUMS_PER_PAGE),
    ])

    const safeLastPage = Math.max(1, paginatedAlbums.lastPage)
    if (page > safeLastPage) {
      const qs = new URLSearchParams()
      if (search) qs.set('q', search)
      if (catId > 0) qs.set('cat', String(catId))
      if (safeLastPage > 1) qs.set('page', String(safeLastPage))
      const queryStr = qs.toString()
      return response.redirect(`/gallery${queryStr ? `?${queryStr}` : ''}`)
    }

    const albums = paginatedAlbums.all().map((a) => {
      const counted = Number(a.$extras.images_count ?? a.imgNber ?? 0)
      return {
        id: a.id,
        title: a.title,
        slug: toSlug(a.title, a.id),
        coverImg: a.coverImg || a.urlImg || null,
        imgNber: counted,
        category: a.catGalery ? { id: a.catGalery.id, name: a.catGalery.name } : null,
        createdAt: a.createdAt ? a.createdAt.toISODate() : null,
      }
    })

    return inertia.render('gallery', {
      albums,
      categories: categories.map((c) => ({ id: c.id, name: c.name })),
      filters: {
        q: search,
        cat: catId > 0 ? String(catId) : 'all',
      },
      pagination: {
        total: paginatedAlbums.total,
        perPage: paginatedAlbums.perPage,
        currentPage: paginatedAlbums.currentPage,
        lastPage: safeLastPage,
      },
    } as never)
  }

  /**
   * GET /gallery/:slug
   * Vue paginée des photos d'un album (24 / page) sans charger toute la base.
   */
  public async show({ params, request, inertia, response }: HttpContext) {
    // Résolution légère du slug sans précharger les images ni les catégories de tous les albums
    const allAlbums = await Galery.query().select('id', 'title', 'catGaleryId')
    const album = allAlbums.find((a) => toSlug(a.title, a.id) === params.slug)
    if (!album) return response.redirect('/gallery')

    const page = parsePositiveInt(request.input('page'), 1)
    const openParam = request.input('open')
    const initialOpen: 'first' | 'last' | null =
      openParam === 'first' || openParam === 'last' ? openParam : null
    const backUrl = sanitizeBackUrl(String(request.input('from') ?? '').trim())

    const [paginatedImages] = await Promise.all([
      Image.query()
        .where('galery_id', album.id)
        .orderBy('date', 'desc')
        .orderBy('created_at', 'desc')
        .orderBy('id', 'desc')
        .paginate(page, PHOTOS_PER_PAGE),
      album.load('catGalery'),
    ])

    const safeLastPage = Math.max(1, paginatedImages.lastPage)
    const albumSlug = toSlug(album.title, album.id)
    if (page > safeLastPage) {
      const qs = new URLSearchParams()
      if (safeLastPage > 1) qs.set('page', String(safeLastPage))
      if (backUrl !== '/gallery') qs.set('from', backUrl)
      const queryStr = qs.toString()
      return response.redirect(`/gallery/${albumSlug}${queryStr ? `?${queryStr}` : ''}`)
    }

    return inertia.render('gallery-content', {
      album: {
        id: album.id,
        title: album.title,
        slug: albumSlug,
        category: album.catGalery ? { id: album.catGalery.id, name: album.catGalery.name } : null,
      },
      images: paginatedImages.all().map((img) => ({
        id: img.id.toString(),
        url: img.url,
        title: img.title || album.title,
        date: img.date ? img.date.toISODate() : img.createdAt ? img.createdAt.toISODate() : null,
      })),
      pagination: {
        total: paginatedImages.total,
        perPage: paginatedImages.perPage,
        currentPage: paginatedImages.currentPage,
        lastPage: safeLastPage,
      },
      backUrl,
      initialOpen,
    } as never)
  }
}
