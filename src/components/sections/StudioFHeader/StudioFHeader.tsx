import { useEffect, useRef, useState } from 'react'
import { Icon, useUI } from '@faststore/ui'
import {
  useCartToggleButton_unstable as useCartToggleButton,
  useSession_unstable as useSession,
} from '@faststore/core/experimental'

import { BagIcon, HeartIcon, PinIcon, SearchIcon, TruckIcon, UserIcon } from './icons'
import styles from './studiof-header.module.scss'

// Signed-out shoppers go straight to the Studio F sign-in page (VTEX IO theme) and come back
// to My Account. Going through /pvt/account would end on VTEX's legacy /login page.
const SIGN_IN_TO_ACCOUNT_URL =
  'https://demofskb.vtexcommercestable.com.br/api/io/login?returnUrl=%2Fapi%2Fio%2Faccount'

type Link = { text: string; url: string }

export type StudioFHeaderProps = {
  logo?: { src: string; alt?: string }
  links?: Link[]
  accountUrl?: string
  wishlistUrl?: string
  trackingUrl?: string
  searchPlaceholder?: string
}

/**
 * Studio F header: single row with logo, inline categories and icons
 * (search, wishlist, order tracking, account, bag). The bag opens the
 * native FastStore minicart (CartSidebar).
 */
export default function StudioFHeader({
  logo = { src: '/studiof/logo.svg', alt: 'Studio F' },
  links = [],
  accountUrl = '/pvt/account',
  wishlistUrl = '/pvt/account',
  trackingUrl = '/pvt/account',
  searchPlaceholder = 'Buscar',
}: StudioFHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const cartButton = useCartToggleButton()
  const count = Number(cartButton['data-items'] ?? 0)

  // Delivery Promise: this custom header replaces the native Navbar, so it has to
  // open the global RegionModal itself. Shipping rates are by postal code, so a
  // shopper without one (e.g. only browser GPS coordinates) is asked for it.
  const { openModal, modal: modalOpen } = useUI()
  const { postalCode, isSessionReady, person } = useSession()
  const signedIn = Boolean(person?.id)
  const toAccount = (url: string) =>
    signedIn || !url.startsWith('/pvt/account') ? url : SIGN_IN_TO_ACCOUNT_URL
  const modalOpenRef = useRef(modalOpen)
  modalOpenRef.current = modalOpen

  // Ask for the postal code only on the visitor's first visit. After that the
  // "Ubicación" button is the way to set or change it.
  useEffect(() => {
    if (!isSessionReady || postalCode || modalOpenRef.current) return

    const PROMPTED_KEY = 'studiof::regionPrompted'
    try {
      if (window.localStorage.getItem(PROMPTED_KEY)) return
      window.localStorage.setItem(PROMPTED_KEY, '1')
    } catch {
      // Storage unavailable (e.g. private mode): fall back to asking once per page load.
    }

    openModal()
  }, [isSessionReady, postalCode, openModal])

  return (
    <header className={styles.studiofHeader}>
      <div data-header-row>
        <div data-header-left>
          <button
            type="button"
            data-header-burger
            aria-label="Abrir menú"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Icon name={menuOpen ? 'X' : 'List'} width={24} height={24} />
          </button>
          <button type="button" data-header-mobile-search aria-label="Buscar" onClick={() => setSearchOpen((v) => !v)}>
            <SearchIcon />
          </button>
        </div>

        <a href="/" data-header-logo aria-label={logo.alt ?? 'Studio F'}>
          <img src={logo.src} alt={logo.alt ?? 'Studio F'} width={128} height={18} />
        </a>

        <nav data-header-nav aria-label="Categorías">
          <ul>
            {links.map((link) => (
              <li key={link.url + link.text}>
                <a href={link.url}>{link.text}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div data-header-icons>
          <button type="button" aria-label="Buscar" data-header-desktop-only onClick={() => setSearchOpen((v) => !v)}>
            <SearchIcon />
          </button>
          <a href={toAccount(wishlistUrl)} aria-label="Lista de deseos" data-header-desktop-only>
            <HeartIcon />
          </a>
          <button
            type="button"
            data-header-location
            aria-label={postalCode ? `Ubicación: ${postalCode}` : 'Elegir ubicación'}
            onClick={openModal}
          >
            <PinIcon />
            <span data-header-location-text>{postalCode ?? 'Ubicación'}</span>
          </button>
          <a href={toAccount(trackingUrl)} aria-label="Rastrear pedido" data-header-desktop-only>
            <TruckIcon />
          </a>
          <a href={toAccount(accountUrl)} aria-label="Mi cuenta">
            <UserIcon />
          </a>
          <button
            type="button"
            aria-label="Bolsa de compras"
            data-header-bag
            onClick={cartButton.onClick}
            data-testid={cartButton['data-testid']}
          >
            <BagIcon />
            {count > 0 && <span data-header-count>{count}</span>}
          </button>
        </div>
      </div>

      {searchOpen && (
        <form action="/s" method="get" data-header-search role="search">
          <Icon name="MagnifyingGlass" width={18} height={18} />
          <input name="q" type="search" placeholder={searchPlaceholder} aria-label={searchPlaceholder} autoFocus />
        </form>
      )}

      {menuOpen && (
        <nav data-header-drawer aria-label="Menú">
          <ul>
            {links.map((link) => (
              <li key={'m' + link.url + link.text}>
                <a href={link.url}>
                  {link.text}
                  <Icon name="CaretRight" width={16} height={16} />
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
