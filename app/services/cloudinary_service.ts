import { v2 as cloudinary } from 'cloudinary'
import env from '#start/env'

cloudinary.config({
  cloud_name: env.get('CLOUDINARY_CLOUD_NAME')?.trim(),
  api_key: env.get('CLOUDINARY_API_KEY')?.trim(),
  api_secret: env.get('CLOUDINARY_API_SECRET')?.trim(),
})

export default class CloudinaryService {
  static upload(filePath: string, folder: string = 'mdt'): Promise<string> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.upload_large(
        filePath,
        {
          folder: folder,
          resource_type: 'auto',
          chunk_size: 6000000, // Tronçonnage par blocs de 6 Mo
          timeout: 120000, // Timeout de 2 minutes
          transformation: [
            { width: 1920, crop: 'limit' },
            { quality: 'auto', fetch_format: 'auto' }, // Optimisation automatique et limitation de taille
          ],
        },
        (error, result) => {
          if (error) {
            console.error('[Cloudinary Upload Error]', error)
            return reject(error)
          }
          if (!result || !result.secure_url) {
            return reject(
              new Error("Le téléversement a réussi mais aucune URL sécurisée n'a été renvoyée.")
            )
          }
          resolve(result.secure_url)
        }
      )
    })
  }

  static async delete(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId)
    } catch (error) {
      console.error('[Cloudinary Delete Error]', error)
      throw error
    }
  }

  /**
   * Traduit une erreur d'upload Cloudinary / réseau en message utilisateur explicite.
   */
  static formatError(error: unknown, fallback: string): string {
    const err = error as { message?: string; http_code?: number; code?: string } | null
    const rawMsg = err?.message || ''
    const httpCode = err?.http_code
    const netCode = err?.code || ''

    // Limite de taille imposée par Cloudinary (ex: 10 Mo sur le plan gratuit)
    if (/file size too large|maximum is/i.test(rawMsg)) {
      const maxMatch = rawMsg.match(/maximum is\s+(\d+)/i)
      const gotMatch = rawMsg.match(/got\s+(\d+)/i)
      const maxMb = maxMatch ? (Number(maxMatch[1]) / (1024 * 1024)).toFixed(1) : null
      const gotMb = gotMatch ? (Number(gotMatch[1]) / (1024 * 1024)).toFixed(1) : null
      if (maxMb && gotMb) {
        return `Fichier trop volumineux pour Cloudinary (${gotMb} Mo envoyés, limite du compte Cloudinary : ${maxMb} Mo). Compressez l'image ou passez à un plan supérieur.`
      }
      return `Fichier trop volumineux pour Cloudinary. Compressez l'image ou vérifiez la limite de votre compte Cloudinary.`
    }

    // Timeout ou erreur de connexion réseau
    if (
      httpCode === 499 ||
      ['ETIMEDOUT', 'ECONNABORTED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN'].includes(netCode) ||
      /timeout|timed out|network|socket hang up/i.test(rawMsg)
    ) {
      return "Échec de l'envoi : délai dépassé ou connexion instable vers le serveur média. Réessayez avec une connexion plus stable ou un fichier plus léger."
    }

    // Format non supporté
    if (/invalid image|unsupported|invalid extension/i.test(rawMsg)) {
      return 'Format de fichier non pris en charge par Cloudinary. Utilisez JPG, PNG ou WebP.'
    }

    // Quota / rate limit
    if (httpCode === 420 || httpCode === 429 || /quota|rate limit/i.test(rawMsg)) {
      return 'Quota de stockage ou limite de requêtes Cloudinary atteint. Réessayez plus tard.'
    }

    // Authentification Cloudinary invalide
    if (httpCode === 401 || httpCode === 403 || /invalid api/i.test(rawMsg)) {
      return 'Accès refusé par le serveur média (identifiants Cloudinary invalides).'
    }

    return rawMsg ? `${fallback} (${rawMsg})` : fallback
  }

  static extractPublicId(url: string): string | null {
    try {
      const parts = url.split('/')
      const uploadIndex = parts.indexOf('upload')
      if (uploadIndex === -1) return null

      let startIndex = uploadIndex + 1
      if (parts[startIndex].startsWith('v')) {
        startIndex++
      }

      const publicIdWithExt = parts.slice(startIndex).join('/')
      return publicIdWithExt.split('.')[0]
    } catch {
      return null
    }
  }
}
