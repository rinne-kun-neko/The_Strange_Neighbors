// app/characters/[slug]/page.tsx
import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'
import CharacterPageClient from './CharacterPageClient'

type Row = Record<string, unknown>

type RelatedCard = {
  label: string
  subLabel?: string
  href?: string | null
  color?: string
}

type GalleryRow = {
  url: string | null
  urls: string | null
  type: string | number | null
  look: string | number | null
  alias: string | null
}


function read(row: Row | null | undefined, key: string) {
  const value = row?.[key]

  if (value === null || value === undefined || value === '') {
    return ''
  }

  return String(value)
}

/* ===========================
   今のキャラ→無ければ ids=0
=========================== */
function readWithIds0(
  row: Row,
  ids0Row: Row | null | undefined,
  key: string,
) {
  const current = read(row, key)

  if (current) return current

  return read(ids0Row, key)
}

function pickRandom<T>(items: T[], count: number) {
  return [...items]
    .sort(() => Math.random() - 0.5)
    .slice(0, count)
}

function fillRelatedCards(cards: RelatedCard[], fallbackColor: string) {
  if (!cards.length) {
    return Array.from({ length: 5 }, () => ({
      label: '???',
      subLabel: 'unknown',
      href: null,
      color: fallbackColor,
    }))
  }

  const filled = cards.map((card) => ({ ...card }))
  while (filled.length < 5) {
    filled.push({ ...filled[filled.length % cards.length] })
  }
  return filled.slice(0, 5)
}

function collectGalleryPool(row: Row) {
  const pool = new Set<string>()

  for (const [key, value] of Object.entries(row)) {
    if (!value || typeof value !== 'string') continue

    if (
      /image|thumb|stamp|stand|symbol|death|deth|window|samune|gallery/i.test(
        key,
      ) ||
      key === 'stand_color_image'
    ) {
      pool.add(value)
    }
  }

  return [...pool]
}

export default async function CharacterPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const { data, error } = await supabase
    .from('characters')
    .select('*')
    .eq('suggested_alias', slug)
    .single<Row>()

  const { data: ids0Row } = await supabase
    .from('characters')
    .select('*')
    .eq('ids', 0)
    .single<Row>()
/*tasita*/
  const suggestedAlias = read(data, 'suggested_alias')

  /*TASITA*/
const galleryRows: GalleryRow[] = []
  let galleryFrom = 0
  const galleryPageSize = 1000

  while (true) {
    const { data: galleryPage, error: galleryError } = await supabase
      .from('gallery')
      .select('*')
      .range(galleryFrom, galleryFrom + galleryPageSize - 1)

    if (galleryError) {
      return <div>gallery エラー: {galleryError.message}</div>
    }

    const typedGalleryRows: GalleryRow[] = (galleryPage ?? []).map((row) => ({
      url: read(row, 'url'),
      urls: read(row, 'urls'),
      type: read(row, 'type'),
      look: read(row, 'look'),
      alias: read(row, 'alias'),
    }))

    galleryRows.push(...typedGalleryRows)

    if (!galleryPage || galleryPage.length < galleryPageSize) {
      break
    }
    galleryFrom += galleryPageSize
  }

  const gallery = galleryRows
  /*TASITA*/

  if (error || !data) notFound()

  const color = read(data, 'color') || '#ffffff'
  const colorV = read(data, 'color_v') || '#000000'
  const colorH = read(data, 'color_h') || color


  /* ===========================
     立ち絵
     samune_image
     ↓
     ids=0 の samune_image
     ↓
     FALLBACK
  =========================== */
  const standImage =
    readWithIds0(data, ids0Row, 'stand_image') 

  /* ===========================
     シンボル
     symbol_image
     ↓
     ids=0 の symbol_image
     ↓
     FALLBACK
  =========================== */
  const symbolImage =
    readWithIds0(data, ids0Row, 'symbol_image') 

  /* ===========================
     死に絵
  =========================== */
 const deathImage =
  readWithIds0(data, ids0Row, 'death_image') ||
  read(data, 'stand_image') ||
  read(ids0Row, 'stand_image')

  /* ===========================
     種族画像など
  =========================== */
  const raceImage =
    readWithIds0(data, ids0Row, 'race_image')

  /* ===========================
     ギャラリー
    / （変更なし）
  =/========================== */
 /*8/8/16 const galleryPoolRaw = collectGalleryPool(data)

  const galleryPool =
    galleryPoolRaw.length
      ? galleryPoolRaw
      : [standImage]

  const galleryClosed =
    pickRandom(
      galleryPool,
      Math.min(8, galleryPool.length),
    )

  const galleryOpen = galleryPool*/

  /* ===========================
     関連キャラ
  =========================== */
  const relationSlots = Array.from(
    { length: 15 },
    (_, i) => {
      const n = String(i + 1).padStart(2, '0')

      return {
        label: read(data, `related_h_${n}`),
        subLabel: read(data, `related_y_${n}`),
        hrefKey: read(data, `related_id_${n}`),
        colorKey: read(data, `related_color_${n}`),
      }
    },
  ).filter((slot) => slot.label)

const relationCards: RelatedCard[] = fillRelatedCards(
  pickRandom(relationSlots, 5).map((slot) => ({
    label: slot.label,
    subLabel: slot.subLabel || undefined,
    href: slot.hrefKey ? `/characters/${slot.hrefKey}` : null,
    color: slot.colorKey || colorH,
  })),
  colorH,
)

  return (
    <CharacterPageClient
      character={data}
      ids0Row={ids0Row}
      color={color}
      colorV={colorV}
      colorH={colorH}
      standImage={standImage}
      symbolImage={symbolImage}
      deathImage={deathImage}
      raceImage={raceImage}
      relationCards={relationCards}
/*TASITA*/
      gallery={gallery ?? []}
      suggestedAlias={suggestedAlias}
/*TASITA*/
    />
  )
}
