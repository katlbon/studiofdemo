import { useEffect, useRef, useState } from 'react'
import { Icon } from '@faststore/ui'
import {
  Image_unstable as Image,
  useFormattedPrice_unstable as useFormattedPrice,
  useProductLink_unstable as useProductLink,
  useSuggestions_unstable as useSuggestions,
  useTopSearch_unstable as useTopSearch,
} from '@faststore/core/experimental'

// Wait this long after the last keystroke before asking Intelligent Search for suggestions.
const DEBOUNCE_MS = 250

// Fields of the ProductSummary_product fragment that the suggestion row reads.
type SuggestedProduct = {
  id: string
  sku: string
  gtin: string
  slug: string
  name: string
  brand: { name: string }
  image: Array<{ url: string; alternateName: string }>
  isVariantOf: { productGroupID: string; name: string }
  offers: {
    lowPrice: number
    offers: Array<{ price: number; listPrice: number }>
  }
}

type Term = { value: string }

const searchPath = (term: string) => `/s?q=${encodeURIComponent(term)}`

/** Bolds the part of the suggestion that matches what the shopper typed. */
function Highlight({ text, query }: { text: string; query: string }) {
  const start = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1
  if (start < 0) return <>{text}</>

  return (
    <>
      {text.slice(0, start)}
      <strong>{text.slice(start, start + query.length)}</strong>
      {text.slice(start + query.length)}
    </>
  )
}

function ProductSuggestion({ product, index }: { product: SuggestedProduct; index: number }) {
  // useProductLink sends the select_item / search_select_item analytics events on click.
  const link = useProductLink({ product: product as never, index, selectedOffer: 0 })
  const price = useFormattedPrice(product.offers.lowPrice)
  const image = product.image[0]

  return (
    <li>
      <a href={link.href} onClick={link.onClick} data-search-product>
        {image && (
          <Image src={image.url} alt={image.alternateName} width={48} height={60} sizes="48px" />
        )}
        <span data-search-product-text>
          <span data-search-product-name>{product.isVariantOf.name}</span>
          <span data-search-product-price>{price}</span>
        </span>
      </a>
    </li>
  )
}

function TermList({ title, terms, query }: { title: string; terms: Term[]; query: string }) {
  if (!terms.length) return null

  return (
    <div data-search-group>
      <p data-search-group-title>{title}</p>
      <ul>
        {terms.map(({ value }) => (
          <li key={value}>
            <a href={searchPath(value)} data-search-term>
              <Icon name="MagnifyingGlass" width={14} height={14} />
              <span>
                <Highlight text={value} query={query} />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Header search with Intelligent Search autocomplete. The custom header replaces the
 * native Navbar, so it does not get the native SearchInput dropdown; this component
 * uses the same FastStore hooks: top searches while empty, then suggested terms and
 * products as the shopper types. Submitting still goes to the /s search page.
 */
export default function StudioFSearch({ placeholder }: { placeholder: string }) {
  const [value, setValue] = useState('')
  const [term, setTerm] = useState('')
  const [open, setOpen] = useState(true)
  const rootRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const id = setTimeout(() => setTerm(value.trim()), DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [value])

  // Close the dropdown on Escape or on a click outside the search bar.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const top = useTopSearch()
  const suggestions = useSuggestions(term)

  const topTerms: Term[] = top.data?.search?.suggestions?.terms ?? []
  const terms: Term[] = term ? suggestions.data?.search?.suggestions?.terms ?? [] : []
  const products = (
    term ? suggestions.data?.search?.suggestions?.products ?? [] : []
  ) as SuggestedProduct[]

  const hasResults = term ? terms.length > 0 || products.length > 0 : topTerms.length > 0
  const showDropdown = open && hasResults

  return (
    <form
      ref={rootRef}
      action="/s"
      method="get"
      data-header-search
      role="search"
      onFocus={() => setOpen(true)}
    >
      <Icon name="MagnifyingGlass" width={18} height={18} />
      <input
        name="q"
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoFocus
        value={value}
        onChange={(event) => {
          setValue(event.target.value)
          setOpen(true)
        }}
      />

      {showDropdown && (
        <div data-search-dropdown>
          {term ? (
            <>
              <TermList title="Sugerencias" terms={terms} query={term} />
              {products.length > 0 && (
                <div data-search-group>
                  <p data-search-group-title>Productos</p>
                  <ul data-search-products>
                    {products.map((product, index) => (
                      <ProductSuggestion key={product.id} product={product} index={index} />
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <TermList title="Más buscados" terms={topTerms} query="" />
          )}
        </div>
      )}
    </form>
  )
}
