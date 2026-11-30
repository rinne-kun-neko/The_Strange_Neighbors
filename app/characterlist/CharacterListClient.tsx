'use client'

import Link from 'next/link'

type CharacterRow = {
  ids?: number | string | null
  suggested_alias?: string | null
  color?: string | null
  symbol_image?: string | null
}

export default function CharacterListClient({
  characters,
  fallbackSymbol,
}: {
  characters: CharacterRow[]
  fallbackSymbol: string
}) {
  const visibleCharacters = characters.filter(
    (character) => String(character.ids ?? '') !== '0' && character.suggested_alias,
  )

  return (
    <main className="character-list-page">
      <header className="character-list-header">
        <div className="character-list-header__wrap">
          <div className="character-list-header__logo-wrap">
            <Link id="top-logo" href="/" aria-label="トップへ戻る">
              <span className="character-list-logo" />
            </Link>
          </div>
        </div>
      </header>
      <section className="character-list-grid" aria-label="キャラクター一覧">
        {visibleCharacters.map((character) => {
          const src = character.symbol_image || fallbackSymbol
          return (
            <Link
              key={character.suggested_alias}
              href={`/${character.suggested_alias}`}
              className="character-list-grid__item"
              aria-label={character.suggested_alias ?? 'キャラクター詳細'}
            >
              <span className="character-list-grid__image">
                {src ? (
                  <span
                    className="character-mark"
                    style={{
                      backgroundColor: character.color || '#ffffff',
                      WebkitMaskImage: `url(${src})`,
                      maskImage: `url(${src})`,
                    }}
                  />
                ) : null}
              </span>
            </Link>
          )
        })}
      </section>
    </main>
  )
}
