// app/characters/[slug]/CharacterPageClient.tsx
/*見れてたら「にゃんこだいすき」って言ってね*/
'use client' // Next.jsのClient Componentとして実行

// Next.jsのページ遷移用コンポーネント
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

// Reactフックと型定義
import {
  useEffect, // マウント時や値変更時の処理
  useMemo, // 計算結果をキャッシュ
  useRef, // DOMや値を保持
  useState, // 状態管理
  type CSSProperties, // style属性用の型
  type ReactNode, // JSX要素の型
} from 'react'
import { createPortal } from 'react-dom'
import { toAssetUrl } from '@/lib/assetPath'
import { supabase as commentSupabase } from '@/lib/supabaseClient'
// Supabaseから取得した1行分のデータ
type Row = Record<string, unknown>

/*tasita*/type GalleryRow = {
  url: string | null
  urls: string | null
  type: string | number | null
  look: string | number | null
  alias: string | null
  [key: `ensemble${number}`]: string | null
}/*tasita*/

type RelatedCard = {
  label: string
  hoverLabel?: string
  subLabel?: string
  href?: string | null
  color?: string
}

// 吹き出し用セリフ
type Speech = {
  key: string  // セリフの種類
  text: string // セリフ本文
}

type DialogueTab =
  | 'daily'
  | 'room'
  | 'quest'
  | 'battle'
  | 'battle_in_progress'
  | 'other'

const INITIAL_OPEN_PANELS = {
  basic: true,
  status: true,
  statusMore: false,
  gallery: true,
  galleryMore: false,
  tags: true,
  conditions: true,
  dialogue: true,
  backTimeline: false,
  likesMore: false,
}

const DIALOGUE_GROUPS: ReadonlyArray<{
  key: DialogueTab
  label: string
  fields: readonly string[]
}> = [
  {
    key: 'daily',
    label: '日常',
    fields: ['welcome_line', 'idle_line', 'talk_1', 'talk_2', 'talk_3', 'favorites', 'hates', 'likes_people', 'dislikes_people'],
  },
  {
    key: 'room',
    label: '部屋',
    fields: ['call_response', 'invite_fav', 'invite_neutral', 'invite_disliked', 'tap', 'tap_spam', 'idle_30s'],
  },
  {
    key: 'quest',
    label: '依頼',
    fields: ['quest_accepted_1', 'quest_accepted_2', 'quest_complete_1', 'quest_complete_2', 'quest_failed'],
  },
  {
    key: 'battle',
    label: '戦闘',
    fields: [
      'leader_line',
      'member_good',
      'member_neutral',
      'member_bad',
      'departure',
      'enemy_spotted_1',
      'enemy_spotted_2',
      'boss_encounter',
      'perfect_victory',
      'light_damage',
      'moderate_damage',
      'close_victory',
      'retreat',
      'special_victory',
    ],
  },
  {
    key: 'battle_in_progress',
    label: '戦闘中',
    fields: [
      'attack_1',
      'attack_2',
      'attack_3',
      'tap_voice_1',
      'tap_voice_2',
      'tap_voice_3',
      'free_talk_1',
      'free_talk_2',
      'free_talk_3',
      'dodge_1',
      'dodge_2',
      'injured_1',
      'injured_2',
      'injured_3',
      'heavy_hit',
      'critical_hit',
      'retreat_1',
      'retreat_2',
      'revive_1',
      'revive_2',
      'ally_down_leader',
      'ally_down_1',
      'ally_down_2',
      'solo_line',
      'healed_line',
      'defeated',
      'buff_1',
      'buff_2',
      'debuff_1',
      'debuff_2',
      'skill_1',
      'skill_2',
      'skill_3',
      'ultimate_charge_alt',
      'ultimate_charge',
      'ultimate_1',
      'ultimate_2',
      'ultimate_3',
    ],
  },
  {
    key: 'other',
    label: 'その他',
    fields: [
      'morning_line',
      'noon_line',
      'evening_line',
      'night_line',
      'spring_line_1',
      'spring_line_2',
      'spring_line_3',
      'summer_line_1',
      'summer_line_2',
      'summer_line_3',
      'autumn_line_1',
      'autumn_line_2',
      'autumn_line_3',
      'winter_line_1',
      'winter_line_2',
      'winter_line_3',
      'who_are_you',
      'first_encounter',
      'happy_birthday',
    ],
  },
]

const DIALOGUE_FALLBACK_LABELS: Record<string, string> = {
  leader_line: '隊長',
  member_good: '組員(良)',
  member_neutral: '組員(普)',
  member_bad: '組員(悪)',
  departure: '出発',
  enemy_spotted_1: '見敵1',
  enemy_spotted_2: '見敵2',
  boss_encounter: 'ボス',
  tap_voice_1: 'タップ1',
  tap_voice_2: 'タップ2',
  tap_voice_3: 'タップ3',
  free_talk_1: '自由1',
  free_talk_2: '自由2',
  free_talk_3: '自由3',
  dodge_1: '回避1',
  dodge_2: '回避2',
  injured_1: '怪我1',
  injured_2: '怪我2',
  injured_3: '怪我3',
  heavy_hit: '大ダメ',
  critical_hit: '会心',
  retreat_1: '撤退1',
  retreat_2: '撤退2',
  revive_1: '蘇生1',
  revive_2: '蘇生2',
  ally_down_leader: '味方戦闘不能(隊長)',
  ally_down_1: '味方戦闘不能1',
  ally_down_2: '味方戦闘不能2',
  solo_line: '単騎',
  healed_line: '回復',
  defeated: '戦闘不能',
  buff_1: 'バフ1',
  buff_2: 'バフ2',
  debuff_1: 'デバフ1',
  debuff_2: 'デバフ2',
  skill_1: 'スキル1',
  skill_2: 'スキル2',
  skill_3: 'スキル3',
  ultimate_charge_alt: 'ウルト蓄積1',
  ultimate_charge: 'ウルト蓄積',
  perfect_victory: '完全勝利',
  light_damage: '損害軽微',
  moderate_damage: '損害中',
  close_victory: '辛勝',
  retreat: '撤退',
  special_victory: '特殊勝利',
}


const TITLE_LOGO =
'/title3.png'
const NAME_CHANGER =
'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/name_changer2.svg'
const PRIVATE_BUTTON =
'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/prv_button.svg'
const RELATED_BALLOON = '/hukidashi.PNG'
const KOBANASHI =
'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/kobanashi2.svg'
const SHOWMORE_UP = '/showmore_upper.png'
const SHOWMORE_DOWN = '/showmore_downer.png'
const SHOWMORE = '/showmore.svg'
const PAGE_UP =
'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/pageup.svg'
const ZODIAC_IMAGES: Record<string, string> = {
  '♈': '/aries.svg',
  '♉': '/taurus.svg',
  '♊': '/gemini.svg',
  '♋': '/cancer.svg',
  '♌': '/leo.svg',
  '♍': '/virgo.svg',
  '♎': '/libra.svg',
  '♏': '/scorpio.svg',
  '♐': '/sagittarius.svg',
  '♑': '/capricorn.svg',
  '♒': '/aquarius.svg',
  '♓': '/pisces.svg',
}

  /**
 * シート値を安全に取得
 * null
 * undefined
 * "-"
 * "－"
 * ""
 * は空文字として扱う
 */
function read(row: Row | null | undefined, key: string) {
  const value = row?.[key]
  if (value === null || value === undefined) return ''
  const text = String(value).trim()
  if (text === '' || text === '-' || text === '－' || text === 'ー' || text.toUpperCase() === 'NULL') return ''
  return text
}
/** 値が存在するか判定 */
function exists(value: unknown) {
  return read({ v: value } as Row, 'v') !== ''
}
/*配列からランダムで1件取得*/
function randomPick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)]
}
/**
 * 数値を min～max に制限
 *
 * 例:
 * clamp(150,0,100) → 100
 * clamp(-5,0,100) → 0
 */
function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}
/*複数候補の中から最初に存在する文字列を返す*/
function firstText(row: Row, keys: string[]) {
  for (const key of keys) {
    const value = read(row, key)
    if (value) return value
  }
  return ''
}
function buildOriginHref(origin: string) {
  return `/characters/${origin}`
}

function MaskIcon({
  id,
  src,
  className = '',
  style,
  ariaLabel,
}: {
  src: string
  id?: string
  className?: string
  style?: CSSProperties
  ariaLabel?: string
}) {
  return (
    <span
      id={id}
      aria-hidden={!ariaLabel}
      aria-label={ariaLabel}
      className={className}
      style={{
        display: 'inline-block',
        flexShrink: 0,
        backgroundColor: 'currentColor',
        WebkitMaskImage: `url("${src}")`,
        maskImage: `url("${src}")`,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        ...style,
      }}
    />
  )
}

function ClickableDiv({
  onClick,
  className = '',
  children,
  ariaLabel,
  style,
  id,
}: {
  onClick: () => void
  className?: string
  children: ReactNode
  ariaLabel?: string
  style?: React.CSSProperties
  id?: string
}) {
  return (
    <button
      type="button"
      id={id}
      aria-label={ariaLabel}
      className={className}
      style={{
        margin: 0,
        padding: 0,
        border: 0,
        background: 'transparent',
        ...style,
      }}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
// ボタン押下で内容の表示/非表示を切り替える
function SectionToggle({
  label,
  icon = '◀',
  side = 'left',
  open,
  onToggle,
  children,
  allowOverflow = false,
  toggleBehind = false,
  hasContent = true,
}: {
  label?: string
  icon?: string
  side?: 'left' | 'right'
  open: boolean
  onToggle: () => void
  children: ReactNode
  allowOverflow?: boolean
  toggleBehind?: boolean
  hasContent?: boolean
}) {
  const isOpen = hasContent && open
    return (
    <section
      className="grid gap-2"
style={{
  width: '100%',
  color: 'var(--fg)',
  marginTop: '0px',
  marginBottom: '22px',
}}
    >

<div
  style={{
    position: 'relative',
    width: '100%',
    height: '1.5em',
    flexShrink: 0,
    zIndex: 9999,
  }}
>
  <div
    className={[
      'flex items-center gap-2 py-0',
      side === 'left' ? 'justify-start' : 'justify-end',
    ].join(' ')}
    style={{
      color: 'var(--fg)',
      width: 'fit-content',
      position: 'absolute',
      top: 0,
      left: side === 'left' ? 0 : 'auto',
      right: side === 'right' ? 0 : 'auto',
      zIndex: 9999,
    }}
  >
    {side === 'left' ? (
      <>
{hasContent && (
  <ClickableDiv
    onClick={onToggle}
    ariaLabel={isOpen ? 'セクションを閉じる' : 'セクションを開く'}
    style={{
      width: '1.15em',
      height: '1.15em',
      display: 'grid',
      placeItems: 'center',
      background: 'transparent',
      border: 0,
      position: 'relative',
      zIndex: 10000,
      cursor: 'pointer',
    }}
  >
    <span
      aria-hidden="true"
      style={{
        display: 'block',
        width: '1.15em',
        height: '1.15em',
        backgroundColor: 'var(--fg)',
        WebkitMaskImage: "url('/triangle.png')",
        maskImage: "url('/triangle.png')",
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        transition: 'transform 300ms ease',
        transform: isOpen
          ? 'translateX(0) scaleX(-1)'
          : 'translateX(-0.2em)',
      }}
    />
  </ClickableDiv>
)}
        {label ? (
          <span className="tracking-[0.08em]">{label}</span>
        ) : null}
      </>
    ) : (
      <>
        {label ? (
          <span className="tracking-[0.08em]">{label}</span>
        ) : null}

{hasContent && (
  <ClickableDiv
    onClick={onToggle}
    ariaLabel={isOpen ? 'セクションを閉じる' : 'セクションを開く'}
    style={{
      width: '1.15em',
      height: '1.15em',
      display: 'grid',
      placeItems: 'center',
      background: 'transparent',
      border: 0,
      position: 'relative',
      zIndex: 10000,
      cursor: 'pointer',
    }}
  >
    <span
      aria-hidden="true"
      style={{
        display: 'block',
        width: '1.15em',
        height: '1.15em',
        backgroundColor: 'var(--fg)',
        WebkitMaskImage: "url('/triangle.png')",
        maskImage: "url('/triangle.png')",
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        transition: 'transform 300ms ease',
        transform: isOpen
          ? 'translateX(0)'
          : 'translateX(0.2em) scaleX(-1)',
      }}
    />
  </ClickableDiv>
)}
      </>
    )}
  </div>
</div>

      <div
        className="grid overflow-hidden"
        style={{
          gridTemplateRows: isOpen ? '1fr' : '0fr',
          opacity: isOpen ? 1 : 0,
transform: 'translateX(0)',
transition: 'grid-template-rows 500ms ease-out, opacity 350ms ease-out',
          position: 'relative',
          zIndex: 1,
          overflow: isOpen && allowOverflow ? 'visible' : 'hidden',
        }}
      >
        
        <div
          className="min-h-0"
          style={{ overflow: isOpen && allowOverflow ? 'visible' : 'hidden' }}
        >
          <div className="grid gap-2">
            {children}
          </div>
          
        </div>
      </div>
         {!isOpen && <div style={{ height: '8vh' }} />}
    </section>
  )
}

function ShowMoreToggle({
  open,
  onToggle,
  className = '',
  align = 'end',
}: {
  open: boolean
  onToggle: () => void
  className?: string
  align?: 'start' | 'end' | 'center'
}) {
  if (open) return null

  return (
    <ClickableDiv
      onClick={onToggle}
      className={[
        'flex items-center gap-2 text-sm font-bold',
        align === 'end'
          ? 'ml-auto justify-end'
          : align === 'center'
            ? 'mx-auto justify-center'
            : 'justify-start',
        className,
      ].join(' ')}
      ariaLabel="もっと見る"
    >
      <MaskIcon
        src={SHOWMORE}
        style={{ width: 113, height: 18, color: 'currentColor' }}
      />
    </ClickableDiv>
  )
}

function NameSwap({
  alias,
  tempSurname,
  givenName,
  tempSurnamePhonetic,
  givenNamePhonetic,
  sex,
  symbolImage,
  swapped,
  onNameChangerClick,
  showNameChanger,
  showSex,
  onSymbolClick,
  suggestedAlias,
  origin = '',
    aliasOrigin = '',
  nameOrigin = '',
  underlineUnits = 10,
}: {
  alias: string
  tempSurname: string
  givenName: string
  tempSurnamePhonetic: string
  givenNamePhonetic: string
  sex: string
  symbolImage: string
  swapped: boolean
  onNameChangerClick?: () => void
  showNameChanger: boolean
  showSex: boolean
  onSymbolClick?: () => void
  suggestedAlias: string
  origin?: string
    aliasOrigin?: string
  nameOrigin?: string
  underlineUnits?: 10 | 11
}) {
  const displayAlias = alias.replace(/\s+[2-6]$/, '')
  const displaySuggestedAlias = suggestedAlias.replace(/_[1-6]$/, '')

  const [nameAnimationPhase, setNameAnimationPhase] = useState<
    'idle' | 'start' | 'end'
  >('idle')
  const [nameChangerClick, setNameChangerClick] = useState(0)
  const [incomingIsTempName, setIncomingIsTempName] = useState(!swapped)

  const previousSwappedRef = useRef(swapped)
  const nameChangeRequestedRef = useRef(false)
  const animationFrameRef = useRef<number | null>(null)
  const transitionFrameRef = useRef<number | null>(null)
  const animationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const underlineRef = useRef<HTMLDivElement | null>(null)
  const suggestedAliasRef = useRef<HTMLSpanElement | null>(null)
  const [suggestedAliasLeft, setSuggestedAliasLeft] = useState('65%')

  // 名前とルビの実際の表示幅を測定する
  const surnameNameMeasureRef = useRef<HTMLSpanElement | null>(null)
  const surnameRubyMeasureRef = useRef<HTMLSpanElement | null>(null)
  const givenNameMeasureRef = useRef<HTMLSpanElement | null>(null)
  const givenRubyMeasureRef = useRef<HTMLSpanElement | null>(null)

  const [surnameColumnWidth, setSurnameColumnWidth] = useState(0)
  const [givenColumnWidth, setGivenColumnWidth] = useState(0)

  const animationDuration = 1000
  const animationEasing = 'cubic-bezier(.22,.75,.18,1)'

  useEffect(() => {
    const changed = swapped !== previousSwappedRef.current
    previousSwappedRef.current = swapped

    if (!changed) return

    if (!nameChangeRequestedRef.current) {
      setNameAnimationPhase('idle')

      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current)
        animationTimerRef.current = null
      }

      if (transitionFrameRef.current !== null) {
        cancelAnimationFrame(transitionFrameRef.current)
        transitionFrameRef.current = null
      }

      return
    }

    nameChangeRequestedRef.current = false

    if (animationTimerRef.current) {
      clearTimeout(animationTimerRef.current)
    }

    if (transitionFrameRef.current !== null) {
      cancelAnimationFrame(transitionFrameRef.current)
    }

    transitionFrameRef.current = requestAnimationFrame(() => {
      transitionFrameRef.current = null
      setNameAnimationPhase('end')
    })

    animationTimerRef.current = setTimeout(() => {
      setNameAnimationPhase('idle')
      animationTimerRef.current = null
    }, animationDuration)
  }, [swapped])

  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current)
      }

      if (transitionFrameRef.current !== null) {
        cancelAnimationFrame(transitionFrameRef.current)
      }

      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current)
      }
    }
  }, [])

  // 名前とルビの幅を測り、広いほうを共通幅にする
  useEffect(() => {
    const updateColumnWidths = () => {
      const surnameNameWidth =
        surnameNameMeasureRef.current?.getBoundingClientRect().width ?? 0
      const surnameRubyWidth =
        surnameRubyMeasureRef.current?.getBoundingClientRect().width ?? 0
      const givenNameWidth =
        givenNameMeasureRef.current?.getBoundingClientRect().width ?? 0
      const givenRubyWidth =
        givenRubyMeasureRef.current?.getBoundingClientRect().width ?? 0

      setSurnameColumnWidth(Math.max(surnameNameWidth, surnameRubyWidth))
      setGivenColumnWidth(Math.max(givenNameWidth, givenRubyWidth))
    }

    updateColumnWidths()

    const observer = new ResizeObserver(updateColumnWidths)

    const elements = [
      surnameNameMeasureRef.current,
      surnameRubyMeasureRef.current,
      givenNameMeasureRef.current,
      givenRubyMeasureRef.current,
    ]

    elements.forEach((element) => {
      if (element) observer.observe(element)
    })

    document.fonts?.ready.then(updateColumnWidths)

    return () => observer.disconnect()
  }, [
    tempSurname,
    givenName,
    alias,
    tempSurnamePhonetic,
    givenNamePhonetic,
    swapped,
  ])

  // suggestedAlias の位置調整
  useEffect(() => {
    const updatePosition = () => {
      const underline = underlineRef.current
      const text = suggestedAliasRef.current

      if (!underline || !text) return

      const underlineWidth = underline.getBoundingClientRect().width
      const textWidth = text.getBoundingClientRect().width

      const startPosition = underlineWidth * 0.65
      const rightLimit = underlineWidth - 5

      setSuggestedAliasLeft(
        `${Math.max(0, Math.min(startPosition, rightLimit - textWidth))}px`
      )
    }

    updatePosition()

    const observer = new ResizeObserver(updatePosition)

    if (underlineRef.current) {
      observer.observe(underlineRef.current)
    }

    if (suggestedAliasRef.current) {
      observer.observe(suggestedAliasRef.current)
    }

    return () => observer.disconnect()
  }, [displaySuggestedAlias, underlineUnits])

  const hasTempSurname = Boolean(tempSurname)
  const hasGivenName = Boolean(givenName)

const tempSurnameDisplay = origin ? (
  <Link
    href={buildOriginHref(origin)}
    style={{
      color: 'inherit',
      textUnderlineOffset: '0.12em',
      pointerEvents: 'auto',
      position: 'relative',
      zIndex: 3,
    }}
    onClick={(event) => {
      event.stopPropagation()
    }}
  >
    {tempSurname}
  </Link>
) : (
  tempSurname
)

