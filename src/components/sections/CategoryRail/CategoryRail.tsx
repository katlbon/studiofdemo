import { useRef } from 'react'

import styles from './category-rail.module.scss'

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

type Item = { image: string; label: string; url: string }

export type CategoryRailProps = {
  title?: string
  items?: Item[]
}

/** "NEW ARRIVALS" rail: 3:4 category photos with a white label button. */
export default function CategoryRail({ title, items = [] }: CategoryRailProps) {
  const trackRef = useRef<HTMLDivElement>(null)

  if (items.length === 0) return null

  const scroll = (dir: 1 | -1) =>
    trackRef.current?.scrollBy({
      left: dir * trackRef.current.clientWidth * 0.75,
      behavior: 'smooth',
    })

  return (
    <section className={styles.categoryRail}>
      {title && <h2 data-rail-title>{title}</h2>}
      <div data-rail-viewport>
        <button
          type="button"
          data-rail-arrow="prev"
          aria-label="Anterior"
          onClick={() => scroll(-1)}
        >
          ‹
        </button>
        <div ref={trackRef} data-rail-track>
          {items.map((item, index) => (
            <a key={`${item.url}-${index}`} href={item.url} data-rail-item>
              <img
                src={resize(item.image, 640)}
                srcSet={srcSetFor(item.image)}
                sizes="(max-width: 767px) 62vw, 320px"
                width={641}
                height={821}
                alt={item.label}
                loading="lazy"
                decoding="async"
              />
              <span data-rail-label>{item.label}</span>
            </a>
          ))}
        </div>
        <button
          type="button"
          data-rail-arrow="next"
          aria-label="Siguiente"
          onClick={() => scroll(1)}
        >
          ›
        </button>
      </div>
    </section>
  )
}
