'use client'

import Link from 'next/link'
import { toAssetUrl } from '../lib/assetPath'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'


type CharacterRow = {
  ids?: number | string | null
  suggested_alias?: string | null
  color?: string | null
  window_image?: string | null
  symbol_image?: string | null
}

const PAGE_UP =
  'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/pageup.svg'

function isPlaceholder(row: CharacterRow) {
  return String(row.ids ?? '') === '0'
}

function characterImage(row: CharacterRow, fallbackSymbol: string) {
  const image = row.window_image || row.symbol_image || fallbackSymbol
  return toAssetUrl(image)
}

function pickShowcase(characters: CharacterRow[]) {
  const candidates = characters.filter(
    (character) => !isPlaceholder(character) && character.suggested_alias,
  )

  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[candidates[index], candidates[randomIndex]] = [candidates[randomIndex], candidates[index]]
  }

  return candidates.slice(0, 10)
}

function CharacterMark({
  character,
  fallbackSymbol,
}: {
  character: CharacterRow
  fallbackSymbol: string
}) {
  const src = characterImage(character, fallbackSymbol)
  const color = character.color || '#ffffff'

  if (!src) return <span className="character-mark__empty" />

  return (
  <span
    className="character-mark"
    style={{
      display: 'inline-block',
      flexShrink: 0,
      backgroundColor: color || 'currentColor',
      WebkitMaskImage: `url("${src}")`,
      maskImage: `url("${src}")`,
      WebkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat',
      WebkitMaskPosition: 'center',
      maskPosition: 'center',
      WebkitMaskSize: 'contain',
      maskSize: 'contain',
    }}
  />
)
}

function PageUp() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 2)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!visible) return null

  return (
    <button
      type="button"
      className="page-up"
      aria-label="上へ戻る"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <span
        className="page-up__icon"
       style={{
  display: 'inline-block',
  flexShrink: 0,
  backgroundColor: 'currentColor',
  WebkitMaskImage: `url("${PAGE_UP}")`,
  maskImage: `url("${PAGE_UP}")`,
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
  WebkitMaskPosition: 'center',
  maskPosition: 'center',
  WebkitMaskSize: 'contain',
  maskSize: 'contain',
}}
      />
    </button>
  )
}

export default function TopPageClient({
  characters,
  fallbackSymbol,
}: {
  characters: CharacterRow[]
  fallbackSymbol: string
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [showcase, setShowcase] = useState(() =>
    characters.filter((character) => !isPlaceholder(character) && character.suggested_alias).slice(0, 10),
  )
  const [dragOffset, setDragOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef<{ x: number; offset: number } | null>(null)
  const dragged = useRef(false)

  useEffect(() => {
    setShowcase(pickShowcase(characters))
  }, [characters])

  const loopedShowcase = [...showcase, ...showcase, ...showcase]

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragged.current = false
    dragStart.current = { x: event.clientX, offset: dragOffset }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return
    const distance = event.clientX - dragStart.current.x
    if (!dragging && Math.abs(distance) > 6) {
      dragged.current = true
      setDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    if (Math.abs(distance) > 6) {
      event.preventDefault()
      setDragOffset(dragStart.current.offset + distance)
    }
  }

  const endDrag = () => {
    dragStart.current = null
    setDragging(false)
  }

  return (
    <main className="top-page">
      <button
        type="button"
        className="top-menu-button"
        aria-label="メニューを開く"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(true)}
      >
        <span />
        <span />
        <span />
      </button>

      <div className="top-title" aria-label="隣人は変人" />

      <section className="top-carousel" aria-label="キャラクター">
        <div
          className="top-carousel__drag-layer"
          style={{ transform: `translateX(${dragOffset}px)` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="top-carousel__track" style={{ animationPlayState: dragging ? 'paused' : 'running' }}>
            {loopedShowcase.map((character, index) => (
              <Link
                key={`${character.suggested_alias}-${index}`}
href={`/characters/${character.suggested_alias}?loadingColor=${encodeURIComponent(character.color || '#ffffff')}&loadingImage=${encodeURIComponent(toAssetUrl(character.symbol_image || fallbackSymbol))}`}                className="top-carousel__item"
                aria-label={character.suggested_alias ?? 'キャラクター詳細'}
                draggable={false}
                onClick={(event) => {
                  if (dragged.current) {
                    event.preventDefault()
                    dragged.current = false
                  }
                }}
              >
                <CharacterMark character={character} fallbackSymbol={fallbackSymbol} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {menuOpen ? (
        <div className="top-menu" role="dialog" aria-modal="true" aria-label="メニュー">
          <button
            type="button"
            className="top-menu__close"
            aria-label="メニューを閉じる"
            onClick={() => setMenuOpen(false)}
          >
            ×
          </button>
          <nav className="top-menu__links" aria-label="サイトメニュー">
            <span>作者について</span>
            <span>お問い合わせ</span>
            <Link href="/characterlist" className="top-menu__character-list" onClick={() => setMenuOpen(false)}>
              キャラクター一覧
            </Link>
            <span>ギャラリー</span>
            <span>用語リスト</span>
            <Link
  href="/chat"
  className="top-menu__character-list"
  onClick={() => setMenuOpen(false)}
>
  チャット
</Link>
          </nav>
        </div>
      ) : null}

      <PageUp />
    </main>
  )
}