const surnameAndAlias = hasTempSurname && !hasGivenName
  const givenNameOnly = !hasTempSurname && hasGivenName
  const fullTempName = hasTempSurname && hasGivenName
  const aliasOnlyBack = !hasTempSurname && !hasGivenName

  const nameFontSize = 'clamp(30px, 5.5vw, 40px)'
  const nameViewportHeight = 'clamp(33px, 6.05vw, 44px)'

  const rubyHeight = '0.8em'
  const rubyNameGap = '0.1em'
  const nameSetHeight =
    `calc(${rubyHeight} + ${rubyNameGap} + ${nameViewportHeight})`

  // 両方向で共通の移動距離
  const nameScrollDistance = '3.3em'

  // あだ名 → 名前
  const aliasToNameStart = `translateY(-${nameScrollDistance})`
  const aliasToNameEnd = 'translateY(0)'

  // 名前 → あだ名
  const nameToAliasStart = `translateY(-${nameScrollDistance})`
  const nameToAliasEnd = 'translateY(0)'

  const outgoingEnd = `translateY(${nameScrollDistance})`

  const tempNameTransform =
    nameAnimationPhase === 'idle'
      ? swapped
        ? 'translateY(0)'
        : `translateY(${nameScrollDistance})`
      : incomingIsTempName
        ? nameAnimationPhase === 'end'
          ? aliasToNameEnd
          : aliasToNameStart
        : nameAnimationPhase === 'end'
          ? outgoingEnd
          : 'translateY(0)'

  const aliasTransform =
    nameAnimationPhase === 'idle'
      ? swapped
        ? `translateY(${nameScrollDistance})`
        : 'translateY(0)'
      : incomingIsTempName
        ? nameAnimationPhase === 'end'
          ? outgoingEnd
          : 'translateY(0)'
        : nameAnimationPhase === 'end'
          ? nameToAliasEnd
          : nameToAliasStart

  const nameTransition =
    nameAnimationPhase === 'end'
      ? `transform ${animationDuration}ms ${animationEasing}`
      : 'none'

        // 由来表示も、あだ名と同じ移動・アニメーションにする
  const displayedOrigin = showNameChanger
    ? (hasTempSurname ? aliasOrigin : '')
    : nameOrigin

  const originTransform = showNameChanger
    ? aliasTransform
    : 'translateY(0)'

  const originTransition = showNameChanger
    ? nameTransition
    : 'none'

  // 名前とルビで共通の幅を使用する
  const nameBoxStyle = (width: number) => ({
    width: width > 0 ? `${width}px` : 'max-content',
    flex: `0 0 ${width > 0 ? `${width}px` : 'auto'}`,
    textAlign: 'center' as const,
    fontSize: nameFontSize,
    fontWeight: 900,
    lineHeight: 1,
    whiteSpace: 'nowrap' as const,
  })

  const rubyBoxStyle = (width: number) => ({
    width: width > 0 ? `${width}px` : 'max-content',
    flex: `0 0 ${width > 0 ? `${width}px` : 'auto'}`,
    position: 'relative' as const,
    fontSize: nameFontSize,
    lineHeight: 1,
    whiteSpace: 'nowrap' as const,
    textAlign: 'center' as const,
  })

  const rubyTextStyle = (alignment: 'right' | 'left') => ({
    display: 'inline-block',
    width: 'max-content',
    boxSizing: 'border-box' as const,
    textAlign: alignment,
    fontSize: '0.72em',
    lineHeight: 1,
    whiteSpace: 'nowrap' as const,
  })

  // 仮の名前のルビ
  const tempRubyContent = fullTempName ? (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '0.4em',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      <div style={rubyBoxStyle(surnameColumnWidth)}>
        <span
          ref={surnameRubyMeasureRef}
          style={rubyTextStyle('right')}
        >
          {tempSurnamePhonetic || '\u00A0'}
        </span>
      </div>

      <div style={rubyBoxStyle(givenColumnWidth)}>
        <span
          ref={givenRubyMeasureRef}
          style={rubyTextStyle('left')}
        >
          {givenNamePhonetic || '\u00A0'}
        </span>
      </div>
    </div>
  ) : givenNameOnly ? (
    <div
      style={{
        width: '100%',
        textAlign: 'center',
        fontSize: '0.72em',
        lineHeight: 1,
        overflow: 'hidden',
      }}
    >
      {givenNamePhonetic || '\u00A0'}
    </div>
  ) : surnameAndAlias ? (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
        gap: '0.4em',
        overflow: 'hidden',
      }}
    >
      <div style={rubyBoxStyle(surnameColumnWidth)}>
        <span
          ref={surnameRubyMeasureRef}
          style={rubyTextStyle('right')}
        >
          {tempSurnamePhonetic || '\u00A0'}
        </span>
      </div>

      <div style={rubyBoxStyle(givenColumnWidth)} />
    </div>
  ) : null

  // 仮の名前
  const tempNameContent = fullTempName ? (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        gap: '0.4em',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      <div style={nameBoxStyle(surnameColumnWidth)}>
        <span
          ref={surnameNameMeasureRef}
          style={{
            display: 'inline-block',
            width: 'max-content',
            whiteSpace: 'nowrap',
          }}
        >
          {tempSurnameDisplay}
        </span>
      </div>

      <div style={nameBoxStyle(givenColumnWidth)}>
        <span
          ref={givenNameMeasureRef}
          style={{
            display: 'inline-block',
            width: 'max-content',
            whiteSpace: 'nowrap',
          }}
        >
          {givenName}
        </span>
      </div>
    </div>
  ) : surnameAndAlias ? (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        gap: '0.4em',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      <div style={nameBoxStyle(surnameColumnWidth)}>
        <span
          ref={surnameNameMeasureRef}
          style={{
            display: 'inline-block',
            width: 'max-content',
            whiteSpace: 'nowrap',
          }}
        >
          {tempSurnameDisplay}
        </span>
      </div>

      <div style={nameBoxStyle(givenColumnWidth)}>
        <span
          ref={givenNameMeasureRef}
          style={{
            display: 'inline-block',
            width: 'max-content',
            whiteSpace: 'nowrap',
          }}
        >
{displayAlias}
        </span>
      </div>
    </div>
  ) : aliasOnlyBack ? (
    <div
      style={{
        width: '100%',
        textAlign: 'center',
        fontSize: nameFontSize,
        fontWeight: 900,
        lineHeight: 1,
        overflow: 'hidden',
      }}
    >
{displayAlias}
    </div>
  ) : (
    <div
      style={{
        width: '100%',
        textAlign: 'center',
        fontSize: nameFontSize,
        fontWeight: 900,
        lineHeight: 1,
        overflow: 'hidden',
      }}
    >
{givenName || displayAlias}
    </div>
  )

  return (
    <div
      style={{
        position: 'relative',
        width: 'calc(100% + 3vw)',
        boxSizing: 'border-box',
        paddingLeft: '18px',
        paddingRight: '18px',
        minHeight: '4.8em',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 4.5em',
          columnGap: 0,
          alignItems: 'center',
          width: '100%',
minHeight: '4.8em',
        }}
      >
        {/* 名前・下線の領域 */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '4.8em',
            minWidth: 0,
          }}
        >
          {/* 名前表示領域 */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '4.8em',
              overflow: 'hidden',
              perspective: '700px',
            }}
          >
            {showNameChanger && hasTempSurname && onNameChangerClick ? (
              <ClickableDiv
                key={nameChangerClick}
                onClick={() => {
                  nameChangeRequestedRef.current = true
                  setIncomingIsTempName(!swapped)
                  setNameChangerClick((count) => count + 1)

                  if (animationFrameRef.current !== null) {
                    cancelAnimationFrame(animationFrameRef.current)
                  }

                  if (transitionFrameRef.current !== null) {
                    cancelAnimationFrame(transitionFrameRef.current)
                    transitionFrameRef.current = null
                  }

                  if (animationTimerRef.current) {
                    clearTimeout(animationTimerRef.current)
                    animationTimerRef.current = null
                  }

                  setNameAnimationPhase('start')

                  animationFrameRef.current = requestAnimationFrame(() => {
                    animationFrameRef.current = null
                    onNameChangerClick()
                  })

                  animationTimerRef.current = setTimeout(() => {
                    setNameAnimationPhase('idle')
                    animationTimerRef.current = null
                  }, animationDuration)
                }}
                ariaLabel="名前切り替え"
                style={{
                  position: 'absolute',
                  top: '1.4em',
                  left: 0,
                  zIndex: 2,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  animation:
                    nameChangerClick > 0
                      ? 'nameChangerSpin 1000ms linear both'
                      : 'none',
                }}
              >
                <MaskIcon
                  src={NAME_CHANGER}
                  style={{
                    width: '2em',
                    height: '2em',
                    color: 'var(--fg)',
                  }}
                />
              </ClickableDiv>
            ) : null}

            {/* 名前・ルビ・あだ名の移動領域 */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                overflow: 'hidden',
                pointerEvents: 'none',
              }}
            >
              {/* 名前＋ルビ */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: '0.45em',
                  height: nameSetHeight,
                  fontSize: nameFontSize,
                  overflow: 'hidden',
                  transform: tempNameTransform,
                  transition: nameTransition,
                }}
              >
                {/* ルビ */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 0,
                    height: rubyHeight,
                    overflow: 'hidden',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      width: '100%',
                      fontSize: nameFontSize,
                      overflow: 'hidden',
                    }}
                  >
                    {tempRubyContent}
                  </div>
                </div>

                {/* 名前 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: `calc(${rubyHeight} + ${rubyNameGap})`,
                    height: nameViewportHeight,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                  }}
                >
                  {tempNameContent}
                </div>
              </div>

              {/* あだ名 */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: '0.45em',
                  height: nameViewportHeight,
                  fontSize: nameFontSize,
                  overflow: 'hidden',
                  transform: aliasTransform,
                  transition: nameTransition,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    fontSize: nameFontSize,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      fontSize: nameFontSize,
                      fontWeight: 900,
                      lineHeight: 1,
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                      overflow: 'hidden',
                    }}
                  >
{displayAlias}
                  </div>
                </div>
              </div>
            </div>

            {/* 名前の下線と suggested_alias */}
            <div
              ref={underlineRef}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: '0.72em',
                height: '0.2em',
                borderRadius: '999px',
                background: 'var(--fg)',
              }}
            >
              {suggestedAlias ? (
                <span
                  ref={suggestedAliasRef}
                  style={{
                    position: 'absolute',
                    left: suggestedAliasLeft,
                    right: 'auto',
                    bottom: '-0.38em',
                    fontFamily: 'Georgia, "Yu Mincho", serif',
                    fontSize: '0.94em',
                    fontWeight: 700,
                    fontStyle: 'italic',
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
color: 'var(--bg)',
WebkitTextStroke: '2px var(--fg)',
paintOrder: 'stroke fill',
                  }}
                >
{displaySuggestedAlias}
                </span>
              ) : null}
            </div>

            {/* 性別。名前・あだ名と同じ下端位置に配置 */}
            {showSex ? (
              <span
                style={{
                  position: 'absolute',
                  right: '3px',
                  bottom: '0.45em',
                  fontSize: nameFontSize,
                  fontWeight: 900,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                  paddingLeft: '0.2em',
                }}
              >
                {sex || '\u00A0'}
              </span>
            ) : null}
          </div>
        </div>

        {/* 右端のシンボルマーク */}
        <div
          style={{
            width: '4.5em',
            height: '4.8em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {symbolImage && onSymbolClick ? (
            <ClickableDiv
              onClick={() => {
                nameChangeRequestedRef.current = false
                setNameAnimationPhase('idle')

                if (animationFrameRef.current !== null) {
                  cancelAnimationFrame(animationFrameRef.current)
                  animationFrameRef.current = null
                }

                if (transitionFrameRef.current !== null) {
                  cancelAnimationFrame(transitionFrameRef.current)
                  transitionFrameRef.current = null
                }

                if (animationTimerRef.current) {
                  clearTimeout(animationTimerRef.current)
                  animationTimerRef.current = null
                }

                onSymbolClick()
              }}
              ariaLabel="表裏切り替え"
              style={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaskIcon
                src={symbolImage}
                ariaLabel="シンボル"
                style={{
                  width: '4.5em',
                  height: '4.5em',
                  color: 'var(--fg)',
                  pointerEvents: 'none',
                }}
              />
            </ClickableDiv>
          ) : null}
        </div>
      </div>
            {/* 下線直下の由来表示。名前・あだ名の枠とは独立 */}
      {displayedOrigin ? (
        <div
          style={{
            position: 'absolute',
            top: '4.08em',
            left: '18px',
            right: 'calc(4.5em + 18px)',
            height: '1.2em',
            overflow: 'hidden',
            textAlign: 'left',
            lineHeight: 1.2,
            pointerEvents: 'none',
            color: 'var(--fg)',
          }}
        >
          <div
            style={{
              width: '100%',
              fontSize: nameFontSize,
              fontWeight: 700,
              transform: originTransform,
              transition: originTransition,
            }}
          >
            <div
              style={{
                marginTop: '1px',
                fontSize: '0.4em',
                lineHeight: 1.2,
                overflowWrap: 'anywhere',
              }}
            >
              {displayedOrigin}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}


function ValueLine({
  label,
  value,
}: {
  label: string
  value?: string
}) {
  if (!value || !label) return null

  return (
    <div className="profile-row profile-row--auto-label">
      <div className="profile-row__label">
        {label}
      </div>

      <div className="profile-row__value">
        {value}
      </div>
    </div>
  )
}
type LineVariant =
  | 'slashbox'
  | 'underline'
  | 'blurrybox1'
  | 'blurrybox2'
  | 'blurrybox3'
  | 'blurrybox4'
  | 'familyBlurrybox2'
  | 'familyBlurrybox4'
  | 'likesDislikes'
  | 'reverse'
  | 'profile'
  | 'profileAuto'
  | 'backPair'
  | 'backRecognition'
  | 'backMotive'
  | 'backWide'
    | 'selfRatingBox'


function ProfileRowValue({
  value,
  wide = false,
  onMultiline,
  className = '',
}: {
  value: unknown
  wide?: boolean
  onMultiline?: (multiline: boolean) => void
  className?: string
}) {
    const valueRef = useRef<HTMLSpanElement>(null)
  const [multiline, setMultiline] = useState(false)

  useEffect(() => {
    const element = valueRef.current
    if (!element) return

    const checkLines = () => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const lineRects = Array.from(range.getClientRects()).filter(
        (rect) => rect.width > 0 && rect.height > 0
      )
      const next = lineRects.length > 1
      setMultiline(next)
      onMultiline?.(next)
    }

    checkLines()
    const observer = new ResizeObserver(checkLines)
    observer.observe(element)
    return () => observer.disconnect()
  }, [value, onMultiline])

  return (
    <span
      ref={valueRef}
className={[
  'profile-row__value',
  multiline ? 'profile-row__value--multiline' : '',
  wide ? 'profile-row__value--wide' : '',
  className,
].filter(Boolean).join(' ')}
    >
      {value as React.ReactNode}
    </span>
  )
}

function DbValueLine({
  field,
  character,
  ids0Row,
  variant = 'slashbox',
  showEmpty = false,
  onMultiline,
  labelOverride,
  valueOverride,
}: {
  field: string
  character: Row
  ids0Row: Row | null
  variant?: LineVariant
  showEmpty?: boolean
  onMultiline?: (multiline: boolean) => void
  labelOverride?: string
  valueOverride?: string
}) {
  const label = labelOverride ?? read(ids0Row, field)
  const value = valueOverride ?? read(character, field)

    if ((!value && !showEmpty) || !label) return null

  if (variant === 'underline') {
    return (
<div key={field} className="field-underline">
  <span>{label}</span>
  <span className="personality-line-value">
    <span>{value}</span>
  </span>
</div>
    )
  }

  if (variant === 'backWide') {
    return (
<div
  className="profile-row profile-row--back-auto profile-row--back-wide"
  style={{ width: '100%', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }}
>
  <span className="profile-row__label">{label}</span>
<ProfileRowValue value={value} wide onMultiline={onMultiline} />
</div>
    )
  }

  if (variant === 'profileAuto') {
    return (
  <div className="profile-row profile-row--back-auto">
  <span className="profile-row__label">{label}</span>
<ProfileRowValue value={value} onMultiline={onMultiline} />
</div>
    )
  }

  if (variant === 'profile') {
    return (
      <div className="profile-row">
        <span className="profile-row__label">{label}</span>
        <span className="profile-row__value">{value}</span>
      </div>
    )
  }

  if (variant === 'backPair') {
    return (
      <div className="back-pair">
        <span className="back-pair__label">{label}</span>
        <span className="back-pair__value">{value}</span>
      </div>
    )
  }

if (variant === 'backRecognition') {
  return (
   <div className="profile-row profile-row--back-auto profile-row--back-recognition profile-row--back-wide">
  <span className="profile-row__label">{label}</span>
<ProfileRowValue value={value} wide onMultiline={onMultiline} />
</div>
  )
}

if (variant === 'backMotive') {
  return (
    <div className="back-overlap-box back-overlap-box--backMotive">
      <span className="back-overlap-box__label">{label}</span>
      <span className="back-overlap-box__value">{value}</span>
    </div>
  )
}
if (variant === 'selfRatingBox') {
  return (
    <div className="self-rating-box">
      <span className="self-rating-label">{label}</span>
      <div className="self-rating-frame">
        <div className="self-rating-value">
          <ProfileRowValue value={value} />
        </div>
      </div>
    </div>
  )
}

if (variant === 'likesDislikes') {
  const reasonField =
    field === 'ideal_type'
      ? 'reason_like'
      : field === 'disliked_type'
        ? 'reason_dislike'
        : null

  const reasonValue = reasonField ? read(character, reasonField) : null

  return (
    <div
      className={`likes-dislikes-box ${
        reasonField ? 'likes-dislikes-box--type' : ''
      }`}
    >
      <span className="likes-dislikes-label">{label}</span>

      <div
        className={`likes-dislikes-content ${
          reasonField ? 'likes-dislikes-content--type' : ''
        }`}
      >
        <ProfileRowValue
          value={value}
          className="likes-dislikes-value"
        />

        {reasonValue ? (
          <div className="likes-dislikes-reason">
            {reasonValue}
          </div>
        ) : null}
      </div>
    </div>
  )
}

  if (
    variant === 'familyBlurrybox2' ||
    variant === 'familyBlurrybox4'
  ) {
    const boxVariant =
      variant === 'familyBlurrybox2' ? 'blurrybox2' : 'blurrybox4'

    return (
      <div className={`field-${boxVariant}`}>
        <span className="field-label">{label}</span>
        <ProfileRowValue
          value={value}
          className="family-field-value"
        />
      </div>
    )
  }

  return (
    <div className={`field-${variant}`}>
      <span className="field-label">{label}</span>
      <span className="field-value">{value}</span>
    </div>
  )
}


type BackProfileField = {
  field: string
}

function BackProfileDynamic({
  character,
  ids0Row,
  showHide,
  hiddenWhenShowHideZero,
}: {
  character: Row
  ids0Row: Row | null
  showHide: string
  hiddenWhenShowHideZero: Set<string>
}) {
  const [wideFields, setWideFields] = useState<string[]>([])
  const [fourthRowMultiline, setFourthRowMultiline] = useState<Record<string, boolean>>({})
const [laterRows, setLaterRows] = useState<BackProfileField[][]>([])
const [laterWidths, setLaterWidths] = useState<Record<string, number>>({})
const [laterSingleHalfFields, setLaterSingleHalfFields] = useState<string[]>([])

const rightRef = useRef<HTMLDivElement | null>(null)
const measureRootRef = useRef<HTMLDivElement | null>(null)
const measureRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const motiveVisible =
    !(showHide === '0' && hiddenWhenShowHideZero.has('motive')) &&
    Boolean(read(character, 'motive')) &&
    Boolean(read(ids0Row, 'motive'))

  const additionalFields: BackProfileField[] = [
    { field: 'color' },
    { field: 'archetype' },
    { field: 'sync_detail' },
    { field: 'faction1' },
    { field: 'core_elements' },
    { field: 'outfit' },
  ]

  const fields: BackProfileField[] = [
    { field: 'age_at_death' },
    { field: 'element_affinity' },
    { field: 'awareness_of_death' },
    { field: 'mood' },
    { field: 'scars' },
    { field: 'intent' },
    { field: 'premeditation' },
    { field: 'killer' },
    { field: 'cause_of_death' },
    { field: 'weapon_used' },
    { field: 'reason' },
    ...(!motiveVisible ? additionalFields : []),
  ]

  const motiveAdditionalFields = motiveVisible
    ? additionalFields.filter(({ field }) =>
        !(showHide === '0' && hiddenWhenShowHideZero.has(field)) &&
        Boolean(read(character, field)) &&
        Boolean(read(ids0Row, field))
      )
    : []

  const motiveAdditionalRows = Array.from(
    { length: Math.ceil(motiveAdditionalFields.length / 3) },
    (_, index) => motiveAdditionalFields.slice(index * 3, index * 3 + 3)
  )

  const visibleFields = fields.filter(({ field }) =>
    !(showHide === '0' && hiddenWhenShowHideZero.has(field)) &&
    Boolean(read(character, field)) &&
    Boolean(read(ids0Row, field))
  )

  const valueSignature = visibleFields
    .map(({ field }) => `${field}:${String(read(character, field))}`)
    .join('|')


// 項目箱の自然幅と、種族右側のマージンを除いた幅を比較する
useEffect(() => {
  const measureRoot = measureRootRef.current
  const right = rightRef.current

  if (!measureRoot || !right) return

  const updateWideFields = () => {
    // clientWidth はマージンを含まない
    const availableWidth = right.clientWidth
    if (!availableWidth) return

    const halfWidth = availableWidth * 0.5

    const nextWideFields = visibleFields
      .filter(({ field }) => {
        const element = measureRefs.current[field]
        if (!element) return false

        const naturalWidth = element.getBoundingClientRect().width

        return naturalWidth > halfWidth
      })
      .map(({ field }) => field)

    setWideFields((previous) =>
      previous.join('|') === nextWideFields.join('|')
        ? previous
        : nextWideFields
    )
  }

  updateWideFields()

  const observer = new ResizeObserver(updateWideFields)
  observer.observe(right)

  document.fonts?.ready.then(updateWideFields)

  return () => observer.disconnect()
}, [valueSignature])

// 2幅項目を含めて、種族の右側に順番どおり配置する
const topFields: BackProfileField[] = []
const remainingFields: BackProfileField[] = []

// まず自然幅で1マス・2マスを決め、最大4段分の仮配置を作る
const candidateFields: {
  item: BackProfileField
  startCell: number
  span: number
}[] = []

let candidateUsedCells = 0
let candidateOverflowStarted = false

visibleFields.forEach((item) => {
  const span = wideFields.includes(item.field) ? 2 : 1

  const startCell =
    span === 2 && candidateUsedCells % 2 === 1
      ? candidateUsedCells + 1
      : candidateUsedCells

  if (
    !candidateOverflowStarted &&
    startCell + span <= 8
  ) {
    candidateFields.push({ item, startCell, span })
    candidateUsedCells = startCell + span
  } else {
    candidateOverflowStarted = true
  }
})

// 1〜3段目に実際の改行項目があれば、種族右側は3段まで
const hasMultilineInFirstThreeRows = candidateFields.some(
  ({ item, startCell }) =>
    startCell < 6 &&
    fourthRowMultiline[item.field] === true
)

const maxCells = hasMultilineInFirstThreeRows ? 6 : 8

// 仮配置を確定する
let overflowStarted = false

candidateFields.forEach(({ item, startCell, span }) => {
  // 4段目の2マス項目は、実際に改行した場合だけ種族下へ送る
  const fourthRowWrapped =
    startCell >= 6 &&
    span === 2 &&
    fourthRowMultiline[item.field] === true

  if (
    !overflowStarted &&
    startCell + span <= maxCells &&
    !fourthRowWrapped
  ) {
    topFields.push(item)
  } else {
    overflowStarted = true
    remainingFields.push(item)
  }
})

// 8マスの仮配置にも入らなかった項目を種族下へ送る
let skippedCandidateCount = candidateFields.length

visibleFields.slice(skippedCandidateCount).forEach((item) => {
  remainingFields.push(item)
})

const remainingSignature = remainingFields
  .map(({ field }) => field)
  .join('|')

const renderField = (
  item: BackProfileField,
  onMultiline?: (multiline: boolean) => void
) => {
  if (item.field === 'color') {
    const colorValue = ['color', 'color_h', 'color_v']
      .map((field) => read(character, field))
      .filter((value) => Boolean(value))
      .join('｜')

    return (
      <DbValueLine
        key="color"
        field="color"
        character={character}
        ids0Row={ids0Row}
        variant="profileAuto"
        labelOverride="color"
        valueOverride={colorValue}
        onMultiline={onMultiline}
      />
    )
  }

  return (
    <DbValueLine
      key={item.field}
      field={item.field}
      character={character}
      ids0Row={ids0Row}
      variant="profileAuto"
      onMultiline={onMultiline}
    />
  )
}

  // 種族の下に回った項目は、実際の箱幅で最大3項目ずつ配置する
  useEffect(() => {
    const measureRoot = measureRootRef.current
    const layout = measureRoot?.closest(
      '.back-profile-layout'
    ) as HTMLElement | null

    if (!measureRoot || !layout) return

    const updateRows = () => {
      const availableWidth = layout.clientWidth
      if (!availableWidth) return

      const fontSize = parseFloat(
        getComputedStyle(layout).fontSize || '16'
      )
      const gap = fontSize * 0.35

      const nextRows: BackProfileField[][] = []
      const nextWidths: Record<string, number> = {}
      let currentRow: BackProfileField[] = []
      let usedWidth = 0

      remainingFields.forEach((item) => {
        const element = measureRefs.current[item.field]
        if (!element) return

        const itemWidth = Math.min(
          element.getBoundingClientRect().width,
          availableWidth
        )
        nextWidths[item.field] = itemWidth

        const nextWidth =
          currentRow.length > 0
            ? usedWidth + gap + itemWidth
            : itemWidth

        if (
          currentRow.length >= 3 ||
          nextWidth > availableWidth
        ) {
          if (currentRow.length) {
            nextRows.push(currentRow)
          }
          currentRow = []
          usedWidth = 0
        }

        if (currentRow.length > 0) {
          usedWidth += gap
        }

        currentRow.push(item)
        usedWidth += itemWidth
      })

      if (currentRow.length) {
        nextRows.push(currentRow)
      }

      const nextSingleHalfFields = nextRows
  .filter(
    (row) =>
      row.length === 1 &&
      nextWidths[row[0].field] <= availableWidth * 0.5
  )
  .map((row) => row[0].field)

setLaterSingleHalfFields((previous) =>
  previous.join('|') === nextSingleHalfFields.join('|')
    ? previous
    : nextSingleHalfFields
)

      setLaterRows((previous) => {
        const previousKey = previous
          .map((row) => row.map((item) => item.field).join(','))
          .join('|')

        const nextKey = nextRows
          .map((row) => row.map((item) => item.field).join(','))
          .join('|')

        return previousKey === nextKey ? previous : nextRows
      })

      setLaterWidths((previous) => {
  const same = Object.keys(nextWidths).every(
    (field) => previous[field] === nextWidths[field]
  )
  return same ? previous : nextWidths
})
    }

    updateRows()

    const observer = new ResizeObserver(updateRows)
    observer.observe(layout)

    return () => observer.disconnect()
  }, [remainingSignature])

  return (
    <>
<div className="back-profile-right" ref={rightRef}>
  {topFields.map((item) => {
    const span = wideFields.includes(item.field) ? 2 : 1

          return (
            <div
              className={`back-profile-dynamic-cell${span === 2 ? ' back-profile-dynamic-cell--wide' : ''}`}
              key={item.field}
            >
{renderField(item, (multiline) => {
  setFourthRowMultiline((previous) =>
    previous[item.field] === multiline
      ? previous
      : { ...previous, [item.field]: multiline }
  )
})}
            </div>
          )
        })}
      </div>

      {laterRows.map((row, rowIndex) => (
        <div
          className="back-profile-later-row"
          key={`later-${rowIndex}`}
        >
{row.map((item) => (
  <div
    key={item.field}
    className="back-profile-dynamic-cell"
style={{
  flexGrow: laterSingleHalfFields.includes(item.field)
    ? 0
    : laterWidths[item.field] ?? 1,
  flexBasis: laterSingleHalfFields.includes(item.field)
    ? '50%'
    : 0,
}}
  >
    {renderField(item)}
  </div>
))}        </div>
      ))}

      {/* 横幅測定用。画面には表示しない */}
      <div
        ref={measureRootRef}
        className="back-profile-measure"
        aria-hidden="true"
      >
       {visibleFields.map((item) => (
          <div
            key={item.field}
            ref={(element) => {
              measureRefs.current[item.field] = element
            }}
            className="back-profile-measure-cell"
          >
{renderField(item)}
          </div>
        ))}
      </div>

      {motiveVisible ? (
        <>
          <div className="back-profile-motive">
            <DbValueLine
              field="motive"
              character={character}
              ids0Row={ids0Row}
              variant="backMotive"
            />
          </div>

          {motiveAdditionalRows.map((row, rowIndex) => (
            <div
              className="back-profile-later-row"
              key={`motive-additional-${rowIndex}`}
            >
              {row.map((item) => (
                <div
                  key={item.field}
                  className="back-profile-dynamic-cell"
                  style={{ flex: '1 1 0' }}
                >
                  {renderField(item)}
                </div>
              ))}
            </div>
          ))}
        </>
      ) : null}
          </>
  )
}



function PersonalityUnderlineLines({
  character,
  ids0Row,
}: {
  character: Row
  ids0Row: Row | null
}) {
  const fields = [
    'personality',
    'hidden_side',
    'pleasure_trigger',
    'quirks',
    'guilty_habit',
    'bad_point',
    'hobbies',
  ]

  const displayLabels: Record<string, string> = {
    pleasure_trigger: '悦事',
    quirks: 'くせ',
    guilty_habit: '悪癖',
  }

  const rows = fields
    .map((field) => ({
      field,
      label: displayLabels[field] || read(ids0Row, field),
      value: read(character, field),
    }))
    .filter(({ label, value }) => Boolean(label && value))
  if (!rows.length) return null

  return (
    <div className="personality-lines">
      {rows.map(({ field, label, value }) => (
        <div key={field} className="field-underline">
          <span>{label}</span>
          <span className="personality-line-value">
          <span>
            <span className="personality-line-text">{value}</span>
          </span>          </span>
        </div>
      ))}
    </div>
  )
}

function PowerLine({ label, value }: { label: string; value: string }) {
  if (!label || !value) return null

  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px', color: 'var(--fg)', fontWeight: 700, fontSize: '.8em' }}>
      <span>{label}</span>
      <span style={{ fontWeight: 900 }}>{value}</span>
    </div>
  )
}

