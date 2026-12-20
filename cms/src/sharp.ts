import type SharpType from 'sharp'

/**
 * Image processing is optional. sharp (native or its WebAssembly fallback) does
 * not load on every server CPU; when it is missing the CMS still runs, photos
 * are stored as uploaded, and no smaller sizes are generated.
 * CMS_DISABLE_SHARP=1 turns it off on purpose.
 */
let lib: typeof SharpType | undefined

if (process.env.CMS_DISABLE_SHARP !== '1') {
  try {
    const mod = (await import('sharp')) as unknown as { default?: typeof SharpType } & typeof SharpType
    const s = mod.default ?? mod
    await s({ create: { width: 2, height: 2, channels: 3, background: '#000000' } }).png().toBuffer()
    lib = s
  } catch (e) {
    console.warn(`[cms] Image processing unavailable; photos are stored as uploaded. ${(e as Error).message}`)
  }
}

export const sharp = lib
export const hasSharp = Boolean(lib)
