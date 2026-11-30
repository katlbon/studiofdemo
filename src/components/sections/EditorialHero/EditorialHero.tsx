import styles from './editorial-hero.module.scss'

// Serve VTEX CMS images resized instead of the original upload (can be 5000px+).
const WIDTHS = [480, 720, 960, 1280, 1600, 1920]
const isVtexAsset = (url: string) => url.includes('vtexassets') && url.includes('/assets')
const resize = (url: string, width: number) => {
  if (!isVtexAsset(url)) return url
  try {
    const u = new URL(url)
    u.searchParams.set('width', String(width))
    u.searchParams.set('aspect', 'true')
    u.searchParams.set('quality', '8')
    return u.toString()
  } catch {
    return url
  }
}
const srcSetFor = (url: string) =>
  isVtexAsset(url) ? WIDTHS.map((w) => `${resize(url, w)} ${w}w`).join(', ') : url

type Panel = {
  image: { src: string; alt?: string }
  mobileImage?: string
  title?: string
  buttonLabel?: string
  url?: string
}

export type EditorialHeroProps = {
  panels?: Panel[]
}

/** Full-bleed editorial hero: two (or more) side-by-side photos with a CTA. */
export default function EditorialHero({ panels = [] }: EditorialHeroProps) {
  if (panels.length === 0) return null

  return (
    <section
      className={styles.editorialHero}
      style={{ ['--panels' as string]: Math.min(panels.length, 2) }}
    >
      {panels.map((panel, index) => {
        const isFirst = index === 0
        const desktopSizes = panels.length > 1 ? '50vw' : '100vw'

        return (
          <a key={`${panel.image.src}-${index}`} href={panel.url ?? '#'} data-hero-panel>
            <picture>
              {panel.mobileImage && (
                <source
                  media="(max-width: 767px)"
                  srcSet={srcSetFor(panel.mobileImage)}
                  sizes="100vw"
                  width={720}
                  height={1108}
                />
              )}
              <img
                src={resize(panel.image.src, 1280)}
                srcSet={srcSetFor(panel.image.src)}
                sizes={`(max-width: 767px) 100vw, ${desktopSizes}`}
                width={1920}
                height={800}
                alt={panel.image.alt ?? ''}
                loading={isFirst ? 'eager' : 'lazy'}
                decoding={isFirst ? 'sync' : 'async'}
                {...(isFirst ? { fetchpriority: 'high' } : {})}
              />
            </picture>
            {(panel.title || panel.buttonLabel) && (
              <span data-hero-content>
                {panel.title && <span data-hero-title>{panel.title}</span>}
                {panel.buttonLabel && <span data-hero-button>{panel.buttonLabel}</span>}
              </span>
            )}
          </a>
        )
      })}
    </section>
  )
}