function InversePill({
  label,
  value,
}: {
  label: string
  value?: string | number | null
}) {
  const text = read({ v: value } as Row, 'v')
  if (!text) return null

  return (
    <div className="grid gap-1">
      <div className="text-[11px] font-bold tracking-[0.12em] underline underline-offset-4 opacity-75">
        {label}
      </div>
      <div
        className="inline-block w-fit rounded-[14px] bg-[color:var(--fg)] px-3 py-1.5 text-[14px] font-medium"
        style={{
          color: 'var(--bg)',
        }}
      >
        {text}
      </div>
    </div>
  )
}

function StatBar({
  label,
  value,
}: {
  label: string
  value?: string | number | null
}) {
  if (!label || !exists(value)) return null
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  const isSmall = label === 'コミュ力' || label === '外見'
  const baseMax = isSmall ? 18 : 100
  const percent = Math.max(0, (n / baseMax) * 100)
  const overflow = percent > 100

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '4em minmax(0,1fr)', alignItems: 'end', gap: 0, minWidth: 0, width: '100%' }}>
      <div style={{ color: 'var(--fg)', fontSize: '0.8em', fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap' }}>{label}</div>
      <div style={{ position: 'relative', justifySelf: 'start', width: overflow ? `${percent}%` : '100%', height: '.2778em', minHeight: 0, marginBottom: '.2222em', border: '1px solid var(--fg)', borderRadius: 2, overflow: 'visible', transition: 'width 0.5s ease' }}>
        <div style={{ position: 'absolute', inset: 0, width: overflow ? '100%' : `${percent}%`, minWidth: percent > 0 ? '0.25em' : 0, background: 'var(--fg)', borderRadius: overflow ? 2 : '2px 0 0 2px', transition: 'width 0.5s ease' }} />
      </div>
    </div>
  )
}

function RadarChart({
  id,
  items,
}: {
  items: Array<{  label: string; value: string | number }>
  id?: string
}) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => setMounted(true), 50)
    return () => window.clearTimeout(id)
  }, [])

  const size = 200
  const center = size / 2
  const radius = 70
  const labelRadius = radius
  const stepCount = 4
  const angleStep = (Math.PI * 2) / items.length

  const score = (value: string | number | null | undefined) => {
  switch (String(value).trim()) {
    case '×':
      return 1
    case '△':
      return 2
    case '〇':
    case '○':
      return 3
    case '◎':
      return 4
    default:
      return value ? clamp(Number(value), 0, 4) : 0
  }
}

  const ringPoints = (ratio: number) =>
    items
      .map((_, i) => {
        const angle = -Math.PI / 2 + i * angleStep
        const x = center + Math.cos(angle) * radius * ratio
        const y = center + Math.sin(angle) * radius * ratio
        return `${x},${y}`
      })
      .join(' ')

  const valuePoints = items
    .map((item, i) => {
const ratio = score(item.value) /4
      const angle = -Math.PI / 2 + i * angleStep
      const x = center + Math.cos(angle) * radius * ratio
      const y = center + Math.sin(angle) * radius * ratio
      return `${x},${y}`
    })
    .join(' ')


  return (
<div id={id} className="relative aspect-square w-full"><svg
  viewBox={`0 0 ${size} ${size}`}
  className="w-full h-full"
>        {[0,1, 2, 3, 4,].map((step) => {
          const ratio = step / stepCount
          return (
            <polygon
              key={step}
              points={ringPoints(ratio)}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.4}
              strokeWidth={1.2}
            /> )})}

        {items.map((item, i) => {
          const angle = -Math.PI / 2 + i * angleStep
          const x = center + Math.cos(angle) * radius
          const y = center + Math.sin(angle) * radius
          const len = Math.hypot(x - center, y - center)
          return (
            <line
              key={item.label}
              x1={center}
              y1={center}
              x2={x}
              y2={y}
              stroke="currentColor"
              strokeOpacity={0}
              strokeWidth={1.2}
              strokeDasharray={`${len}`}
              strokeDashoffset={mounted ? '0' : `${len}`}
              style={{
                transition: 'stroke-dashoffset .75s ease',
                transitionDelay: `${i * 40}ms`,
              }}
            />
          )
        })}

        <g
          style={{
            transformOrigin: `${center}px ${center}px`,
            transform: mounted ? 'scale(1)' : 'scale(0.12)',
            opacity: mounted ? 1 : 0,
            transition: 'transform .75s cubic-bezier(.2,.9,.1,1), opacity .35s ease',
          }}
        >
         <polygon /*△枠*/
            points={valuePoints}
            fill="currentColor"
            fillOpacity={0.45}
            stroke="currentColor"
            strokeOpacity={0.95}
            strokeWidth={1.5}
        />
          {items.map((item, i) => {
            const ratio = score(item.value) / 4
            const angle = -Math.PI / 2 + i * angleStep
            const x = center + Math.cos(angle) * radius * ratio
            const y = center + Math.sin(angle) * radius * ratio
            return (
              <circle
                key={item.label}
                cx={x}
                cy={y}
                r="2.5"/*〇さいず*/
                fill="currentColor"
                opacity={0.95}
              />
            )
          })}
        </g>
        {items.map((item, i) => {
  const angle = -Math.PI / 2 + i * angleStep
  const horizontal = Math.cos(angle)
  const vertical = Math.sin(angle)
  const x = center + horizontal * labelRadius
  const y = center + vertical * labelRadius + (vertical < -0.5 ? -3 : vertical > 0.5 ? 3 : 0)
  const textAnchor = horizontal > 0.2 ? 'start' : horizontal < -0.2 ? 'end' : 'middle'

  return (/*ステータス文字 */
    <text
      key={`label-${item.label}`}
      x={x}
      y={y}
      textAnchor={textAnchor}
      dominantBaseline="middle"
      fontSize="6.05"
      fill="currentColor"
      opacity="5.8"
    >
      {item.label}
    </text>
  )})}
      </svg>
    </div>
  )
}
function Balloon({ item }: { item: RelatedCard }) {
  const [active, setActive] = useState(false)
  const balloonColor = active && item.color ? item.color : 'var(--fg)'
  const displayLabel =
    active && item.hoverLabel ? item.hoverLabel : item.label

  return (
<Link
  href={item.href || '#'}
  scroll
  className="related-card__link relative block shrink-0"
style={{
  flex: '1 1 0',
  width: 0,
  minWidth: 0,
  aspectRatio: '1 / 1',
  color: balloonColor,
  transform: active ? 'scale(1.08)' : 'scale(1)',
    transformOrigin: 'center',
  transition: 'transform 220ms ease, color 220ms ease',
  WebkitTouchCallout: 'none',
  WebkitUserSelect: 'none',
  userSelect: 'none',
  zIndex: active ? 3 : 1,
}}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onTouchStart={() => setActive(true)}
      onTouchEnd={() => setActive(false)}
      onContextMenu={(event) => event.preventDefault()}
    >
<span
  aria-hidden="true"
  style={{
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    display: 'block',
    backgroundColor: balloonColor,
    maskImage: `url(${RELATED_BALLOON})`,
    WebkitMaskImage: `url(${RELATED_BALLOON})`,
    maskPosition: 'center',
    WebkitMaskPosition: 'center',
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    transition: 'background-color 220ms ease',
    pointerEvents: 'none',
  }}
/>
<span
  className="related-card__main"
style={{
  position: 'absolute',
  top: '10%',
  bottom: '22%',
  left: '4%',
  right: '4%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  padding: 0,
  fontWeight: 700,
  color: 'var(--bg)',
fontSize: 'clamp(10px, 2.5vw, 13px)',
lineHeight: 1.1,
  transition: 'color 220ms ease',
            overflow: 'hidden',
          wordBreak: 'break-word',
        }}
      >
<span>
  {active && item.hoverLabel ? item.hoverLabel : item.label || '???'}
</span>
{item.subLabel && item.label !== '???' ? (
            <span className="related-card__sub" style={{ fontSize: '0.78em', opacity: 0.88 }}>
            {item.subLabel}
          </span>
        ) : null}
      </span>
    </Link>
  )
}

function RelatedBubble({ items }: { items: RelatedCard[] }) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 4,
        width: '100%',
        overflow: 'hidden',
        padding: '0 4px',
      }}
    >
      {items.slice(0, 5).map((item, i) => (
        <Balloon key={`${item.label}-${i}`} item={item} />
      ))}
    </div>
  )
}
function SpeechBubble({
  source,
  text,
}: {
  source: string
  text: string
}) {
  const textBoxRef = useRef<HTMLDivElement>(null)

  // 文字が箱からはみ出さないよう、自動で文字サイズを調整
  useEffect(() => {
    const element = textBoxRef.current
    if (!element) return

    const adjustFontSize = () => {
      let min = 5
      let max = 30

      // 文字が収まる最大サイズを探す
      for (let i = 0; i < 14; i++) {
        const mid = (min + max) / 2
        element.style.fontSize = `${mid}px`

        if (
          element.scrollHeight <= element.clientHeight + 1 &&
          element.scrollWidth <= element.clientWidth + 1
        ) {
          min = mid
        } else {
          max = mid
        }
      }

      element.style.fontSize = `${min}px`
    }

    adjustFontSize()

    const observer = new ResizeObserver(adjustFontSize)
    observer.observe(element)

    return () => observer.disconnect()
  }, [text])

  return (
    <div
      style={{
        position: 'absolute',
        left: '12px',
        bottom: 'calc(100% + -25px)',
width: '70%',
        zIndex: 40,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          color: 'var(--bg)',
          backgroundImage: `url(${RELATED_BALLOON})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          backgroundSize: 'contain',
          transform: 'rotate(180deg) scaleX(-1)',
        }}
      >
        <div
          ref={textBoxRef}
          style={{
            position: 'absolute',
            top: '10%',
            right: '6%',
            bottom: '28%',
            left: '2%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            lineHeight: 1.9,
            transform: 'rotate(180deg) scaleX(-1)',
            overflow: 'hidden',
          }}
        >
          {text}
        </div>

        <div
          style={{
            position: 'absolute',
            right: '10%',
            bottom: '12%',
            fontSize: '9px',
            opacity: 0.5,
            fontWeight: 700,
            transform: 'rotate(180deg) scaleX(-1)',
          }}
        >
          {source}
        </div>
      </div>
    </div>
  )
}

function assetSource(source: string) {
  if (!source) return ''

  const path = source.replaceAll('\\', '/')

  const input =
    /^https?:\/\//i.test(path) || path.startsWith('/')
      ? path
      : `/${path}`

  return toAssetUrl(input)
}

function DialogueFrame({
  activeTab,
  onTabChange,
  character,
  ids0Row,
  resetKey,
}: {
  activeTab: DialogueTab
  onTabChange: (tab: DialogueTab) => void
  character: Row
  ids0Row: Row | null
  resetKey: number
}) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const availableGroups = DIALOGUE_GROUPS.map((group) => ({
    ...group,
    lines: group.fields
      .map((field) => ({
        field,
        label: read(ids0Row, field) || DIALOGUE_FALLBACK_LABELS[field] || field,
        value: read(character, field),
      }))
      .filter(({ value }) => Boolean(value)),
  })).filter((group) => group.lines.length > 0)
  const resolvedTab = availableGroups.some((group) => group.key === activeTab)
    ? activeTab
    : availableGroups[0]?.key
  const activeGroup = availableGroups.find((group) => group.key === resolvedTab)
  const lines = activeGroup?.lines ?? []

  useEffect(() => {
    scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }, [activeTab, resetKey])

  if (!activeGroup) return null

  return (
    <div
      style={{
        width: '93%',
        maxWidth: 'none',
        aspectRatio: '1 / 1',
        marginInline: 'auto',
        padding: 0,
        overflow: 'hidden',
        position: 'relative',
        border: '3px solid var(--fg)',
        borderRadius: '1em',
        background: 'color-mix(in srgb, var(--bg) 10%, transparent)',
        backdropFilter: 'blur(3px)',
        display: 'block',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateRows: 'repeat(6, minmax(0, 1fr))',
          position: 'absolute',
          top: '15px',
          bottom: '6px',
          left: '6px',
          width: '12%',
          height: '48%',
          gap: '6px',
          alignItems: 'stretch',
        }}
      >
        {availableGroups.map((group) => {
          const active = group.key === resolvedTab
          return (
            <ClickableDiv
              key={group.key}
              onClick={() => onTabChange(group.key)}
              ariaLabel={`${group.label}のセリフを表示`}
              style={{
                minWidth: 0,
                minHeight: 0,
                padding: 0,
                border: '2px solid var(--fg)',
                borderRadius: '.25em',
                background: active ? 'var(--fg)' : 'color-mix(in srgb, var(--bg) 10%, transparent)',
                color: active ? 'var(--bg)' : 'var(--fg)',
                fontSize:
                  group.label.length === 1
                    ? '1.2em'
                    : group.label.length === 2
                      ? '.84em'
                      : '.6em',
                fontWeight: 1000,
                lineHeight: 1,
                textAlign: 'center',
                display: 'grid',
                placeItems: 'center',
                boxShadow: active ? 'none' : 'inset 0 0 12px color-mix(in srgb, var(--fg) 18%, transparent)',
                backdropFilter: active ? 'none' : 'blur(7px)',
                transition: 'background-color 180ms ease, color 180ms ease',
              }}
            >
              {group.label}
            </ClickableDiv>
          )
        })}
      </div>

      <div
        ref={scrollAreaRef}
        className="dialogue-scroll"
        style={{
          minHeight: 0,
          minWidth: 0,
          position: 'absolute',
          top: '15px',
          left: 'calc(12% + 12px)',
          right: '6px',
          bottom: '6px',
          overflowY: 'auto',
          scrollbarWidth: 'none',
          overscrollBehavior: 'contain',
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y',
          display: 'grid',
          gridAutoRows: 'max-content',
          alignContent: 'start',
          gap: '6px',
          padding: 0,
        }}
      >
        {lines.map(({ field, label, value }) => (
          <div
            key={field}
            style={{
              position: 'relative',
              border: '4px solid var(--fg)',
              borderRadius: '.9em',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                minWidth: 0,
                padding: '6px 6px 21px',
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                fontSize: '1em',
                lineHeight: 1.7,
              }}
            >
              {value}
            </div>
            <div
              style={{
                position: 'absolute',
                right: '12px',
                bottom: '5px',
                height: '15px',
                lineHeight: '15px',
                maxWidth: '80%',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                opacity: 0.58,
                fontSize: '.78em',
              }}
            >
              {label}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function gallerySource(item: GalleryRow) {
  return assetSource(item.urls || item.url || '')
}

function hashText(value: string) {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

function galleryCharacterIcons(item: GalleryRow | null) {
  if (!item) return []
  return Array.from({ length: 76 }, (_, index) => {
    const value = item[`ensemble${index + 1}`]
    return typeof value === 'string' ? assetSource(value) : ''
  }).filter(Boolean)
}


function GalleryLightbox({
  src,
  onClose,
  backdropColor,
  arrowColor,
  characterColor,
  characterIcons,
  onNavigate,
}: {
  src: string
  onClose: () => void
  backdropColor: string
  arrowColor: string
  characterColor: string
  characterIcons: string[]
  onNavigate: (direction: number) => void
}) {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pinching, setPinching] = useState(false)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  const imageRef = useRef<HTMLImageElement | null>(null)
  const scaleRef = useRef(1)
  const offsetRef = useRef({ x: 0, y: 0 })
  const closeTimerRef = useRef<number | null>(null)

  const pointersRef = useRef(
    new Map<number, { x: number; y: number }>(),
  )

  const pinchStartRef = useRef<{
    distance: number
    scale: number
    offset: { x: number; y: number }
    imagePoint: { x: number; y: number }
    baseCenter: { x: number; y: number }
  } | null>(null)

  const tapStartRef = useRef<{
    x: number
    y: number
    lastX: number
    lastY: number
    time: number
  } | null>(null)

  const suppressBackdropClickRef = useRef(false)
  const gestureMovedRef = useRef(false)

  const clampScale = (value: number) =>
    Math.min(5, Math.max(1, value))

  const updateTransform = (
    nextScale: number,
    nextOffset: { x: number; y: number },
  ) => {
    const safeScale = clampScale(nextScale)
    const safeOffset =
      safeScale <= 1
        ? { x: 0, y: 0 }
        : nextOffset

    scaleRef.current = safeScale
    offsetRef.current = safeOffset

    setScale(safeScale)
    setOffset(safeOffset)
  }

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMounted(true)
      window.requestAnimationFrame(() => setVisible(true))
    })

    return () => {
      window.cancelAnimationFrame(frame)
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  // 拡大画像を開いている間はサイト本体をスクロールさせない
  useEffect(() => {
    const html = document.documentElement
    const body = document.body

    const previousHtmlOverflow = html.style.overflow
    const previousBodyOverflow = body.style.overflow
    const previousHtmlOverscroll = html.style.overscrollBehavior
    const previousBodyOverscroll = body.style.overscrollBehavior
    const previousBodyPaddingRight = body.style.paddingRight

    const scrollbarWidth = window.innerWidth - html.clientWidth

    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    html.style.overscrollBehavior = 'none'
    body.style.overscrollBehavior = 'none'

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`
    }

    return () => {
      html.style.overflow = previousHtmlOverflow
      body.style.overflow = previousBodyOverflow
      html.style.overscrollBehavior = previousHtmlOverscroll
      body.style.overscrollBehavior = previousBodyOverscroll
      body.style.paddingRight = previousBodyPaddingRight
    }
  }, [])

  useEffect(() => {
    updateTransform(1, { x: 0, y: 0 })
    pointersRef.current.clear()
    pinchStartRef.current = null
    tapStartRef.current = null
  }, [src])

  const closeWithTransition = () => {
    if (closeTimerRef.current !== null) return

    setVisible(false)

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      onClose()
    }, 180)
  }

  // 画像の現在の中心位置を取得
  const getImageBaseCenter = () => {
    const image = imageRef.current
    if (!image) {
      return {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      }
    }

    const rect = image.getBoundingClientRect()
    const currentOffset = offsetRef.current

    return {
      x: rect.left + rect.width / 2 - currentOffset.x,
      y: rect.top + rect.height / 2 - currentOffset.y,
    }
  }

  // 指定位置を中心に拡大・縮小
  const zoomAt = (
    nextScale: number,
    pointX: number,
    pointY: number,
  ) => {
    const currentScale = scaleRef.current
    const safeScale = clampScale(nextScale)

    if (safeScale <= 1) {
      updateTransform(1, { x: 0, y: 0 })
      return
    }

    const center = getImageBaseCenter()
    const currentOffset = offsetRef.current

    const imagePointX =
      (pointX - center.x - currentOffset.x) / currentScale
    const imagePointY =
      (pointY - center.y - currentOffset.y) / currentScale

    const nextOffset = {
      x: pointX - center.x - imagePointX * safeScale,
      y: pointY - center.y - imagePointY * safeScale,
    }

    updateTransform(safeScale, nextOffset)
  }

  // PC：マウスカーソルの位置を中心に拡大
  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault()

    const factor = event.deltaY > 0 ? 0.9 : 1.1

    zoomAt(
      scaleRef.current * factor,
      event.clientX,
      event.clientY,
    )
  }

  const handlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    event.currentTarget.setPointerCapture(event.pointerId)

    const image = imageRef.current
    if (image) {
      const rect = image.getBoundingClientRect()

      if (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      ) {
        suppressBackdropClickRef.current = true
      }
    }

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    if (pointersRef.current.size === 1) {
      tapStartRef.current = {
        x: event.clientX,
        y: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        time: Date.now(),
      }

      gestureMovedRef.current = false
    }

    // 2本指操作の開始
    if (pointersRef.current.size === 2) {
      const points = [...pointersRef.current.values()]

      const midpoint = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2,
      }

      const dx = points[0].x - points[1].x
      const dy = points[0].y - points[1].y

      const currentScale = scaleRef.current
      const currentOffset = offsetRef.current
      const baseCenter = getImageBaseCenter()

      pinchStartRef.current = {
        distance: Math.max(1, Math.hypot(dx, dy)),
        scale: currentScale,
        offset: { ...currentOffset },
        imagePoint: {
          x:
            (midpoint.x - baseCenter.x - currentOffset.x) /
            currentScale,
          y:
            (midpoint.y - baseCenter.y - currentOffset.y) /
            currentScale,
        },
        baseCenter,
      }

      tapStartRef.current = null
      gestureMovedRef.current = true
      setPinching(true)
    }
  }

  const handlePointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!pointersRef.current.has(event.pointerId)) return

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    // 2本指：ピンチ拡大・縮小
    if (
      pointersRef.current.size === 2 &&
      pinchStartRef.current
    ) {
      event.preventDefault()

      const points = [...pointersRef.current.values()]

      const dx = points[0].x - points[1].x
      const dy = points[0].y - points[1].y
      const distance = Math.hypot(dx, dy)

      const midpoint = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2,
      }

      const start = pinchStartRef.current

      const nextScale = clampScale(
        start.scale * (distance / start.distance),
      )

      if (nextScale <= 1) {
        updateTransform(1, { x: 0, y: 0 })
        return
      }

      // ピンチ中も指の間の画像位置を維持する
      const nextOffset = {
        x:
          midpoint.x -
          start.baseCenter.x -
          start.imagePoint.x * nextScale,
        y:
          midpoint.y -
          start.baseCenter.y -
          start.imagePoint.y * nextScale,
      }

      updateTransform(nextScale, nextOffset)
      return
    }

    // 1本指：拡大中の画像を移動
    if (
      pointersRef.current.size === 1 &&
      scaleRef.current > 1 &&
      tapStartRef.current
    ) {
      event.preventDefault()

      const start = tapStartRef.current
      const dx = event.clientX - start.lastX
      const dy = event.clientY - start.lastY

      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        gestureMovedRef.current = true
      }

      updateTransform(scaleRef.current, {
        x: offsetRef.current.x + dx,
        y: offsetRef.current.y + dy,
      })

      start.lastX = event.clientX
      start.lastY = event.clientY
    }
  }

  const handlePointerUp = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const start = tapStartRef.current

    pointersRef.current.delete(event.pointerId)

    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null
      setPinching(false)
    }

    // 元の倍率では左右スワイプで画像切り替え
    if (
      start &&
      pointersRef.current.size === 0 &&
      scaleRef.current <= 1
    ) {
      const dx = event.clientX - start.x
      const dy = event.clientY - start.y

      if (Math.abs(dx) >= 55 && Math.abs(dy) <= 90) {
        onNavigate(dx < 0 ? 1 : -1)
      }
    }

    tapStartRef.current = null
  }

  if (!mounted) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="拡大画像"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1em',
        boxSizing: 'border-box',
        background: `color-mix(in srgb, ${backdropColor} 82%, transparent)`,
        overflow: 'hidden',
        touchAction: 'none',
        cursor: scale > 1 ? 'grab' : 'zoom-out',
        opacity: visible ? 1 : 0,
        transition: 'opacity 180ms ease-out',
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return

        if (suppressBackdropClickRef.current) {
          suppressBackdropClickRef.current = false
          return
        }

        closeWithTransition()
      }}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* 画像とキャラクターアイコン */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 'fit-content',
          maxWidth: 'calc(100vw - 2em)',
          pointerEvents: 'none',
        }}
      >
        <img
          ref={imageRef}
          src={src}
          alt=""
          loading="eager"
          decoding="async"
          draggable={false}
          style={{
            display: 'block',
            width: 'auto',
            height: 'auto',
            maxWidth: 'calc(100vw - 2em)',
            maxHeight: 'calc(100dvh - 2em)',
            objectFit: 'contain',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: '50% 50%',
            opacity: visible ? 1 : 0.92,
            transition: pinching
              ? 'none'
              : 'transform 0.12s ease-out, opacity 180ms ease-out',
            pointerEvents: 'none',
          }}
        />

        {characterIcons.length > 0 ? (
          <div
            aria-label="この画像に写っているキャラクター"
            style={{
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
              gap: 0,
              boxSizing: 'border-box',
              pointerEvents: 'auto',
            }}
          >
            {characterIcons.map((iconSrc, index) => (
              <img
                key={`${iconSrc}-${index}`}
                src={iconSrc}
                alt=""
                loading="lazy"
                decoding="async"
                style={{
                  display: 'block',
                  width: '100%',
                  aspectRatio: '1 / 1',
                  boxSizing: 'border-box',
                  objectFit: 'cover',
                  borderRadius: '50%',
                  border: `1px solid ${characterColor}`,
                  background: 'var(--bg)',
                }}
              />
            ))}
          </div>
        ) : null}
      </div>

      {/* 左矢印 */}
      <button
        type="button"
        aria-label="前の画像"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onNavigate(-1)
        }}
        onPointerDown={(event) => event.stopPropagation()}
        style={{
          position: 'absolute',
          left: 0,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 10,
        }}
      >
        <MaskIcon
          src="/triangle.png"
          style={{
            display: 'block',
            width: 36,
            height: 36,
            backgroundColor: arrowColor,
            transform: 'scaleX(-0.5)',
          }}
        />
      </button>

      {/* 右矢印 */}
      <button
        type="button"
        aria-label="次の画像"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onNavigate(1)
        }}
        onPointerDown={(event) => event.stopPropagation()}
        style={{
          position: 'absolute',
          right: 0,
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 10,
        }}
      >
        <MaskIcon
          src="/triangle.png"
          style={{
            display: 'block',
            width: 36,
            height: 36,
            backgroundColor: arrowColor,
            transform: 'scaleX(0.5)',
          }}
        />
      </button>
    </div>,
    document.body,
  )
}


function GalleryTile({
  item,
  onClick,
  style,
  crop = false,
}: {
  item: GalleryRow
  onClick: () => void
  style?: CSSProperties
  crop?: boolean
}) {
  const src = gallerySource(item)
  if (!src) return null

  return (
    <ClickableDiv
      onClick={onClick}
      className="block overflow-hidden "
      ariaLabel="画像を拡大表示"
      style={{
        width: '100%',
        borderRadius: 12,
        background: 'color-mix(in srgb, var(--bg) 25%, transparent)',
        border: '1px solid var(--fg)',
        overflow: 'hidden',
        ...style,
      }}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          objectFit: crop ? 'cover' : 'contain',
          objectPosition: 'center',
        }}
      />
    </ClickableDiv>
  )
}

function MasonryGalleryGroup({
  type,
  items,
  onSelect,
}: {
  type: string
  items: GalleryRow[]
onSelect: (item: GalleryRow, order: GalleryRow[]) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [ratios, setRatios] = useState<Record<string, number>>({})

  const gap = 5
  const columnWidth = (containerWidth - gap * 2) / 3

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const observer = new ResizeObserver(() => {
      setContainerWidth(element.clientWidth)
    })

    observer.observe(element)
    setContainerWidth(element.clientWidth)

    return () => observer.disconnect()
  }, [])

  const heights = [0, 0, 0]

  const placements: {
    item: GalleryRow
    key: string
    left: number
    top: number
    width: number
  }[] = []

  const typeOrder = ['1', '2', '0']

  const sortedItems = typeOrder.flatMap((type) =>
    items
      .map((item, originalIndex) => ({
        item,
        originalIndex,
      }))
      .filter(({ item }) => String(item.type) === type)
      .sort((a, b) => {
        const ratioA =
          ratios[`${a.item.url || a.item.urls || 'item'}-${a.originalIndex}`] || 1
        const ratioB =
          ratios[`${b.item.url || b.item.urls || 'item'}-${b.originalIndex}`] || 1

        const heightA =
          ratioA >= 2
            ? (columnWidth * 2 + gap) / ratioA
            : columnWidth / ratioA

        const heightB =
          ratioB >= 2
            ? (columnWidth * 2 + gap) / ratioB
            : columnWidth / ratioB

        return heightB - heightA
      })
  )

  sortedItems.forEach(({ item, originalIndex }) => {
    const src = gallerySource(item)
    if (!src) return

    const key = `${item.url || item.urls || 'item'}-${originalIndex}`
    const ratio = ratios[key] || 1
    const isWide = ratio >= 2

    if (isWide) {
      const width = columnWidth * 2 + gap
      const height = width / ratio

      const candidates = [
        {
          start: 0,
          top: Math.max(heights[0], heights[1]),
        },
        {
          start: 1,
          top: Math.max(heights[1], heights[2]),
        },
      ]

      candidates.sort((a, b) => {
        const scoreA = Math.max(
          a.top + height,
          ...heights.filter((_, i) => i !== a.start && i !== a.start + 1)
        )
        const scoreB = Math.max(
          b.top + height,
          ...heights.filter((_, i) => i !== b.start && i !== b.start + 1)
        )
        return scoreA - scoreB
      })

      const { start, top } = candidates[0]

      placements.push({
        item,
        key,
        left: start * (columnWidth + gap),
        top,
        width,
      })

      heights[start] = top + height + gap
      heights[start + 1] = top + height + gap
    } else {
      const column = heights.indexOf(Math.min(...heights))
      const top = heights[column]
      const height = columnWidth / ratio

      placements.push({
        item,
        key,
        left: column * (columnWidth + gap),
        top,
        width: columnWidth,
      })

      heights[column] = top + height + gap
    }
  })
return (
  <div
    ref={containerRef}
    style={{
      position: 'relative',
      width: '100%',
      minWidth: 0,
      height: containerWidth > 0 ? Math.max(...heights) : 0,
    }}
  >
    {containerWidth > 0 &&
      placements.map(({ item, key, left, top, width }) => {
        const src = gallerySource(item)
        if (!src) return null

        return (
          <ClickableDiv
            key={key}
onClick={() =>
  onSelect(item, placements.map((placement) => placement.item))
}
            ariaLabel="画像を拡大表示"
            style={{
              border: '1px solid var(--fg)',
              position: 'absolute',
              left,
              top,
              width,
              borderRadius: 12,
              overflow: 'hidden',
              background: 'color-mix(in srgb, var(--bg) 25%, transparent)',
              boxSizing: 'border-box',
              margin: 0,
              padding: 0,
            }}
          >
            <img
              src={src}
              alt=""
              onLoad={(event) => {
                const image = event.currentTarget
                const ratio =
                  image.naturalWidth / image.naturalHeight

                setRatios((previous) => {
                  if (previous[key] === ratio) return previous
                  return { ...previous, [key]: ratio }
                })
              }}
              style={{
                display: 'block',
                width: '100%',
                height: 'auto',
              }}
            />
          </ClickableDiv>
        )
      })}
  </div>
)}

function MasonryGallery({
  items,
  onSelect,
}: {
  items: GalleryRow[]
onSelect: (item: GalleryRow, order?: GalleryRow[]) => void
}) {
  if (!items.length) return null

  // タイプ順だけ固定。列の高さは全タイプで共有する
  const orderedItems = ['1', '2', '0'].flatMap((type) =>
    items.filter((item) => String(item.type) === type)
  )

  return (
    <div
      style={{
        width: '100%',
        minWidth: 0,
      }}
    >
      <MasonryGalleryGroup
        type="all"
        items={orderedItems}
        onSelect={onSelect}
      />
    </div>
  )
}

function FrontGallery({
  preview,
  openItems,
  open,
  onToggle,
  onSelect,
}: {
  preview: GalleryRow[]
  openItems: GalleryRow[]
  open: boolean
  onToggle: () => void
onSelect: (item: GalleryRow, order?: GalleryRow[]) => void
}) {
  const topToggleRef = useRef<HTMLDivElement>(null)

  // 閉じる時にトグル位置へ戻して、開閉の位置を合わせる
  const handleClose = () => {
    onToggle()

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        topToggleRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        })
      })
    })
  }

  return (
    <section
      className="grid gap-3"
      style={{
        width: '100%',
        minWidth: 0,
        padding: '12px',
      }}
    >
      {!open ? (
        <>
          {/* 閉じた状態: 左45%の箱に 4列プレビューを入れる */}
          <div
            style={{
              width: '45%',
              maxWidth: '680px',
              minWidth: 0,
              display: 'grid',
              gap: 8,
              paddingInline: 0,
            }}
          >
            <div style={{ position: 'relative', paddingBottom: '2em' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                  gap: 8,
                  width: '100%',
                  margin: 0,
                }}
              >
                {preview.map((item, index) => (
                  <GalleryTile
                    key={`preview-${item.url || item.urls || 'item'}-${index}`}
                    item={item}
                    onClick={() => onSelect(item)}
                    crop
                    style={{ aspectRatio: '1 / 1' }}
                  />
                ))}
              </div>
              <div ref={topToggleRef} style={{ position: 'absolute', right: 0, bottom: 0 }}>
                <ShowMoreToggle open={false} onToggle={onToggle} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* 開いた状態: 上下トグルの間に全ギャラリーを表示 */}
          <div
            ref={topToggleRef}
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: 40,
              width: '100%',
            }}
          >
            <ClickableDiv
              onClick={handleClose}
              className="flex items-center justify-center"
              ariaLabel="ギャラリーを閉じる"
            >
              <MaskIcon
                src={SHOWMORE_UP}
                style={{
                  width: 60,
                  height: 60,
                  color: 'var(--fg)',
                }}
              />
            </ClickableDiv>
          </div>

          <div
            style={{
              width: '100%',
              minWidth: 0,
            }}
          >
            <MasonryGallery items={openItems} onSelect={onSelect} />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              width: '100%',
            }}
          >
            <ClickableDiv
              onClick={handleClose}
              className="flex items-center justify-center"
              ariaLabel="ギャラリーを閉じる"
            >
              <MaskIcon
                src={SHOWMORE_DOWN}
                style={{
                  width: 60,
                  height: 60,
                  color: 'var(--fg)',
                }}
              />
            </ClickableDiv>
          </div>
        </>
      )}
    </section>
  )
}
type ValueRow = readonly [string, string]

function FrontStatusPanel({
  radarItems,
  rightBars,
  powerRows,
  meleeRows,
  midRows,
  longRows,
  supportRows,
  signatureWeapon,
  signatureWeaponLabel,
  weaponImage,
  moreOpen,
  onToggleMore,
}: {
  radarItems: Array<{ label: string; value: string | number }>
  rightBars: ReadonlyArray<ValueRow>
  powerRows: ReadonlyArray<ValueRow>
  meleeRows: ReadonlyArray<ValueRow>
  midRows: ReadonlyArray<ValueRow>
  longRows: ReadonlyArray<ValueRow>
  supportRows: ReadonlyArray<ValueRow>
  signatureWeapon: string
  signatureWeaponLabel: string
  weaponImage: string
  moreOpen: boolean
  onToggleMore: () => void
}) {
  const detailGroups: Array<{ label: string; rows: ReadonlyArray<ValueRow> }> = [
    { label: '近距離', rows: meleeRows },
    { label: '中距離', rows: midRows },
    { label: '遠距離', rows: longRows },
    { label: '外野', rows: supportRows },
  ]

  return (
    <section className="grid gap-4">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)',
          gap: 0,
          alignItems: 'start',
          width: '55%',
          marginLeft: 0,
        }}
      >
        <div className="bg-white/5" style={{ width: '100%', aspectRatio: '1 / 1', justifySelf: 'start', borderRadius: '50%' }}>
          <RadarChart items={radarItems} />
        </div>
        <div className="grid" style={{ justifyItems: 'start', minWidth: 0, height: '100%', alignContent: 'start', gridTemplateRows: 'auto auto auto', gap: 6, marginLeft: '-1.2em' }}>
          <div className="grid" style={{ width: '100%', alignContent: 'start', gap: 6 }}>
            {rightBars.map(([label, value]) => (
              <StatBar key={label} label={label} value={value} />
            ))}
          </div>
          {powerRows.length ? (
            <div className="grid gap-1" style={{ width: 'fit-content', justifySelf: 'end' }}>
              {powerRows.map(([label, value]) => (
                <PowerLine key={label} label={label} value={value} />
              ))}
            </div>
          ) : null}
          <div style={{ justifySelf: 'end' }}>
            <ShowMoreToggle open={moreOpen} onToggle={onToggleMore} />
          </div>
        </div>
      </div>

      {moreOpen ? (
        <div className="grid gap-4">
          <ClickableDiv
            onClick={onToggleMore}
            className="mx-auto flex items-center justify-center gap-2"
            ariaLabel="ステータス詳細を閉じる"
          >
            <MaskIcon
              src={SHOWMORE_UP}
              style={{
                width: 48,
                height: 48,
                color: 'var(--fg)',
              }}
            />
          </ClickableDiv>

          {detailGroups.map(({ label, rows }) => (
            <div key={label} className="grid gap-2">
              <div className="text-[12px] font-bold tracking-[0.1em]">{label}</div>
              {rows.map(([label, value]) => (
                <ValueLine key={label} label={label} value={value} />
              ))}
            </div>
          ))}
          <div className="grid gap-2">
            <div className="text-[12px] font-bold tracking-[0.1em]">武器</div>
            <ValueLine label={signatureWeaponLabel} value={signatureWeapon} />
            {weaponImage ? (
              <img
                src={weaponImage}
                alt="武器見た目"
                className="object-contain"
                style={{ maxHeight: 180, maxWidth: '100%' }}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}

export default function CharacterPageClient({
  character,
  ids0Row,
  color,
  colorV,
  colorH,
  standImage,
  standColorImage,
  symbolImage,
  deathImage,
  raceImage,
  relationCards,
  gallery,
  suggestedAlias,
}: {
  character: Row
  ids0Row: Row | null
  color: string
  colorV: string
  colorH: string
  standImage: string
  standColorImage: string
  symbolImage: string
  deathImage: string
  raceImage: string
  relationCards: RelatedCard[]
  gallery: GalleryRow[]
  suggestedAlias: string
  
}) {

  const commentBoxRef = useRef<HTMLDivElement>(null)
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentEditing, setCommentEditing] = useState(false)
  const [commentDismissed, setCommentDismissed] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentSending, setCommentSending] = useState(false)

  const [commentTags, setCommentTags] = useState<string[]>([suggestedAlias])
  const [commentTagInput, setCommentTagInput] = useState('')
  const [commentAddingTag, setCommentAddingTag] = useState(false)

  const commentBody = commentDraft.trim()
  const commentLength = Array.from(commentBody).length

  const addCommentTag = () => {
    const tag = commentTagInput.trim().replace(/^#+/, '').trim()
    if (!tag) return

    setCommentTags(prev => [...prev, tag])
    setCommentTagInput('')
    setCommentAddingTag(false)
  }

  const removeCommentTag = (index: number) => {
    setCommentTags(prev => prev.filter((_, i) => i !== index))
  }

  const closeComment = () => {
    setCommentOpen(false)
    setCommentEditing(false)
    setCommentDraft('')
    setCommentTags([suggestedAlias])
    setCommentTagInput('')
    setCommentAddingTag(false)
  }




const sendCharacterComment = async () => {
  if (!commentBody || commentLength > 140 || commentSending) return

  setCommentSending(true)

  // 現在残っているタグだけを送信する
  const tagsToSend = commentTags
    .map(tag => tag.trim().replace(/^#+/, ''))
    .filter(Boolean)

  const submittedBody = [
    ...tagsToSend.map(tag => `#${tag}`),
    commentBody,
  ].join('\n')

  const { error } = await commentSupabase
    .from('character_comments')
    .insert({
      character_name: suggestedAlias,
      body: submittedBody,
    })

  setCommentSending(false)

  if (error) {
    alert(`コメントを送信できませんでした：${error.message}`)
    return
  }

  closeComment()
}

const [view, setView] = useState<'front' | 'back'>('front')
    // パスワード入力ポップアップ
  const [isPasswordPopupOpen, setIsPasswordPopupOpen] = useState(false)
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordError, setPasswordError] = useState(false)
  const passwordInputRef = useRef<HTMLInputElement>(null)
const [passwordPlaceholderFontSize, setPasswordPlaceholderFontSize] = useState(32)



  // 表裏の切り替え時に一瞬だけ重ねるオーバーレイ
const [transition, setTransition] = useState<'toBack' | 'toFront' | null>(null)
  const [isAtBottom, setIsAtBottom] = useState(false)
  const [hasReachedBottom, setHasReachedBottom] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [scrollMax, setScrollMax] = useState(0)
  const [speech, setSpeech] = useState<Speech | null>(null)
  const [selectedGallery, setSelectedGallery] = useState<GalleryRow | null>(null)
  const [selectedGalleryOrder, setSelectedGalleryOrder] =
  useState<GalleryRow[]>([])

  const [nameSwapped, setNameSwapped] = useState(false)
  const [openPanels, setOpenPanels] = useState(INITIAL_OPEN_PANELS)
  const [memoOpen, setMemoOpen] = useState(false)
const [imagesReady, setImagesReady] = useState(false);
const loadingBg = '#2D557E'
const loadingFg = 'var(--fg)'

// サーバー側で抽選された関連キャラを使用
const relatedCards = relationCards
const displayCards = relatedCards

const timerRef = useRef<number | null>(null)

  // 表/裏/プライベートで背景色を切り替える
  const pageStyle = useMemo(() => {
    if (view === 'front') {
      return {
        '--ggradBack':read(character, 'color_v'),
        '--ggradFront': read(character, 'color_v'),

        '--bg': colorV, 
        '--fg': color,
        '--line': color,
      } as CSSProperties
    }
    if (view === 'back') {
      return {
        '--ggradBack':read(character, 'color_h')||
                      read(character, 'color'),
        '--ggradFront': read(character, 'color'),
        '--bg': color,
        '--fg': colorV,
        '--line': colorV,
      } as CSSProperties
    }
    return {
      '--ggradBack': '#000000',
      '--ggradFront': '#000000',
      '--bg': '#000000',
      '--fg': '#ffffff',
      '--line': '#ffffff',
    } as CSSProperties
  }, [view, color, colorV, colorH])

  useEffect(() => {
    const pageBackground = view === 'front' ? colorV : view === 'back' ? color : '#000000'
    const previousHtmlBackground = document.documentElement.style.background
    const previousBodyBackground = document.body.style.background
    document.documentElement.style.background = pageBackground
    document.body.style.background = pageBackground
    return () => {
      document.documentElement.style.background = previousHtmlBackground
      document.body.style.background = previousBodyBackground
    }
  }, [view, color, colorV])

  const alias = read(character, 'alias')
  const firstPersonPronoun = read(character, 'first_person_pronoun')
  useEffect(() => {
  if (!isPasswordPopupOpen) return

  const element = passwordInputRef.current
  if (!element) return

  const adjustFontSize = () => {
    const text = passwordError
      ? '見せられないよ'
      : `${firstPersonPronoun || 'わたし'}のコトはもういっぱいわかったでしょう`

    const style = window.getComputedStyle(element)
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return

    const maxSize = Math.min(32, Math.max(18, window.innerWidth * 0.038))
    const availableWidth = element.clientWidth - 8

    let min = 8
    let max = maxSize

    while (max - min > 0.2) {
      const mid = (min + max) / 2
      context.font = `${style.fontWeight} ${mid}px ${style.fontFamily}`

      if (context.measureText(text).width <= availableWidth) {
        min = mid
      } else {
        max = mid
      }
    }

    setPasswordPlaceholderFontSize(min)
  }

  adjustFontSize()

  const observer = new ResizeObserver(adjustFontSize)
  observer.observe(element)

  return () => observer.disconnect()
}, [isPasswordPopupOpen, passwordError, firstPersonPronoun])

  const tempSurname = read(character, 'temp_surname')
  const givenName = read(character, 'given_name')
  const tempSurnamePhonetic = read(character, 'temp_surname_phonetic')
  const givenNamePhonetic = read(character, 'given_name_phonetic')
  const surname = read(character, 'surname')
  const surnamePhonetic = read(character, 'surname_phonetic')
  const sex = read(character, 'sex')
  const origin = read(character, 'origin')
  const aliasOrigin = read(character, 'alias_origin')
const nameOrigin = read(character, 'name_origin')



const frontStandImage = toAssetUrl(
  standImage ||
  read(character, 'stand_image') ||
  read(ids0Row, 'stand_image')
)

const frontSymbolImage = toAssetUrl(
  symbolImage ||
  read(character, 'symbol_image') ||
  read(ids0Row, 'symbol_image')
)

const frontRaceImage = toAssetUrl(
  raceImage ||
  read(character, 'race_image') ||
  read(ids0Row, 'race_image')
)

const directDeathImage = toAssetUrl(
  read(character, 'death_image')
)

  const backPortrait = useMemo(() => {
    if (directDeathImage) return { src: directDeathImage, reversed: false }

    if (frontStandImage) return { src: frontStandImage, reversed: true }

    const ids0Stand = read(ids0Row, 'stand_image')
    if (ids0Stand) return { src: ids0Stand, reversed: true }

    return { src: '', reversed: false }
  }, [directDeathImage, frontStandImage, ids0Row])

const birthMonth = read(character, 'birth_month')
const birthDay = read(character, 'birth_day')
const zodiac = read(character, 'zodiac')

const basicRows = [
  'prime_age',
  'height',
  'birth_month',
  'blood_type',
  'dominant_hand',
  'club_order',
  'first_person_pronoun',
  'second_person_pronoun',
  'shird_person_pronoun',
] as const

const hasStatusContent = [
  'atk',
  'def',
  'str',
  'hp',
  'stamina',
  'mp',
  'dex_evasion',
  'attack_speed',
  'san',
  'corruption_resist',
  'appearance',
  'social_skill',
  'physical_power',
  'arcane_power',
  'melee_aptitude',
  'melee_weapon',
  'melee_role',
  'melee_ultimate1',
  'melee_ultimate',
  'mid_aptitude',
  'mid_weapon',
  'mid_role',
  'mid_ultimate1',
  'mid_ultimate',
  'long_aptitude',
  'long_weapon',
  'long_role',
  'long_ultimate1',
  'long_ultimate',
  'signature_weapon',
].some((field) => exists(read(character, field)))

  const radarItems = [
    { label: 'ATK', value: read(character, 'atk') || 0 },
    { label: 'DEF', value: read(character, 'def') || 0 },
    { label: 'STR', value: read(character, 'str') || 0 },
    { label: 'HP', value: read(character, 'hp') || 0 },
    { label: 'STA', value: read(character, 'stamina') || 0 },
    { label: 'MP', value: read(character, 'mp') || 0 },
    { label: 'DEX', value: read(character, 'dex_evasion') || 0 },
    { label: 'ASPD', value: read(character, 'attack_speed') || 0 },
  ].filter((item) => item.label)

  const rightBars = [
    [read(ids0Row, 'san'), read(character, 'san')],
    [read(ids0Row, 'corruption_resist'), read(character, 'corruption_resist')],
    [read(ids0Row, 'appearance'), read(character, 'appearance')],
    [read(ids0Row, 'social_skill'), read(character, 'social_skill')],
  ] as Array<readonly [string, string]>

  const powerRows = [
    [read(ids0Row, 'physical_power'), read(character, 'physical_power')],
    [read(ids0Row, 'arcane_power'), read(character, 'arcane_power')],
  ] as Array<readonly [string, string]>

  const meleeRows = [
    [read(ids0Row, 'melee_aptitude'), read(character, 'melee_aptitude')],
    [read(ids0Row, 'melee_weapon'), read(character, 'melee_weapon')],
    [read(ids0Row, 'melee_role'), read(character, 'melee_role')],
    [read(ids0Row, 'melee_ultimate1'), read(character, 'melee_ultimate1')],
    [read(ids0Row, 'melee_ultimate'), read(character, 'melee_ultimate')],
  ] as const

  const midRows = [
    [read(ids0Row, 'mid_aptitude'), read(character, 'mid_aptitude')],
    [read(ids0Row, 'mid_weapon'), read(character, 'mid_weapon')],
    [read(ids0Row, 'mid_role'), read(character, 'mid_role')],
    [read(ids0Row, 'mid_ultimate1'), read(character, 'mid_ultimate1')],
    [read(ids0Row, 'mid_ultimate'), read(character, 'mid_ultimate')],
  ] as const

  const longRows = [
    [read(ids0Row, 'long_aptitude'), read(character, 'long_aptitude')],
    [read(ids0Row, 'long_weapon'), read(character, 'long_weapon')],
    [read(ids0Row, 'long_role'), read(character, 'long_role')],
    [read(ids0Row, 'long_ultimate1'), read(character, 'long_ultimate1')],
    [read(ids0Row, 'long_ultimate'), read(character, 'long_ultimate')],
  ] as const

  const supportRows = [
    [read(ids0Row, 'support_aptitude'), read(character, 'support_aptitude')],
    [read(ids0Row, 'support_weapon'), read(character, 'support_weapon')],
    [read(ids0Row, 'support_role'), read(character, 'support_role')],
    [read(ids0Row, 'support_ultimate1'), read(character, 'support_ultimate1')],
    [read(ids0Row, 'support_ultimate'), read(character, 'support_ultimate')],
  ] as const

  const signatureWeapon = read(character, 'signature_weapon')
  const weaponImage = read(character, 'wepon_image') || read(character, 'weapon_image')

  const tags = useMemo(
    () =>
      [
        read(character, 'tags1'),
        read(character, 'tags2'),
        read(character, 'tags3'),
        read(character, 'tags4'),
        read(character, 'tags5'),
        read(character, 'tags6'),
        read(character, 'tags7'),
      ].filter(Boolean),
    [character],
  )

  // タグは # 記号を落として、表示用の短いラベルだけ使う
  const randomTags = useMemo(() => {
    return [...tags]
      .map((tag, index) => ({ tag, score: hashText(`${alias}|${index}|${tag}`) }))
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
      .map(({ tag }) => String(tag).replace(/[#＃]/g, '').trim())
      .filter(Boolean)
  }, [tags, alias])

  const tagsOpen = randomTags.length > 0 && openPanels.tags
  
  const conditionRows = [
    ['spawn_condition', read(character, 'spawn_condition')],
    ['best_friend_condition', read(character, 'best_friend_condition')],
    ['romance_route', read(character, 'romance_route')],
    ['common_area', read(character, 'common_area')],
  ] as const

  const hasConditionContent = conditionRows.some(([field]) =>
  Boolean(read(ids0Row, field) && read(character, field)),
)

const conditionsOpen = hasConditionContent && openPanels.conditions

const [dialogueTab, setDialogueTab] = useState<DialogueTab>('other')
  const [dialogueResetKey, setDialogueResetKey] = useState(0)

  // セリフ候補は今後の吹き出し表示用にまとめておく
  const speechPool = useMemo(() => {
    const columns = [
      ['welcome_line', read(character, 'welcome_line')],
      ['idle_line', read(character, 'idle_line')],
      ['talk_1', read(character, 'talk_1')],
      ['talk_2', read(character, 'talk_2')],
      ['talk_3', read(character, 'talk_3')],
      ['favorites', read(character, 'favorites')],
      ['hates', read(character, 'hates')],
      ['likes_people', read(character, 'likes_people')],
      ['dislikes_people', read(character, 'dislikes_people')],
      ['morning_line', read(character, 'morning_line')],
      ['noon_line', read(character, 'noon_line')],
      ['evening_line', read(character, 'evening_line')],
      ['night_line', read(character, 'night_line')],
      ['spring_line_1', read(character, 'spring_line_1')],
      ['spring_line_2', read(character, 'spring_line_2')],
      ['spring_line_3', read(character, 'spring_line_3')],
      ['summer_line_1', read(character, 'summer_line_1')],
      ['summer_line_2', read(character, 'summer_line_2')],
      ['summer_line_3', read(character, 'summer_line_3')],
      ['autumn_line_1', read(character, 'autumn_line_1')],
      ['autumn_line_2', read(character, 'autumn_line_2')],
      ['autumn_line_3', read(character, 'autumn_line_3')],
      ['winter_line_1', read(character, 'winter_line_1')],
      ['winter_line_2', read(character, 'winter_line_2')],
      ['winter_line_3', read(character, 'winter_line_3')],
      ['call_response', read(character, 'call_response')],
      ['invite_fav', read(character, 'invite_fav')],
      ['invite_neutral', read(character, 'invite_neutral')],
      ['invite_disliked', read(character, 'invite_disliked')],
      ['tap', read(character, 'tap')],
      ['tap_spam', read(character, 'tap_spam')],
      ['idle_30s', read(character, 'idle_30s')],
      ['quest_accepted_1', read(character, 'quest_accepted_1')],
      ['quest_accepted_2', read(character, 'quest_accepted_2')],
      ['quest_complete_1', read(character, 'quest_complete_1')],
      ['quest_complete_2', read(character, 'quest_complete_2')],
      ['quest_failed', read(character, 'quest_failed')],
      ['leader_line', read(character, 'leader_line')],
      ['member_good', read(character, 'member_good')],
      ['member_neutral', read(character, 'member_neutral')],
      ['member_bad', read(character, 'member_bad')],
      ['departure', read(character, 'departure')],
      ['enemy_spotted_1', read(character, 'enemy_spotted_1')],
      ['enemy_spotted_2', read(character, 'enemy_spotted_2')],
      ['boss_encounter', read(character, 'boss_encounter')],
      ['tap_voice_1', read(character, 'tap_voice_1')],
      ['tap_voice_2', read(character, 'tap_voice_2')],
      ['tap_voice_3', read(character, 'tap_voice_3')],
      ['free_talk_1', read(character, 'free_talk_1')],
      ['free_talk_2', read(character, 'free_talk_2')],
      ['free_talk_3', read(character, 'free_talk_3')],
      ['dodge_1', read(character, 'dodge_1')],
      ['dodge_2', read(character, 'dodge_2')],
      ['injured_1', read(character, 'injured_1')],
      ['injured_2', read(character, 'injured_2')],
      ['injured_3', read(character, 'injured_3')],
      ['heavy_hit', read(character, 'heavy_hit')],
      ['critical_hit', read(character, 'critical_hit')],
      ['retreat_1', read(character, 'retreat_1')],
      ['retreat_2', read(character, 'retreat_2')],
      ['revive_1', read(character, 'revive_1')],
      ['revive_2', read(character, 'revive_2')],
      ['ally_down_leader', read(character, 'ally_down_leader')],
      ['ally_down_1', read(character, 'ally_down_1')],
      ['ally_down_2', read(character, 'ally_down_2')],
      ['solo_line', read(character, 'solo_line')],
      ['healed_line', read(character, 'healed_line')],
      ['defeated', read(character, 'defeated')],
      ['buff_1', read(character, 'buff_1')],
      ['buff_2', read(character, 'buff_2')],
      ['debuff_1', read(character, 'debuff_1')],
      ['debuff_2', read(character, 'debuff_2')],
      ['skill_1', read(character, 'skill_1')],
      ['skill_2', read(character, 'skill_2')],
      ['skill_3', read(character, 'skill_3')],
      ['ultimate_charge_alt', read(character, 'ultimate_charge_alt')],
      ['ultimate_charge', read(character, 'ultimate_charge')],
      ['perfect_victory', read(character, 'perfect_victory')],
      ['light_damage', read(character, 'light_damage')],
      ['moderate_damage', read(character, 'moderate_damage')],
      ['close_victory', read(character, 'close_victory')],
      ['retreat', read(character, 'retreat')],
      ['special_victory', read(character, 'special_victory')],
      ['who_are_you', read(character, 'who_are_you')],
      ['first_encounter', read(character, 'first_encounter')],
      ['happy_birthday', read(character, 'happy_birthday')],
    ] as const

    return columns
      .filter(([, value]) => exists(value))
      .map(([key, text]) => ({ key, text }))
  }, [character])

  const hasDialogueContent = DIALOGUE_GROUPS.some((group) =>
    group.fields.some((field) => Boolean(read(character, field))),
  )

  const dialogueOpen = hasDialogueContent && openPanels.dialogue

  const allClosed =
    !openPanels.basic &&
    !openPanels.status &&
    !openPanels.gallery &&
    !openPanels.galleryMore &&
!tagsOpen &&
!conditionsOpen &&
!dialogueOpen &&
    !openPanels.backTimeline

  useEffect(() => {
    if (!allClosed) setSpeech(null)
  }, [allClosed])

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      setScrollY(y)
      setScrollMax(max)
      setIsAtBottom(max > 0 && y >= max - 24)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [view])

  useEffect(() => {
    if (isAtBottom) setHasReachedBottom(true)
  }, [isAtBottom])

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

const switchView = (next: 'front' | 'back') => {
  if (timerRef.current) window.clearTimeout(timerRef.current)
  if (view === next) return

  setSpeech(null)
  setNameSwapped(false)
  setHasReachedBottom(false)
  setOpenPanels(INITIAL_OPEN_PANELS)
  setMemoOpen(false)
  setDialogueTab('daily')
  setDialogueResetKey((key) => key + 1)
  window.scrollTo({ top: 0, behavior: 'auto' })

  const nextTransition =
    view === 'front' && next === 'back'
      ? 'toBack'
      : 'toFront'

  setTransition(nextTransition)
  window.setTimeout(() => setView(next), 280)
  timerRef.current = window.setTimeout(() => {
    setTransition(null)
    timerRef.current = null
  }, 580)
}

    const handlePrivatePasswordSubmit = () => {
    const validPasswords = [
      'enoughnt',
      "enoughn't",
      'いなふんと',
      'まだたりんね',
      '未帝鈴音',
      '未帝 鈴音',
    ]

    if (validPasswords.includes(passwordInput.trim())) {
      setPasswordInput('')
      setPasswordError(false)
      setIsPasswordPopupOpen(false)
} else {
  setPasswordInput('')
  setPasswordError(true)
}
}

const handleNameChangerClick = () => {
      setNameSwapped((swapped) => !swapped)
  }

const safeGallery = useMemo(() => gallery ?? [], [gallery])


const passwordPassImage = assetSource(
  read(character, 'pass_image')
)

const passwordType2Candidates = useMemo(() => {
  if (passwordPassImage) return []

  return safeGallery.filter((item) => {
    if (String(item.type) !== '2') return false

    const names = Object.entries(item)
      .filter(([key]) => key.startsWith('ensemble'))
      .map(([, value]) => String(value ?? '').trim())

    return (
      names.includes(String(alias).trim()) ||
      names.includes(String(suggestedAlias).trim()) ||
      String(item.alias ?? '').trim() === String(alias).trim() ||
      String(item.alias ?? '').trim() === String(suggestedAlias).trim()
    ) && Boolean(item.url)
  })
}, [passwordPassImage, safeGallery, alias, suggestedAlias])

const [passwordType2Image, setPasswordType2Image] = useState('')

useEffect(() => {
  if (!isPasswordPopupOpen || passwordPassImage) return

  if (passwordType2Candidates.length === 0) {
    setPasswordType2Image('')
    return
  }

  const randomIndex = Math.floor(
    Math.random() * passwordType2Candidates.length
  )

  setPasswordType2Image(
    assetSource(passwordType2Candidates[randomIndex].url || '')
  )
}, [
  isPasswordPopupOpen,
  passwordPassImage,
  passwordType2Candidates,
])

const passwordImageIsType2 =
  !passwordPassImage && Boolean(passwordType2Image)

const passwordImageSrc =
  passwordPassImage ||
  passwordType2Image ||
  '/あいことば-1.png'

  // 閉じた状態の 4x2 プレビューを安定した順番で作る
  const closedGallerySource = useMemo(() => {
    return safeGallery
      .filter((item) => {
        const names = Object.entries(item)
          .filter(([key]) => key.startsWith('ensemble'))
          .map(([, value]) => String(value ?? '').trim())

        return (
          names.includes(String(alias).trim()) ||
          names.includes(String(suggestedAlias).trim()) ||
          String(item.alias ?? '').trim() === String(alias).trim() ||
          String(item.alias ?? '').trim() === String(suggestedAlias).trim()
        )
      })
      .filter((item) => Number(item.look) === 2)
  }, [safeGallery, alias, suggestedAlias])
  

const closedGallery = useMemo(() => {
  const shuffled = [...closedGallerySource]

  // Fisher-Yates シャッフル
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  return shuffled.slice(0, 8)
}, [closedGallerySource])

  // showmore 展開後のギャラリー一覧
  const openGallery = safeGallery.filter((item) => {
    const names = Object.entries(item)
      .filter(([key]) => key.startsWith('ensemble'))
      .map(([, value]) => String(value ?? '').trim())
    const itemAlias = String(item.alias ?? '').trim()
    return (
      names.includes(String(alias).trim()) ||
      names.includes(String(suggestedAlias).trim()) ||
      itemAlias === String(alias).trim() ||
      itemAlias === String(suggestedAlias).trim()
    )
  })
  const standColorGalleryItem: GalleryRow | null = standColorImage
  ? {
      url: standColorImage,
      urls: null,
      type: null,
      look: null,
      alias: null,
    }
  : null

const galleryPreview = standColorGalleryItem
  ? [standColorGalleryItem, ...closedGallery].slice(0, 8)
  : closedGallery

const galleryOpenItems = standColorGalleryItem
  ? [standColorGalleryItem, ...openGallery]
  : openGallery
  
  const backPortraitStyle: CSSProperties | undefined = backPortrait.reversed
    ? { filter: 'invert(1) hue-rotate(180deg)' }
    : undefined

const selectedGalleryItems = openPanels.galleryMore
  ? galleryOpenItems
  : galleryPreview

const selectedGallerySrc = selectedGallery
  ? assetSource(selectedGallery.url || selectedGallery.urls || '')
  : ''

const selectedGalleryIndex = selectedGallery
  ? selectedGalleryOrder.findIndex((item) => item === selectedGallery)
  : -1

const selectedGalleryIcons = galleryCharacterIcons(selectedGallery)

const standScrollRatio =
    scrollMax > 0 ? clamp(scrollY / scrollMax, 0, 1) : 1
const pageImageSources = useMemo<string[]>(() => {
  return [...new Set([
    ...safeGallery
      .map((item) => gallerySource(item))
      .filter((src): src is string => Boolean(src)),
    frontStandImage,
    frontSymbolImage,
    frontRaceImage,
    backPortrait.src,
  ].filter((src): src is string => Boolean(src)))]
}, [safeGallery, frontStandImage, frontSymbolImage, frontRaceImage, backPortrait.src])

useEffect(() => {
  let cancelled = false

  setImagesReady(false)

  Promise.all(
    pageImageSources.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image()
          img.onload = () => resolve()
          img.onerror = () => resolve()
          img.src = src
        })
    )
  ).then(() => {
    if (!cancelled) setImagesReady(true)
  })

  return () => {
    cancelled = true
  }
}, [pageImageSources]);

  const activeStandImage =
    view === 'back' ? backPortrait.src || frontStandImage : frontStandImage
  // show_hide が 0 のときに裏面で伏せる項目をまとめる
  const showHide = read(character, 'show_hide')
  const hiddenWhenShowHideZero = new Set([
    'age_at_death',
    'intent',
    'premeditation',
    'scars',
    'cause_of_death',
    'reason',
    'weapon_used',
    'killer',
    'motive',
    'awareness_of_death',
    'mood',
  ])

if (!imagesReady) {
  return (
    <main
      aria-live="polite"
      aria-label="読み込み中"
      style={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
       background: loadingBg,
color: loadingFg,
      }}
    >
      {symbolImage ? (
        <span
          aria-hidden="true"
          style={{
            display: 'block',
           width: '85vw',
height: '85vw',
            backgroundColor: color,
            WebkitMaskImage: `url("${toAssetUrl(symbolImage)}")`,
            maskImage: `url("${toAssetUrl(symbolImage)}")`,
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
// animation: 'loadingSpin 2s linear infinite',
          }}
        />
      ) : null}

      <div
        style={{
          display: 'flex',
          marginTop: '80px',
          fontSize: '32px',
          letterSpacing: '.12em',
          color: '#ffffff',
        }}
      >
        {'now loading'.split('').map((char, index) => (
          <span
            key={index}
            style={{
              display: 'inline-block',
              whiteSpace: 'pre',
animationName: 'loadingBounce',
animationDuration: '2.5s',
animationTimingFunction: 'ease-in-out',
animationIterationCount: 'infinite',
              animationDelay: `${index * 0.1}s`,
            }}
          >
            {char}
          </span>
        ))}
      </div>

      <style>{`
        @keyframes loadingSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes loadingBounce {
          0%, 10%, 100% { transform: translateY(0); }
          4% { transform: translateY(-7px); }
        }
      `}</style>
    </main>
  )
}

return (
    <main
      className="mx-auto min-h-screen max-w-screen w-full pt-16"
      onClick={(event) => {
        if (allClosed && !speech && !(event.target as HTMLElement).closest('button, a')) {
          setSpeech(randomPick(speechPool))
        }
      }}
style={{
  ...pageStyle,
  color: 'var(--fg)',
  position: 'relative',
  width: '100vw',
  maxWidth: '100vw',
  minWidth: 0,
  boxSizing: 'border-box',
  overflowX: 'clip',
  minHeight: '110vh',
  paddingInline: '3%',
  paddingBottom: 'calc(max(0px, 20vw) + 0px)',
  background: 'var(--bg)',
}}
    >
      <style>{`@keyframes nameFilmOut{0%{transform:translateY(0);opacity:1}50%{transform:translateY(33.333%);opacity:1}100%{transform:translateY(100%);opacity:0}}@keyframes nameFilmIn{0%{transform:translateY(-100%);opacity:0}50%{transform:translateY(-33.333%);opacity:1}100%{transform:translateY(0);opacity:1}}
@keyframes tagStaggerIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}`}</style>

      {transition === 'toBack' ? (
          // 表→裏の切り替えアニメ
          <div
          className="fixed inset-0 pointer-events-none"
          style={{
            zIndex: 1400,
            background: color,
            animation: 'dripDown .56s ease-out forwards',
          }}
        />
      ) : null}
      

      {transition === 'toFront' ? (
        // 裏→表の切り替えアニメ
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            zIndex: 1400,
            background: colorV,
            clipPath: 'circle(0% at calc(100% - 56px) 90px)',
            animation: 'radialGrow .56s ease-out forwards',
          }}
        />
      ) : null}

<header
  className={[
    'fixed left-0 top-0 border-b border-black/10 transition-all duration-300',
  ].join(' ')}
  style={{
    position: 'fixed',
    left: 0,
    top: 0,
    zIndex: 1000,
    minHeight: '56px',
    width: 'auto',
    overflow: 'visible',
    pointerEvents: 'none',
  }}
>
<div
  className="box-wrap"
  style={{
    position: 'relative',
    width: 'auto',
    height: 'auto',
    marginLeft: '-0.2em',
    marginTop: '2.5em',
    pointerEvents: 'auto',
  }}
>
  <div
    className="flex items-center"
    style={{
      width: '56px',
      height: '56px',
    }}
  >
    <Link
  id="top-logo"
  href="/"
  className="block text-[color:var(--fg)] cursor-default no-underline"
  style={{
    display: 'block',
    position: 'relative',
    width: '112px',
    height: '70px',
    color: 'var(--fg)',
    textDecoration: 'none',
  }}
>
  <MaskIcon
    src={TITLE_LOGO}
    style={{
      width: '112px',
      height: '70px',
    }}
  />
</Link>
  
        </div>
        </div>
      </header>
      <div style={{ height: '56px' }} />

        <ClickableDiv
        style={{
    width: 40,
    height: 40,
    display: 'inline-block',
    position: 'fixed',
    right: '0',
    top: '0',
    zIndex: 1000,
  }}
                 onClick={() => {
              setPasswordInput('')
              setPasswordError(false)
              setIsPasswordPopupOpen(true)
            }}
            className="grid h-7 w-7 place-items-center opacity-25"
            aria-label="パスワード入力"
            
          >
          <span />
          </ClickableDiv>




{isPasswordPopupOpen ? (
  <div
    onClick={() => setIsPasswordPopupOpen(false)}
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 2000,
      display: 'grid',
      placeItems: 'center',
      padding: '28px',
      background: 'rgba(0, 0, 0, 0.2)',
    }}
  >
    <div
      onClick={(event) => event.stopPropagation()}
      style={{
        position: 'relative',
        width: '85vw',
        maxWidth: '620px',
        aspectRatio: '1 / 1',
        boxSizing: 'border-box',
        border: '5px solid var(--fg)',
        borderRadius: '12px',
background: 'rgba(255, 255, 255, 0.78)',
        overflow: 'visible',
        fontFamily: 'inherit',
      }}
    >
{/* 画像＋閉じるボタンを囲む箱 */}
<div
  style={{
  position: 'absolute',
  left: '-12px',
  top: 'calc(-5% - 12px)',
  width: 'calc(106% + 24px)',
  height: 'calc(105% + 24px)',
  boxSizing: 'border-box',
  borderRadius: '12px',
  overflow: 'visible',
  zIndex: 6,
}}
>
  {/* パスワード画像 */}
  <img
    src={passwordImageSrc}
    alt=""
    style={{
      position: 'absolute',
      top: passwordImageIsType2 ? '8.4%' : 0,
      left: 0,
      zIndex: 6,
      width: passwordImageIsType2 ? '94.34%' : '100%',
      height: passwordImageIsType2 ? '51.4%' : '100%',
      objectFit: 'contain',
      objectPosition: 'center top',
      borderRadius: '8px',
      pointerEvents: 'none',
    }}
  />

  {/* 閉じるボタン */}
  <button
    type="button"
    aria-label="閉じる"
    onClick={() => setIsPasswordPopupOpen(false)}
    style={{
      position: 'absolute',
      zIndex: 8,
      top: 0,
      right: '0.94%',
      width: '10.85%',
      aspectRatio: '1 / 1',
      border: '5px solid var(--fg)',
      borderRadius: '50%',
      background: '#fff',
      color: 'var(--fg)',
      fontFamily: 'inherit',
      fontSize: 'clamp(28px, 4vw, 44px)',
      fontWeight: 400,
      lineHeight: 1,
      display: 'grid',
      placeItems: 'center',
      padding: 0,
      cursor: 'pointer',
    }}
  >
    ×
  </button>
</div>

{/* 入力欄の枠（画像より下） */}
<div
  aria-hidden="true"
  style={{
    position: 'absolute',
    zIndex: 3,
    left: '6%',
    top: '60.3%',
    width: '88%',
    height: '16%',
    boxSizing: 'border-box',
    border: '5px solid var(--fg)',
    borderRadius: '10px',
    background: 'rgba(255, 255, 255, 0.78)',
    pointerEvents: 'none',
  }}
/>

{/* 入力操作と文字（画像より上） */}
<input
ref={passwordInputRef}
  className="password-popup-input"
  type="text"
  value={passwordInput}
  onChange={(event) => {
    setPasswordInput(event.target.value)
    setPasswordError(false)
  }}
  onKeyDown={(event) => {
    if (event.key === 'Enter') {
      handlePrivatePasswordSubmit()
    }
  }}
  placeholder={
    passwordError
      ? '見せられないよ'
      : `${firstPersonPronoun || 'わたし'}のコトはもういっぱいわかったでしょう`
  }
  autoComplete="off"
  style={{
    position: 'absolute',
    zIndex: 7,
    left: '6%',
    top: '60.3%',
    width: '88%',
    height: '16%',
    boxSizing: 'border-box',
    padding: '0 4px',
    border: 'none',
    borderRadius: '10px',
    outline: 'none',
    boxShadow: 'none',
    background: 'transparent',
    color: '#000',
    WebkitTextFillColor: '#000',
    caretColor: '#000',
    fontFamily: 'inherit',
fontSize: `${passwordPlaceholderFontSize}px`,
    textAlign: 'center',
  }}
/>

      {/* 送信ボタン */}
      <button
        type="button"
        onClick={handlePrivatePasswordSubmit}
        style={{
          position: 'absolute',
          zIndex: 8,
          left: '6%',
          width: '88%',
          top: '78.3%',
bottom: '2%',
          boxSizing: 'border-box',
          border: '2px solid var(--fg)',
          borderRadius: '8px',
          background: 'var(--fg)',
          color: '#fff',
          fontFamily: 'inherit',
          fontSize: 'clamp(18px, 2.5vw, 26px)',
          fontWeight: 400,
          cursor: 'pointer',
        }}
      >
        送信
      </button>
    </div>
  </div>
) : null}


      {activeStandImage ? (
        <div
          aria-hidden="true"
         style={{
  position: 'fixed',
  top: '-20vh',
  left: '75%',
  height: '130vh',
  zIndex: 0,
  pointerEvents: 'none',
  transform: `translate(-50%, ${-standScrollRatio * 10}vh)`,
  transition: 'transform 0.08s linear',
}}
        >
          <img
            src={activeStandImage}
            alt=""
            style={{
              display: 'block',
              height: '100%',
              width: 'auto',
              maxWidth: 'none',
              objectFit: 'contain',
              pointerEvents: 'none',
              ...(view === 'back' && backPortrait.reversed ? backPortraitStyle : {}),
            }}
          />
        </div>
      ) : null}
{view === 'front' ? (
  <div
    className="grid gap-4"
    style={{
      position: 'relative',
      zIndex: 2,
      width: '100%',
      minWidth: 0,
      maxWidth: '100%',
      boxSizing: 'border-box',
    }}
  >
          <section className="grid gap-4">
            <div className="grid gap-4">
<div
  style={{
    width: '100%',
    paddingLeft: 0,
    marginTop: '0.8em',
  }}
>
  <div
    style={{
      position: 'relative',
      width: '100%',
    }}
  >
<NameSwap
  alias={alias}
  tempSurname={tempSurname}
  givenName={givenName}
  tempSurnamePhonetic={tempSurnamePhonetic}
  givenNamePhonetic={givenNamePhonetic}
  sex={sex}
  suggestedAlias={suggestedAlias}
  symbolImage={frontSymbolImage}
  swapped={nameSwapped}
  onNameChangerClick={handleNameChangerClick}
  showNameChanger={true}
  showSex={false}
  origin={origin}
  aliasOrigin={aliasOrigin}
  underlineUnits={10}
  onSymbolClick={() => switchView('back')}
  />

  {/* あだ名の由来専用スペース */}
  <div
    style={{
  height: '2.448em',
  width: '100%',
  boxSizing: 'border-box',
  paddingLeft: '18px',
  marginTop: '3px',
  fontSize: '0.4em',
  fontWeight: 700,
  lineHeight: 1.2,
  textAlign: 'left',
  overflowWrap: 'anywhere',
  color: 'var(--fg)',
}}
  >
  </div>
</div>
              </div>

            </div>
          </section>

          <SectionToggle
            icon="◀"
            side="left"
            open={openPanels.basic}
            onToggle={() => setOpenPanels((s) => ({ ...s, basic: !s.basic }))}
          >
            <section className="grid gap-3">
{basicRows.map((field) => {
  if (field === 'birth_month') {
    const label = read(ids0Row, 'birth_month') || '誕生日'

    if (!birthMonth && !birthDay && !zodiac) return null

    const zodiacImage = ZODIAC_IMAGES[zodiac]

    return (
      <div key={field} className="profile-row">
        <div className="profile-row__label">
          {label}
        </div>

        <div className="profile-row__value">
          <span>
            {birthMonth}/{birthDay}
          </span>

          {zodiacImage ? (
            <MaskIcon
              src={zodiacImage}
              ariaLabel="星座"
              style={{
                width: '1.15em',
                height: '1.15em',
                color: 'var(--fg)',
                display: 'inline-block',
                marginLeft: '0.35em',
                verticalAlign: 'middle',
              }}
            />
          ) : null}
        </div>
      </div>
    )
  }
  return (
    <DbValueLine
      key={field}
      field={field}
      character={character}
      ids0Row={ids0Row}
      variant="profile"
      labelOverride={field === 'prime_age' ? '年齢' : undefined}
    />
  )
})}
              <PersonalityUnderlineLines character={character} ids0Row={ids0Row} />
            </section>
          </SectionToggle>

          <SectionToggle 
            icon="◀"
            side="left"
            open={openPanels.status}
            hasContent={hasStatusContent}
            allowOverflow
            toggleBehind
            onToggle={() => setOpenPanels((s) => ({ ...s, status: !s.status }))}
          >
            <FrontStatusPanel
              radarItems={radarItems}
              rightBars={rightBars}
              powerRows={powerRows}
              meleeRows={meleeRows}
              midRows={midRows}
              longRows={longRows}
              supportRows={supportRows}
              signatureWeapon={signatureWeapon}
              signatureWeaponLabel={read(ids0Row, 'signature_weapon')}
              weaponImage={weaponImage}
              moreOpen={openPanels.statusMore}
              onToggleMore={() =>
                setOpenPanels((state) => ({ ...state, statusMore: !state.statusMore }))
              }
            />
          </SectionToggle>
          {openPanels.galleryMore ? (
            <FrontGallery
             preview={galleryPreview}
openItems={galleryOpenItems}
              open
              onToggle={() =>
                setOpenPanels((state) => ({ ...state, gallery: true, galleryMore: false }))
              }
onSelect={(item, order) => {
  setSelectedGallery(item)
  setSelectedGalleryOrder(order?.length ? order : galleryOpenItems)
}}
            />
          ) : (
            <SectionToggle
              icon="◀"
              side="left"
              open={openPanels.gallery}
              hasContent={galleryPreview.length > 0 || galleryOpenItems.length > 0}
              onToggle={() => setOpenPanels((state) => ({ ...state, gallery: !state.gallery }))}
            >
              <FrontGallery
                preview={galleryPreview}
openItems={galleryOpenItems}
                open={false}
                onToggle={() =>
                  setOpenPanels((state) => ({ ...state, gallery: false, galleryMore: true }))
                }
onSelect={(item, order) => {
  setSelectedGallery(item)
  setSelectedGalleryOrder(order?.length ? order : galleryOpenItems)
}}
              />
            </SectionToggle>
          )}

          {!openPanels.galleryMore ? (
            <div
style={{
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
containerType: 'inline-size',
  width: '100%',
}}
         >
              {openPanels.tags ? (
                <div
style={{
  position: 'relative',
  left: '50cqw',
  transform: 'translateX(min(0px, calc(50cqw - 100%)))',
  width: 'fit-content',
  maxWidth: 'none',
  marginLeft: '0',
  marginRight: '0',
  display: 'grid',
  justifyItems: 'start',
  gap: '0.4em',
  paddingBottom: '0',
}}                >
{randomTags.map((tag, i) => (
  <div
    key={`${tag}-${i}`}
    style={{
      position: 'relative',
      width: 'fit-content',
      maxWidth: '100%',
padding: '0.3em 3em 0.3em 0.2em',
overflow: 'visible',
      marginBottom: '0',
      boxSizing: 'border-box',
      color: 'var(--bg)',
      whiteSpace: 'nowrap',
      lineHeight: 1,
      opacity: 0,
      animation: `tagStaggerIn 420ms ease-out ${i * 90}ms forwards`,
    }}
  >
  <div
  style={{
    position: 'absolute',
    inset: 0,
    background: 'var(--fg)',
transform: 'skewY(-8deg)',
transformOrigin: 'left center',
    pointerEvents: 'none',
  }}
/>
<span
  style={{
    position: 'relative',
    display: 'block',
    whiteSpace: 'nowrap',
    top: '0em',
    lineHeight: 1,
    zIndex: 1,
    letterSpacing: '-0.12em',
  }}
>
  {('# ' + tag.replace(/^[#＃\s　]+/, '')).split('').map((char, j) => (
    <span
      key={j}
      style={{
        display: 'inline-block',
        position: 'relative',
        left: `${j * 0.12}em`,
        top: `${-j * 0.12}em`,
        transform: 'rotate(1deg)',
transformOrigin: 'left center',      }}
    >
      {char}
    </span>
  ))}
</span>
  </div>
))}           </div>
              ) : null}

{randomTags.length > 0 && (
  <ClickableDiv
    onClick={() =>
      setOpenPanels((s) => ({ ...s, tags: !s.tags }))
    }
    ariaLabel={tagsOpen ? 'タグを閉じる' : 'タグを開く'}
    style={{
      position: 'absolute',
      right: 0,
      top: tagsOpen ? 'auto' : 0,
      bottom: tagsOpen ? 3.5 : 'auto',
      zIndex: 2,
      width: '1.15em',
      height: '1.15em',
      flexShrink: 0,
      display: 'grid',
      placeItems: 'center',
      background: 'transparent',
      border: 0,
      cursor: 'pointer',
    }}
  >
    <span
      aria-hidden="true"
      style={{
        display: 'block',
        width: '1.15em',
        height: '1.15em',
        backgroundColor: 'var(--fg)',
        WebkitMaskImage: "url('/triangle.png')",
        maskImage: "url('/triangle.png')",
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        transition: 'transform 300ms ease',
        transform: tagsOpen
          ? 'none'
          : 'translateX(0.2em) scaleX(-1)',
      }}
    />
  </ClickableDiv>
)}
              {!openPanels.tags && (
                <div style={{ height: '8vh' }} />
              )}
            </div>
          ) : null}

<SectionToggle
  icon="▶"
  side="right"
  open={conditionsOpen}
  hasContent={hasConditionContent}
    onToggle={() => setOpenPanels((s) => ({ ...s, conditions: !s.conditions }))}
>
<section className="condition-area">
  {conditionRows.map(([field]) => {
    const label = read(ids0Row, field)
    const value = read(character, field)

    if (!label || !value) return null

    return (
      <div className="condition-row" key={field}>
        <span className="condition-row__name">
          {label}
        </span>

        <span className="condition-row__separator">
          ：
        </span>

        <span className="condition-row__value">
          {value as React.ReactNode}
        </span>
      </div>
    )
  })}
</section>
</SectionToggle>
<SectionToggle
            icon="◀"
            side="left"
open={dialogueOpen}
hasContent={hasDialogueContent}
            onToggle={() => {
if (openPanels.dialogue) {
  setDialogueTab('other')
  setDialogueResetKey((key) => key + 1)
}
              setOpenPanels((s) => ({ ...s, dialogue: !s.dialogue }))
            }}
          >
            <section className="grid gap-3">
              <DialogueFrame
                activeTab={dialogueTab}
                onTabChange={setDialogueTab}
                character={character}
                ids0Row={ids0Row}
                resetKey={dialogueResetKey}
              />
              {false ? <>
              <div className="grid gap-3 md:grid-cols-[132px_1fr] md:items-start">
                <div className="grid gap-2">
                  {[
                    ['daily', '日常'],
                    ['season', '時候'],
                    ['room', '部屋'],
                    ['quest', '依頼'],
                    ['battle', '戦闘'],
                    ['other', 'その他'],
                  ].map(([key, label]) => (
                    <ClickableDiv
                      key={key}
                       
                      onClick={() => setDialogueTab(key as typeof dialogueTab)}
                      className={[
                        'rounded-[14px] px-3 py-2 text-left text-[12px] font-bold transition-colors',
                        dialogueTab === key
                          ? 'bg-[color:var(--fg)] text-[color:var(--bg)]'
                          : 'bg-black/10 text-current',
                      ].join(' ')}
                    >
                      {label}
                    </ClickableDiv>
                  ))}
                </div>

                <div className="grid gap-2">
                  {dialogueTab === 'daily' && (
                    <>
                      <ValueLine label="初対面" value={read(character, 'welcome_line')} />
                      <ValueLine label="放置" value={read(character, 'idle_line')} />
                      <ValueLine label="雑談1" value={read(character, 'talk_1')} />
                      <ValueLine label="雑談2" value={read(character, 'talk_2')} />
                      <ValueLine label="雑談3" value={read(character, 'talk_3')} />
                      <ValueLine label="好き" value={read(character, 'favorites')} />
                      <ValueLine label="嫌い" value={read(character, 'hates')} />
                      <ValueLine label="好意的な人" value={read(character, 'likes_people')} />
                      <ValueLine label="苦手な人" value={read(character, 'dislikes_people')} />
                    </>
                  )}

                  {dialogueTab === 'other' && (
                    <>
                      <ValueLine label="朝" value={read(character, 'morning_line')} />
                      <ValueLine label="昼" value={read(character, 'noon_line')} />
                      <ValueLine label="夕" value={read(character, 'evening_line')} />
                      <ValueLine label="深夜" value={read(character, 'night_line')} />
                      <ValueLine label="春1" value={read(character, 'spring_line_1')} />
                      <ValueLine label="春2" value={read(character, 'spring_line_2')} />
                      <ValueLine label="春3" value={read(character, 'spring_line_3')} />
                      <ValueLine label="夏1" value={read(character, 'summer_line_1')} />
                      <ValueLine label="夏2" value={read(character, 'summer_line_2')} />
                      <ValueLine label="夏3" value={read(character, 'summer_line_3')} />
                      <ValueLine label="秋1" value={read(character, 'autumn_line_1')} />
                      <ValueLine label="秋2" value={read(character, 'autumn_line_2')} />
                      <ValueLine label="秋3" value={read(character, 'autumn_line_3')} />
                      <ValueLine label="冬1" value={read(character, 'winter_line_1')} />
                      <ValueLine label="冬2" value={read(character, 'winter_line_2')} />
                      <ValueLine label="冬3" value={read(character, 'winter_line_3')} />
                    </>
                  )}

                  {dialogueTab === 'room' && (
                    <>
                      <ValueLine label="呼ばれた時" value={read(character, 'call_response')} />
                      <ValueLine label="招待(好き)" value={read(character, 'invite_fav')} />
                      <ValueLine label="招待(普通)" value={read(character, 'invite_neutral')} />
                      <ValueLine label="招待(苦手)" value={read(character, 'invite_disliked')} />
                      <ValueLine label="タップ" value={read(character, 'tap')} />
                      <ValueLine label="連打" value={read(character, 'tap_spam')} />
                      <ValueLine label="放置30秒" value={read(character, 'idle_30s')} />
                    </>
                  )}

                  {dialogueTab === 'quest' && (
                    <>
                      <ValueLine label="依頼受領1" value={read(character, 'quest_accepted_1')} />
                      <ValueLine label="依頼受領2" value={read(character, 'quest_accepted_2')} />
                      <ValueLine label="依頼達成1" value={read(character, 'quest_complete_1')} />
                      <ValueLine label="依頼達成2" value={read(character, 'quest_complete_2')} />
                      <ValueLine label="依頼失敗" value={read(character, 'quest_failed')} />
                    </>
                  )}

                  {dialogueTab === 'battle' && (
                    <>
                      <ValueLine label="隊長" value={read(character, 'leader_line')} />
                      <ValueLine label="組員(良)" value={read(character, 'member_good')} />
                      <ValueLine label="組員(普)" value={read(character, 'member_neutral')} />
                      <ValueLine label="組員(悪)" value={read(character, 'member_bad')} />
                      <ValueLine label="出発" value={read(character, 'departure')} />
                      <ValueLine label="見敵1" value={read(character, 'enemy_spotted_1')} />
                      <ValueLine label="見敵2" value={read(character, 'enemy_spotted_2')} />
                      <ValueLine label="ボス" value={read(character, 'boss_encounter')} />
                      <ValueLine label="タップ1" value={read(character, 'tap_voice_1')} />
                      <ValueLine label="タップ2" value={read(character, 'tap_voice_2')} />
                      <ValueLine label="タップ3" value={read(character, 'tap_voice_3')} />
                      <ValueLine label="自由1" value={read(character, 'free_talk_1')} />
                      <ValueLine label="自由2" value={read(character, 'free_talk_2')} />
                      <ValueLine label="自由3" value={read(character, 'free_talk_3')} />
                      <ValueLine label="回避1" value={read(character, 'dodge_1')} />
                      <ValueLine label="回避2" value={read(character, 'dodge_2')} />
                      <ValueLine label="怪我1" value={read(character, 'injured_1')} />
                      <ValueLine label="怪我2" value={read(character, 'injured_2')} />
                      <ValueLine label="怪我3" value={read(character, 'injured_3')} />
                      <ValueLine label="大ダメ" value={read(character, 'heavy_hit')} />
                      <ValueLine label="会心" value={read(character, 'critical_hit')} />
                      <ValueLine label="撤退1" value={read(character, 'retreat_1')} />
                      <ValueLine label="撤退2" value={read(character, 'retreat_2')} />
                      <ValueLine label="蘇生1" value={read(character, 'revive_1')} />
                      <ValueLine label="蘇生2" value={read(character, 'revive_2')} />
                      <ValueLine label="味方戦闘不能(隊長)" value={read(character, 'ally_down_leader')} />
                      <ValueLine label="味方戦闘不能1" value={read(character, 'ally_down_1')} />
                      <ValueLine label="味方戦闘不能2" value={read(character, 'ally_down_2')} />
                      <ValueLine label="単騎" value={read(character, 'solo_line')} />
                      <ValueLine label="回復" value={read(character, 'healed_line')} />
                      <ValueLine label="戦闘不能" value={read(character, 'defeated')} />
                      <ValueLine label="バフ1" value={read(character, 'buff_1')} />
                      <ValueLine label="バフ2" value={read(character, 'buff_2')} />
                      <ValueLine label="デバフ1" value={read(character, 'debuff_1')} />
                      <ValueLine label="デバフ2" value={read(character, 'debuff_2')} />
                      <ValueLine label="スキル1" value={read(character, 'skill_1')} />
                      <ValueLine label="スキル2" value={read(character, 'skill_2')} />
                      <ValueLine label="スキル3" value={read(character, 'skill_3')} />
                      <ValueLine label="ウルト蓄積1" value={read(character, 'ultimate_charge_alt')} />
                      <ValueLine label="ウルト蓄積" value={read(character, 'ultimate_charge')} />
                      <ValueLine label="完全勝利" value={read(character, 'perfect_victory')} />
                      <ValueLine label="損害軽微" value={read(character, 'light_damage')} />
                      <ValueLine label="損害中" value={read(character, 'moderate_damage')} />
                      <ValueLine label="辛勝" value={read(character, 'close_victory')} />
                      <ValueLine label="撤退" value={read(character, 'retreat')} />
                      <ValueLine label="特殊勝利" value={read(character, 'special_victory')} />
                    </>
                  )}

                  {dialogueTab === 'other' && (
                    <>
                      <ValueLine label="誰" value={read(character, 'who_are_you')} />
                      <ValueLine label="初対面" value={read(character, 'first_encounter')} />
                      <ValueLine label="誕生日" value={read(character, 'happy_birthday')} />
                    </>
                  )}
                </div>
              </div>
              </> : null}
            </section>
          </SectionToggle>

  <div
  style={{
    position: 'relative',
paddingBottom: '0px',
  }}
>
    {speech ? (
      <SpeechBubble
        source={read(ids0Row, speech.key) || speech.key}
        text={speech.text}
      />
    ) : null}
<section
  className="related-area overflow-x-auto"
  style={{
    marginRight: '0px',
    marginTop: '0vh',
  }}
>
  <RelatedBubble items={displayCards} />
</section>
</div>
        </div>
      ) : null}

{view === 'back' ? (
  <div
className="back-page-content grid gap-4"
style={{
  position: 'relative',
  zIndex: 2,
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  width: '100%',
  maxWidth: '100%',
  minWidth: 0,
  marginLeft: 'auto',
  marginRight: 'auto',
  paddingLeft: 0,
  paddingRight: 0,
  boxSizing: 'border-box',
  overflowX: 'clip',
}}  >          <section className="grid gap-4">
            <div className="grid gap-4">
              <div
                style={{
                  width: '100%',
                  paddingLeft: 0,
                  marginTop: '0.8em',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                  }}
                >
                  <NameSwap
                    alias={alias}
                    tempSurname={surname}
                    givenName={givenName}
                    tempSurnamePhonetic={surnamePhonetic}
                    givenNamePhonetic={givenNamePhonetic}
                    sex={sex}
                    suggestedAlias={suggestedAlias}
                    symbolImage={frontSymbolImage}
                    swapped
                    showNameChanger={false}
                    nameOrigin={nameOrigin}
                    showSex={true}
                    underlineUnits={10}
                    onSymbolClick={() => switchView('front')}
                  />

                  {/* 名前の由来専用スペース */}
                  <div
                   style={{
  height: '2.448em',
  width: '100%',
  boxSizing: 'border-box',
  paddingLeft: '18px',
  marginTop: '3px',
  fontSize: '0.4em',
  fontWeight: 700,
  lineHeight: 1.2,
  textAlign: 'left',
  overflowWrap: 'anywhere',
  color: 'var(--fg)',
}}
                  >
                  </div>
                </div>
              </div>
            </div>
           
<div
  className="back-profile-layout"
  style={{
    display: 'grid',
    gridTemplateColumns: '8.5em minmax(0, 1fr)',
    columnGap: '1em',
    rowGap: '.35em',
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
  }}
>
  <div className="back-species">
    <div
      style={{
        position: 'relative',
        width: '8.5em',
        aspectRatio: '1 / 1',
        border: '2px solid var(--fg)',
        borderRadius: '.8em',
        display: 'grid',
        placeItems: 'center',
        overflow: 'hidden',
        background: 'color-mix(in srgb, var(--bg) 20%, transparent)',
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: '.45em',
          top: '.35em',
          fontSize: '.78em',
          fontWeight: 700,
        }}
      >
        {read(character, 'race')}
      </span>

      {frontRaceImage ? (
        <MaskIcon
          src={frontRaceImage}
          style={{
            height: '6.5em',
            width: '6.5em',
            color: 'var(--fg)',
            transform: 'translateY(0.3em)',
          }}
        />
      ) : null}
    </div>
  </div>

  <BackProfileDynamic
    character={character}
    ids0Row={ids0Row}
    showHide={showHide}
    hiddenWhenShowHideZero={hiddenWhenShowHideZero}
  />
</div>



{/* かぞく：初期表示 */}
<div className="grid gap-3 family-profile-fields">
  <DbValueLine
    field="family"
    character={character}
    ids0Row={ids0Row}
    variant="familyBlurrybox2"
  />
</div>
</section>

{/* かぞくのショウモア */}
{[
  'background',
  'before_birth',
  'infancy',
  'early_childhood',
  'late_childhood',
  'school_age',
  'adolescence',
  'youth',
  'young_adult',
  'mature_adult',
  'middle_age',
  'late_middle_age',
  'elderly',
  'advanced_age',
].some((field) => Boolean(read(character, field))) ? (
<div
  style={{
    display: 'flex',
    justifyContent: 'flex-end',
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    margin: 0,
    padding: 0,
  }}
>
  <ShowMoreToggle
        open={openPanels.backTimeline}
      onToggle={() =>
        setOpenPanels((state) => ({
          ...state,
          backTimeline: !state.backTimeline,
        }))
      }
    />
  </div>
) : null}

{openPanels.backTimeline ? (
  <div className="grid gap-3 family-profile-fields">
    {[
      'background',
      'before_birth',
      'infancy',
      'early_childhood',
      'late_childhood',
      'school_age',
      'adolescence',
      'youth',
      'young_adult',
      'mature_adult',
      'middle_age',
      'late_middle_age',
      'elderly',
      'advanced_age',
    ].map((field) => (
      <DbValueLine
        key={field}
        field={field}
        character={character}
        ids0Row={ids0Row}
        variant="familyBlurrybox4"
      />
    ))}

<div
  style={{
    display: 'flex',
    justifyContent: 'flex-end',
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    margin: 0,
    padding: 0,
  }}
>
        <ClickableDiv
        onClick={() =>
          setOpenPanels((state) => ({
            ...state,
            backTimeline: false,
          }))
        }
        className="flex items-center justify-center"
        ariaLabel="年表を閉じる"
      >
        <MaskIcon
          src={SHOWMORE_DOWN}
          style={{ width: 48, height: 48, color: 'var(--fg)' }}
        />
      </ClickableDiv>
    </div>
  </div>
) : null}



{/* すき・きらい */}
<div className="likes-dislikes-section">

  {/* 展開中のアッパー：好き・嫌いより上 */}
  {openPanels.likesMore ? (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        width: '100%',
      }}
    >
      <ClickableDiv
        onClick={() =>
          setOpenPanels((state) => ({
            ...state,
            likesMore: false,
          }))
        }
        className="flex items-center justify-center"
        ariaLabel="好き・嫌いを閉じる"
      >
        <MaskIcon
          src={SHOWMORE_UP}
          style={{ width: 48, height: 48, color: 'var(--fg)' }}
        />
      </ClickableDiv>
    </div>
  ) : null}

  <div className="likes-dislikes-grid">
    <DbValueLine
      field="likes"
      character={character}
      ids0Row={ids0Row}
      variant="likesDislikes"
    />
    <DbValueLine
      field="dislikes"
      character={character}
      ids0Row={ids0Row}
      variant="likesDislikes"
    />
  </div>

  {(
    Boolean(read(character, 'likes')) ||
    Boolean(read(character, 'dislikes')) ||
    Boolean(read(character, 'ideal_type')) ||
    Boolean(read(character, 'disliked_type'))
  ) ? (
    !openPanels.likesMore ? (
      <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
        <ShowMoreToggle
          open={false}
          onToggle={() =>
            setOpenPanels((state) => ({
              ...state,
              likesMore: true,
            }))
          }
        />
      </div>
    ) : (
      <>
        {/* タイプ */}
        <div
className="likes-dislikes-grid likes-dislikes-grid--type"
style={{ marginTop: '1.5em' }}
        >
          <DbValueLine
            field="ideal_type"
            character={character}
            ids0Row={ids0Row}
            variant="likesDislikes"
          />
          <DbValueLine
            field="disliked_type"
            character={character}
            ids0Row={ids0Row}
            variant="likesDislikes"
          />
        </div>

        {/* ダウナー */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <ClickableDiv
            onClick={() =>
              setOpenPanels((state) => ({
                ...state,
                likesMore: false,
              }))
            }
            className="flex items-center justify-center"
            ariaLabel="好き・嫌いを閉じる"
          >
            <MaskIcon
              src={SHOWMORE_DOWN}
              style={{ width: 48, height: 48, color: 'var(--fg)' }}
            />
          </ClickableDiv>
        </div>
      </>
    )
  ) : null}
</div>

{/* プライベートから移設した項目 */}
<div className="grid gap-3">

{/* 過剰・不足 */}
<div className="grid gap-3 family-profile-fields">
  {['excess', 'lacking']
    .filter((field) => read(character, field))
    .map((field) => (
      <DbValueLine
        key={field}
        field={field}
        character={character}
        ids0Row={ids0Row}
        variant="familyBlurrybox4"
      />
    ))}
</div>

  {[
    'self_rating',
    'reputation',
  ]
    .filter((field) => read(character, field))
    .map((field) => (
      <DbValueLine
        key={field}
        field={field}
        character={character}
        ids0Row={ids0Row}
        variant={
          ['self_rating', 'reputation'].includes(field)
            ? 'selfRatingBox'
            : 'blurrybox3'
        }
      />
    ))}
</div>


{/* メモ */}
{read(character, 'memo') ? (
  <section
    style={{
      display: 'grid',
      rowGap: '0.2rem',
      width: '100%',
      color: 'var(--fg)',
    }}
  >
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '1.5em',
        flexShrink: 0,
      }}
    >
      <ClickableDiv
        onClick={() => setMemoOpen((open) => !open)}
        ariaLabel={memoOpen ? 'メモを閉じる' : 'メモを開く'}
        style={{
          position: 'absolute',
          top: '0.25em',
          right: 0,
          width: '1.15em',
          height: '1.15em',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            display: 'block',
            width: '1.15em',
            height: '1.15em',
            backgroundColor: 'var(--fg)',
            WebkitMaskImage: "url('/triangle.png')",
            maskImage: "url('/triangle.png')",
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
            transition: 'transform 300ms ease',
            transform: memoOpen
              ? 'none'
              : 'translateX(-0.2em) scaleX(-1)',
          }}
        />
      </ClickableDiv>
    </div>

    <div
      className="grid overflow-hidden"
      style={{
        gridTemplateRows: memoOpen ? '1fr' : '0fr',
        opacity: memoOpen ? 1 : 0,
        transform: 'translateX(0)',
        transition: 'grid-template-rows 500ms ease-out, opacity 350ms ease-out',
        position: 'relative',
        zIndex: 1,
        overflow: 'hidden',
      }}
    >
      <div className="min-h-0" style={{ overflow: 'hidden' }}>
        <div
          style={{
            width: '93%',
            marginInline: 'auto',
            boxSizing: 'border-box',
            position: 'relative',
            border: '3px solid var(--fg)',
            borderRadius: '1em',
            padding: '0 1em 1em',
            color: 'var(--fg)',
            background: 'color-mix(in srgb, var(--bg) 55%, transparent)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
            overflow: 'hidden',
          }}
        >
<div
  style={{
    position: 'relative',
    display: 'grid',
    placeItems: 'center',
    textAlign: 'center',
    fontSize: 'clamp(40px, 7vw, 52px)',
    fontWeight: 900,
    lineHeight: 1.2,
    padding: '.2em 0',
    borderBottom: '3px solid var(--fg)',
  }}
>
  {/* 外側の文字色の縁 */}
  <span
    aria-hidden="true"
    style={{
      position: 'absolute',
      inset: 0,
      display: 'grid',
      placeItems: 'center',
      color: 'var(--bg)',
      WebkitTextStroke: '6px var(--fg)',
      paintOrder: 'stroke fill',
    }}
  >
    メモ
  </span>

  {/* 内側の背景色の縁 */}
  <span
    aria-hidden="true"
    style={{
      position: 'absolute',
      inset: 0,
      display: 'grid',
      placeItems: 'center',
      color: 'var(--bg)',
      WebkitTextStroke: '1px var(--bg)',
      paintOrder: 'stroke fill',
    }}
  >
    メモ
  </span>

  {/* 文字本体 */}
  <span style={{ color: 'var(--bg)' }}>
    メモ
  </span>
</div>
          <div
            style={{
              minHeight: '8em',
              marginInline: 0,
              padding: '.15em 1em 0',
              boxSizing: 'border-box',
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
              lineHeight: '1.35em',
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent 0, transparent calc(1.35em - 1px), var(--fg) calc(1.35em - 1px), var(--fg) 1.35em)',
              backgroundPosition: '0 0',
            }}
          >
            {'\n'}
            {read(character, 'memo')}
          </div>
        </div>
      </div>
    </div>
  </section>
) : null}

</div>
) : null}

      {/* PAGEUP は中央下。小さな小咄ボタンは右下に置く */}
      {scrollY > 2 ? <div
        className="flex flex-col items-center gap-2"
        style={{
          position: 'fixed',
          left: '50%',
          bottom: '16px',
          transform: 'translateX(-50%)',
          zIndex: 1000,
        }}
      >
<ClickableDiv
  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
  className="page-up"
  ariaLabel="上へ戻る"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 2000 2000"
    aria-hidden="true"
    style={{
      display: 'block',
      width: '85%',
      height: '85%',
      overflow: 'visible',
    }}
  >
<defs>
  <path
    id="page-up-shape"
    d="M992.5 252.3c-2.2.8-5.4 2.2-7 3.3-5.4 3.4-950.9 743.5-953.3 746-1.7 2-2.2 3.7-2.2 8.4 0 5.4.2 6 3.6 9 2 1.7 4.8 3.7 6.3 4.3 2 .9 61.1 1.3 245.3 1.5l242.8.2.2 161.3.3 161.2 2.3 5.6c4.5 11.3 13.1 17.8 26.2 19.9 9.1 1.4 876 1.4 884.9-.1 13.3-2.1 22.2-8.7 26.6-19.5 2-4.8 2-7.5 2.3-166.6l.2-161.8 243.3-.2 243.2-.3 4.6-2.3c7.1-3.5 8.4-5.4 8.4-12.4 0-5.5-.2-6.2-3.5-9.1-9.7-8.8-949.8-743.6-954.5-746.1-6.4-3.4-13.9-4.2-20-2.3M553 1463.4c-8.6 2.4-13.6 6-18.3 13.2-5 7.6-5.7 13.1-5.7 46.1 0 31.8.6 37.5 4.6 45.4 4.8 9.6 13.5 14.6 27.7 16 12.3 1.1 865.3 1.1 877.5-.1 15.7-1.5 24.4-7.4 29.4-19.9 2.2-5.4 2.3-6.6 2.3-41.1v-35.5l-2.9-6.3c-4-8.5-10.7-14.5-19.3-17.2-6.5-2-8.5-2-448.7-1.9-350.2.1-443 .3-446.6 1.3"
  />
  <clipPath id="page-up-clip">
    <use href="#page-up-shape" />
  </clipPath>
</defs>

<use
  href="#page-up-shape"
  fill="var(--bg)"
  stroke="var(--fg)"
  strokeWidth="90"
  strokeLinejoin="round"
  strokeLinecap="round"
  clipPath="url(#page-up-clip)"
/>
  </svg>
</ClickableDiv>
      </div> : null}

           {/*
      {hasReachedBottom ? <div
        id="bottom-images"
        className="overflow-visible"
        style={{
          position: 'fixed',
          right: '16px',
          bottom: '45%',
          zIndex: 1000,
          pointerEvents: 'auto',
        }}
      >
        <a
          id="smalltalk"
          href="#smalltalk"
          style={{ color: 'var(--fg)' }}
          className="inline-flex items-center gap-1 text-[5px] font-bold tracking-[0.08em]"
        >
          <MaskIcon
            src={KOBANASHI}
            style={{
              width: '10em',
              height: '10em',
              color: 'currentColor',
            }}
          />
        </a>
      </div> : null}
      */}


{!commentDismissed ? (
  <div
    ref={commentBoxRef}
    style={{
      position: 'fixed',
      left: '18px',
      bottom: '20px',
      zIndex: 1200,
    }}
  >
    {!commentOpen ? (
      <button
        type="button"
        aria-label="コメントを書く"
        onClick={() => {
          setCommentDraft('')
          setCommentTags([suggestedAlias])
          setCommentTagInput('')
          setCommentAddingTag(false)
          setCommentEditing(true)
          setCommentOpen(true)
        }}
        style={{
          width: 54,
          height: 54,
          borderRadius: '50%',
          background: '#fff',
          border: '2px solid var(--fg)',
          color: 'var(--fg)',
          cursor: 'pointer',
          position: 'relative',
        }}
      >
        <span
style={{
  position: 'absolute',
  left: -5,
  bottom: 5,
  width: 18,
  height: 11,
  background: '#fff',
  borderLeft: '2px solid var(--fg)',
  borderBottom: '2px solid var(--fg)',
  transform: 'skew(-55deg) rotate(-5deg)',
  transformOrigin: 'center',
}}
        />
      </button>
    ) : (
      <div
        style={{
          position: 'relative',
          width: 'min(78vw, 340px)',
          maxHeight: '40vh',
          padding: '15px 8px 2px',
          boxSizing: 'border-box',
          background: '#fff',
          border: '2px solid var(--fg)',
          borderRadius: 18,
          color: '#000',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <button
          type="button"
          aria-label="コメント欄を閉じる"
          onClick={() => {
            closeComment()
          }}
          style={{
            position: 'absolute',
            top: -12,
            right: -12,
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: '#fff',
            color: 'var(--fg)',
            border: '2px solid var(--fg)',
            fontSize: 23,
            lineHeight: 1,
            cursor: 'pointer',
            zIndex: 20,
          }}
        >
          ×
        </button>

        {/* ハッシュタグ枠 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 7,
            columnGap: 12,

            padding: '7px 0px 7px 10px',
            background: '#eeeeee',
            borderRadius: 9,
            marginRight: 20,
            minHeight: 36,
            boxSizing: 'border-box',
            marginTop: -4,
          }}
                  >
          {commentTags.map((tag, index) => (
            <div
              key={`${tag}-${index}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                color: '#000',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <span>#{tag}</span>
              <button
                type="button"
                aria-label="ハッシュタグを削除"
                onClick={() => removeCommentTag(index)}
                style={{
                  border: 0,
                  background: 'transparent',
                  color: '#666',
                  fontSize: 17,
                  padding: '0 2px',
                  cursor: 'pointer',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </div>
          ))}

          {(commentTags.length === 0 || commentAddingTag) && (
            <div style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 65 }}>
              <span style={{ color: '#000', fontSize: 14 }}>#</span>
              <input
                autoFocus={commentAddingTag}
                value={commentTagInput}
                onChange={event => setCommentTagInput(event.target.value)}
                onBlur={() => {
                  if (commentTagInput.trim()) {
                    addCommentTag()
                  } else {
                    setCommentTagInput('')
                    setCommentAddingTag(false)
                  }
                }}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addCommentTag()
                  }
                }}
                placeholder="ハッシュタグ"
                style={{
                  width: '100%',
                  minWidth: 0,
                  border: 0,
                  outline: 'none',
                  background: 'transparent',
                  color: '#000',
                  fontSize: 13,
                }}
              />
                          </div>
          )}

          {commentTags.length > 0 && !commentAddingTag && (
            <button
              type="button"
              aria-label="ハッシュタグを追加"
              onClick={() => setCommentAddingTag(true)}
              style={{
                marginLeft: 'auto',
                border: 0,
                background: 'transparent',
                color: '#000',
                fontSize: 21,
                lineHeight: 1,
                cursor: 'pointer',
                padding: '0 5px',
              }}
            >
              +
            </button>
          )}
        </div>

        {/* コメント本文 */}
        <textarea
          autoFocus
          value={commentDraft}
          onChange={event => {
            const textarea = event.currentTarget
            setCommentDraft(textarea.value)

            // 入力内容に合わせて高さを調整
            textarea.style.height = '50px'
            const maxHeight = Math.max(
              50,
              window.innerHeight * 0.4 - 105
            )
            textarea.style.height = `${Math.min(
              textarea.scrollHeight,
              maxHeight
            )}px`
          }}
          placeholder="コメントを入力"
          maxLength={1000}
          style={{
            display: 'block',
            width: '100%',
            height: 50,
            minHeight: 50,
            maxHeight: 'calc(40vh - 105px)',
            overflowY: 'auto',
            resize: 'none',
            padding: '2px 0',
            border: 0,
            outline: 'none',
            background: 'transparent',
            color: '#000',
            font: 'inherit',
            fontSize: 15,
            lineHeight: 1.7,
            boxSizing: 'border-box',
            flex: '0 1 auto',
          }}
        />
                {/* 送信エリア */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexShrink: 0,
            marginTop: 0,
            paddingTop: 8,
            background: '#fff',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontSize: 12,
                color: commentLength > 140 ? '#d00' : '#666',
                lineHeight: '38px',
                whiteSpace: 'nowrap',
              }}
            >
              残り {140 - commentLength} 文字
            </span>

            {commentLength > 140 && (
              <button
                type="button"
                onClick={() => {
                  setCommentDraft(prev =>
                    Array.from(prev).slice(0, 140).join('')
                  )
                }}
                style={{
                  border: 0,
                  borderRadius: 6,
                  background: '#eeeeee',
                  color: '#000',
                  fontSize: 11,
                  padding: '5px 8px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                超過文字を消す
              </button>
            )}
          </div>
          <button
            type="button"
            disabled={commentSending}
            onClick={sendCharacterComment}
            aria-label="コメントを送信"
            style={{
              width: 38,
              height: 38,
              flexShrink: 0,
              border: 0,
              borderRadius: '50%',
              background: 'transparent',
              color: 'var(--fg)',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
              style={{ display: 'block' }}
            >
              <path
                d="M2 2 L23 12 L2 22 L6 13 L15 12 L6 11 Z"
                fill="currentColor"
              />
            </svg>
          </button>
        </div>
              </div>
    )}
  </div>
) : null}

      {selectedGallerySrc ? (
<GalleryLightbox
  src={selectedGallerySrc}
  onClose={() => setSelectedGallery(null)}
backdropColor={view === 'front' ? colorV : view === 'back' ? color : '#ffffff'}
arrowColor={color}
characterColor={color}
  characterIcons={selectedGalleryIcons}
  onNavigate={(direction) => {
  if (!selectedGalleryOrder.length) return

  const current = selectedGalleryIndex >= 0 ? selectedGalleryIndex : 0
  const next =
    (current + direction + selectedGalleryOrder.length) %
    selectedGalleryOrder.length

  setSelectedGallery(selectedGalleryOrder[next])
}}
/>      ) : null}
</main>
  )
}