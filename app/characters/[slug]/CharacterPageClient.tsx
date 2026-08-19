// app/characters/[slug]/CharacterPageClient.tsx
/*見れてたら「にゃんこかわいい」って言ってね*/
'use client' // Next.jsのClient Componentとして実行

// Next.jsのページ遷移用コンポーネント
import Link from 'next/link'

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

// 関連キャラクターカード
type RelatedCard = {
  label: string      // 表示名
  subLabel?: string  // 補足説明
  href?: string | null // 遷移先
   color?: string
}

// 吹き出し用セリフ
type Speech = {
  key: string  // セリフの種類
  text: string // セリフ本文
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
const SHOWMORE_UP =
'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/showmore_upper.svg'
const SHOWMORE_DOWN =
'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/showmore_downer.svg'
const PAGE_UP =
'https://pzrdpwkoewnlwzgzpglv.supabase.co/storage/v1/object/public/characters/images/any/pageup.svg'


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
  if (text === '' || text === '-' || text === '－') return ''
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

function buildOriginHref(origin: string) {// 親の値探し
  if (!origin) return ''
  if (origin.startsWith('http://') || origin.startsWith('https://')) return origin
  if (origin.startsWith('/')) return origin
  return `/characters/${origin}`
}

function MaskIcon({
  id,
  src, // マスクとして使う画像(SVGなど)のURL
  className = '', // 追加のCSSクラス
  style, // 呼び出し元から渡されるスタイル
  ariaLabel, // スクリーンリーダー向けラベル
}: { 
  src: string
  id?: string
  class?: string
  className?: string
  style?: CSSProperties
  ariaLabel?: string
}) {
  return (
    <span
      id={id}
      // ariaLabelがない場合は支援技術から隠す
      aria-hidden={!ariaLabel}
      // スクリーンリーダー用の名称
      aria-label={ariaLabel}
      className={className}
      style={{  
        // width / height を効かせるため
        display: 'inline-block',
        // アイコンの色。currentColor = CSSのcolor値
        backgroundColor: 'currentColor',
        // src画像をマスクとして使用
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        // アイコンを繰り返さない
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',

        // 中央配置
        WebkitMaskPosition: 'center',
        maskPosition: 'center',

        // アスペクト比を維持して収める
        WebkitMaskSize: 'contain',
        maskSize: 'contain',

        // 呼び出し元のスタイルで上書き可能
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
}: {
  label?: string
  icon?: string
  side?: 'left' | 'right'
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <section
      className="grid gap-2"
      style={{
        width: '100%',
        color: 'var(--fg)',
      }}
    >
      <ClickableDiv
        onClick={onToggle}
        className={[
          'flex w-full items-center gap-2 py-1 cursor-pointer',
          side === 'left'
            ? 'justify-start'
            : 'justify-end',
        ].join(' ')}
        ariaLabel={open ? 'セクションを閉じる' : 'セクションを開く'}
        style={{
          color: 'var(--fg)',
        }}
      >
        {side === 'left' ? (
          <>
<div
  aria-hidden="true"
style={{
  display: 'block',
  width: '1em',
  height: '1em',
  backgroundColor: 'var(--fg)',
  maskImage: 'url("/triangle.png")',
  WebkitMaskImage: 'url("/triangle.png")',
  maskRepeat: 'no-repeat',
  WebkitMaskRepeat: 'no-repeat',
  maskPosition: 'center',
  WebkitMaskPosition: 'center',
  maskSize: 'contain',
  transform: open ? 'scaleX(1)' : 'scaleX(-1)',
  transformOrigin: 'center',
  transition: 'transform 0.3s ease',
}}
/>
            {label ? (
              <span className="tracking-[0.08em]">
                {label}
              </span>
            ) : null}
          </>
        ) : (
          <>
            {label ? (
              <span className="tracking-[0.08em]">
                {label}
              </span>
            ) : null}

            <span
              aria-hidden="true"
              style={{
                display: 'inline-block',
                width: '40px',
                height: '40px',
                fontSize: '40px',
                lineHeight: '40px',
                textAlign: 'center',
                transform: open ? 'scaleX(-1)' : 'scaleX(1)',
                transformOrigin: 'center',
                transition: 'transform 0.3s ease',
              }}
            >
              {icon}
            </span>
          </>
        )}
      </ClickableDiv>

      <div
        className={[
          'grid overflow-hidden transition-all duration-500 ease-out',
          open
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0',
        ].join(' ')}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="grid gap-2">
            {children}
          </div>
        </div>
      </div>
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
        'flex items-center gap-2 text-sm font-bold cursor-pointer',
        align === 'end'
          ? 'ml-auto justify-end'
          : align === 'center'
            ? 'mx-auto justify-center'
            : 'justify-start',
        className,
      ].join(' ')}
      ariaLabel="もっと見る"
    >
      <span>showmore↴</span>
    </ClickableDiv>
  )
}

function NameUnderlines({ sex }: { sex: string }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(11, 1em)',
        gap: '0.25em',
        marginTop: '0.35em',
        width: 'fit-content',
        maxWidth: '100%',
      }}
    >
      {Array.from({ length: 10 }).map((_, index) => (
        <span
          key={`underline-${index}`}
          style={{
            borderBottom: '0.2em solid currentColor',
            borderRadius: '999px',
            height: '0.2em',
            display: 'block',
            transform: 'translateY(0.7em)',
          }}
        />
      ))}
      <span
        style={{
          borderBottom: '0.2em solid currentColor',
          borderRadius: '999px',
          height: '0.2em',
          display: 'grid',
          placeItems: 'center',
          fontSize: '10px',
          lineHeight: 1,
          transform: 'translateY(0.7em)',
        }}
      >
        {sex || '\u00A0'}
      </span>
    </div>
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
}) {
  const hasTempSurname = Boolean(tempSurname)
  const hasGivenName = Boolean(givenName)
  
  // 仮姓も仮名もない → ネームチェンジ自体なし
  const hasNameChange = hasTempSurname || hasGivenName

  // 仮姓あり・仮名なし
  // → 仮姓 + ALIAS
  const surnameAndAlias =
    hasTempSurname && !hasGivenName

  // 仮姓なし・仮名あり
  // → 仮姓を作らず、仮名だけ中央表示
  const givenNameOnly =
    !hasTempSurname && hasGivenName

  // 仮姓＋仮名
  const fullTempName =
    hasTempSurname && hasGivenName
  const aliasOnlyBack = !hasTempSurname && !hasGivenName
  const underlineLength = showSex ? '11em' : '10em'

  return (
    <div
      style={{
        width: '100%',
        paddingLeft: '3em',
        minHeight: '7em',
      }}
    >
      {/*
        名前セット全体。

        左から：
        ネームチェンジ / 名前 / SEX / シンボル

        SEXがないFRONTでも列そのものは残す。
        これによってFRONT/BACKで名前の中心位置が完全に一致する。
      */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `6em ${underlineLength} 3em 3.5em`,
          columnGap: '0.5em',
          alignItems: 'center',
          width: 'max-content',
          maxWidth: '100%',
          minHeight: '7em',
        }}
      >
        {/* ネームチェンジ */}
        <div
          style={{
            width: '6em',
            height: '7em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {showNameChanger && hasNameChange && onNameChangerClick ? (
            <ClickableDiv
onClick={() => onNameChangerClick?.()}
              ariaLabel="名前切り替え"
              style={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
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
        </div>

        {/* 名前 */}
        <div
          style={{
            position: 'relative',
            width: underlineLength,
            height: '7em',
            overflow: 'hidden',
          }}
        >
          {/*
            名前表示エリア。

            ルビ
            ↓
            名前
            ↓
            下線

            ここから名前が飛び出さないように overflow:hidden。
          */}

          {/* ルビ */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '0.8em',
              height: '1.1em',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            {!swapped ? null : fullTempName ? (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  width: '100%',
                  gap: '1.25em',
                }}
              >
                <div
                  style={{
                    width: '5em',
                    textAlign: 'center',
                    fontSize: '0.72em',
                    lineHeight: 1,
                  }}
                >
                  {tempSurnamePhonetic || '\u00A0'}
                </div>

                <div
                  style={{
                    width: '5em',
                    textAlign: 'center',
                    fontSize: '0.72em',
                    lineHeight: 1,
                  }}
                >
                  {givenNamePhonetic || '\u00A0'}
                </div>
              </div>
            ) : givenNameOnly ? (
              <div
                style={{
                  width: '100%',
                  textAlign: 'center',
                  fontSize: '0.72em',
                  lineHeight: 1,
                }}
              >
                {givenNamePhonetic || '\u00A0'}
              </div>
            ) : surnameAndAlias ? (
              <div
                style={{
                  width: '100%',
                  textAlign: 'center',
                  fontSize: '0.72em',
                  lineHeight: 1,
                }}
              >
                {tempSurnamePhonetic || '\u00A0'}
              </div>
            ) : aliasOnlyBack ? (
              null
            ) : null}
          </div>

          {/* 名前本体 */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '1.7em',
              height: '2.5em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* ALIAS */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: swapped
                  ? 'translateY(2.6em)'
                  : 'translateY(0)',
                opacity: swapped ? 0 : 1,
                transition:
                  'transform 0.5s ease, opacity 0.5s ease',
              }}
            >
              <div
                style={{
                  fontSize: 'clamp(30px, 5.5vw, 40px)',
                  fontWeight: 900,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                  textAlign: 'center',
                }}
              >
                {alias}
              </div>
            </div>

            {/* 仮姓＋仮名 */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: swapped
                  ? 'translateY(0)'
                  : 'translateY(-2.6em)',
                opacity: swapped ? 1 : 0,
                transition:
                  'transform 0.5s ease, opacity 0.5s ease',
              }}
            >
              {fullTempName ? (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '0.5em',
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      width: '5em',
                      textAlign: 'center',
                      fontSize: 'clamp(30px, 5.5vw, 40px)',
                      fontWeight: 900,
                      lineHeight: 1,
                    }}
                  >
                    {tempSurname}
                  </div>

                  <div
                    style={{
                      width: '5em',
                      textAlign: 'center',
                      fontSize: 'clamp(30px, 5.5vw, 40px)',
                      fontWeight: 900,
                      lineHeight: 1,
                    }}
                  >
                    {givenName}
                  </div>
                </div>
              ) : surnameAndAlias ? (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '0.5em',
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      width: '5em',
                      textAlign: 'center',
                      fontSize: 'clamp(30px, 5.5vw, 40px)',
                      fontWeight: 900,
                      lineHeight: 1,
                    }}
                  >
                    {tempSurname}
                  </div>

                  <div
                    style={{
                      width: '5em',
                      textAlign: 'center',
                      fontSize: 'clamp(30px, 5.5vw, 40px)',
                      fontWeight: 900,
                      lineHeight: 1,
                    }}
                  >
                    {alias}
                  </div>
                </div>
              ) : aliasOnlyBack ? (
                <div
                  style={{
                    width: '100%',
                    textAlign: 'center',
                    fontSize: 'clamp(30px, 5.5vw, 40px)',
                    fontWeight: 900,
                    lineHeight: 1,
                  }}
                >
                  {alias}
                </div>
              ) : (
                <div
                  style={{
                    width: '100%',
                    textAlign: 'center',
                    fontSize: 'clamp(30px, 5.5vw, 40px)',
                    fontWeight: 900,
                    lineHeight: 1,
                  }}
                >
                  {givenName || alias}
                </div>
              )}
            </div>
          </div>

          {/* 名前の真下の下線 */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              width: underlineLength,
              bottom: '2.0em',
              height: '0.2em',
              borderRadius: '999px',
              background: 'var(--fg)',
            }}
          >
            {/* SEXはBACKだけ。下線の右端に乗せる */}
            {showSex ? (
              <span
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: '0.2em',
                  fontSize: '1.25em',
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

        {/* SEX用の空き列 */}
        <div
          style={{
            width: '3em',
            height: '7em',
          }}
        />

        {/* シンボル */}
        <div
          style={{
            width: '3.5em',
            height: '7em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {symbolImage && onSymbolClick ? (
            <ClickableDiv
              onClick={onSymbolClick}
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
  if (!value) return null

  return (
    <div className="profile-row">
      <div className="profile-row__label">
        {label}
      </div>

      <div className="profile-row__value">
        {value}
      </div>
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
  if (
    value == null ||
    value === '' ||
    value === '-' ||
    value === 'ー' ||
    value === 'NULL'
  ) {
    return null
  }

  const n = Number(value)
  if (!Number.isFinite(n)) return null

  const isSmall = label === 'コミュ力' || label === '外見'
  const baseMax = isSmall ? 18 : 100
  const percent = Math.max(0, (n / baseMax) * 100)
  const overflow = percent > 100

  return (
    <div
      className="grid items-center gap-3"
      style={{
        gridTemplateColumns: '4.5rem minmax(0, 1fr)',
        minWidth: 0,
      }}
    >
      <div
        className="text-right text-[11px] font-bold tracking-[0.08em]"
        style={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          color: 'var(--fg)',
        }}
      >
        {label}
      </div>

      <div
        style={{
          minWidth: 0,
          height: 14,
          border: '1px solid color-mix(in srgb, var(--fg) 35%, transparent)',
          borderRadius: 999,
          overflow: 'hidden',
          position: 'relative',
          background: 'color-mix(in srgb, var(--fg) 8%, transparent)',
        }}
      >
        <div
          style={{
            width: `${Math.min(percent, 100)}%`,
            minWidth: percent > 0 ? 4 : 0,
            height: '100%',
            background: 'var(--fg)',
            borderRadius: overflow ? 999 : '999px 0 0 999px',
            transition: 'width 0.5s ease',
          }}
        />
      </div>
    </div>
  )
}
function StatBar2({  //table 表示
    
  label,
  value,
}: {
  label: string
  value?: string | number | null
}) {
  if (
    value == null ||  value === '' ||  value === '-' ||  value === 'ー' || value === 'NULL'
  ) {
    return null
  }

  const n = Number(value) //  ステータスバー　値　0～100％？
  if (!Number.isFinite(n)) return null
  //コミュ力 OR 外見 の時は最大18％
  const isSmall = label === 'コミュ力' ||  label === '外見'
  const baseMax = isSmall ? 18 : 100
  const percent = (n / baseMax) * 100
  const overflow = !isSmall && n > 100
  return (
    <tr className="statusbar" style={{  }} >
      <th className="title" style={{textAlign:'left' }}  >
        {label}
      </th>
      <td  style={{ verticalAlign:'bottom', paddingBottom:'4px'}} >
        
       {/* 外枠 */}
      <div  style={{ width: 'CALC( 100% - 4em)',  //全幅から項目名分減らす
          minWidth: 0,// grid が優先  かわんない
          height: '4px',//たかさ
          border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
          borderRadius: 8,//角丸
          overflow: 'hidden',//枠内に収める
            position: 'relative', 
        }}>

        {/* 中身 */}
        <div
          style={{  width: `${percent}%`,  height: '4px ',
            background: 'color-mix(in srgb, currentColor 100%, transparent)',
            borderRadius: overflow ? 8 : '8px 0 0 8px',
            transition: 'width 0.5s ease',//効いてない
            
          }}
        />
        </div>
      </td>
    </tr>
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
  const labelRadius = radius + 10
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
<div id={id} className="relative mx-auto aspect-square w-40 "><svg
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
                r="3.5"/*〇さいず*/
                fill="currentColor"
                opacity={0.95}
              />
            )
          })}
        </g>
        {items.map((item, i) => {
  const angle = -Math.PI / 2 + i * angleStep
  const x = center + Math.cos(angle) * labelRadius*1.1
  const y = center + Math.sin(angle) * labelRadius*1.1

  return (/*ステータス文字 */
    <text
      key={`label-${item.label}`}
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="middle"
      fontSize="11"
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

  return (
    <Link
      href={item.href || '#'}
      scroll
      className="related-card__link relative block shrink-0"
      style={{
        width: 'min(18vw, 64px)',
        minWidth: 44,
        aspectRatio: '1 / 1',
        color: balloonColor,
      }}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onTouchStart={() => setActive(true)}
      onTouchEnd={() => setActive(false)}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: 'var(--fg)',
          maskImage: `url(${RELATED_BALLOON})`,
          WebkitMaskImage: `url(${RELATED_BALLOON})`,
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          transition: 'background-color 180ms ease',
        }}
      />
      <span
        className="related-card__main absolute inset-0 flex flex-col items-center justify-center text-center font-bold"
        style={{
          padding: '28% 12% 14%',
          color: 'var(--bg)',
          fontSize: 'clamp(8px, 2vw, 11px)',
          lineHeight: 1.1,
          overflow: 'hidden',
          wordBreak: 'break-word',
        }}
      >
        <span>{item.label}</span>
        {item.subLabel ? (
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
  const short = text.length <= 26

  return (
    <div className="fixed right-3 bottom-20 z-40 w-[min(58vw,360px)]">
      <div className="relative rounded-[22px] border border-[color:var(--fg)] bg-white px-4 py-3 text-[color:var(--fg)] shadow-lg">
        <div className="mb-1 text-[10px] font-bold tracking-[0.12em] opacity-70">
          {source}
        </div>

        <div
          className={[
            'whitespace-pre-wrap text-[13px] leading-7',
            short ? 'grid min-h-[88px] place-items-center text-center' : 'text-left',
          ].join(' ')}
        >
          {text}
        </div>

        <div className="absolute -right-1 bottom-6 h-4 w-4 rotate-45 border-b border-r border-[color:var(--fg)] bg-white" />
      </div>
    </div>
  )
}

function gallerySource(item: GalleryRow) {
  const source = (item.urls || item.url || '').replaceAll('\\', '/')
  if (!source) return ''
  return source.startsWith('/') || /^https?:\/\//.test(source) ? source : `/${source}`
}

function hashText(value: string) {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

function GalleryLightbox({
  src,
  onClose,
  backdropColor,
}: {
  src: string
  onClose: () => void
  backdropColor: string
}) {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pinching, setPinching] = useState(false)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const closeTimerRef = useRef<number | null>(null)

  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchStartRef = useRef<{
    distance: number
    scale: number
  } | null>(null)
  const tapStartRef = useRef<{ x: number; y: number; time: number } | null>(null)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const mountFrame = window.requestAnimationFrame(() => {
      setMounted(true)
      window.requestAnimationFrame(() => setVisible(true))
    })

    return () => {
      window.cancelAnimationFrame(mountFrame)
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current)
        closeTimerRef.current = null
      }
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const closeWithTransition = () => {
    if (closeTimerRef.current) return
    setVisible(false)
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      onClose()
    }, 180)
  }

  const clampScale = (value: number) =>
    Math.min(5, Math.max(0.5, value))

  const resetPosition = (nextScale: number) => {
    if (nextScale <= 1) {
      setOffset({ x: 0, y: 0 })
    }
  }

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault()

    const nextScale = clampScale(
      scale * (event.deltaY > 0 ? 0.9 : 1.1),
    )

    setScale(nextScale)
    resetPosition(nextScale)
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    if (pointersRef.current.size === 1) {
      tapStartRef.current = {
        x: event.clientX,
        y: event.clientY,
        time: Date.now(),
      }
    }

    if (pointersRef.current.size === 2) {
      const points = [...pointersRef.current.values()]
      const dx = points[0].x - points[1].x
      const dy = points[0].y - points[1].y

      pinchStartRef.current = {
        distance: Math.hypot(dx, dy),
        scale,
      }
      setPinching(true)

      tapStartRef.current = null
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return

    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const points = [...pointersRef.current.values()]
      const dx = points[0].x - points[1].x
      const dy = points[0].y - points[1].y
      const distance = Math.hypot(dx, dy)

      const nextScale = clampScale(
        pinchStartRef.current.scale *
          (distance / Math.max(pinchStartRef.current.distance, 1)),
      )

      setScale(nextScale)
      return
    }

    if (pointersRef.current.size === 1 && scale > 1 && tapStartRef.current) {
      const dx = event.clientX - tapStartRef.current.x
      const dy = event.clientY - tapStartRef.current.y

      setOffset((current) => ({
        x: current.x + dx,
        y: current.y + dy,
      }))

      tapStartRef.current = {
        x: event.clientX,
        y: event.clientY,
        time: tapStartRef.current.time,
      }
    }
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = tapStartRef.current

    pointersRef.current.delete(event.pointerId)

    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null
      setPinching(false)
    }

    if (start && pointersRef.current.size === 0) {
      const distance = Math.hypot(
        event.clientX - start.x,
        event.clientY - start.y,
      )
      const elapsed = Date.now() - start.time

      if (distance < 8 && elapsed < 400) {
        closeWithTransition()
        return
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
      onClick={closeWithTransition}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        style={{
          display: 'block',
          width: 'auto',
          height: 'auto',
          maxWidth: 'calc(100vw - 2em)',
          maxHeight: 'calc(100vh - 2em)',
          objectFit: 'contain',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          transformOrigin: 'center center',
          opacity: visible ? 1 : 0.92,
          transition: pinching
            ? 'none'
            : 'transform 0.12s ease-out, opacity 180ms ease-out',
          pointerEvents: 'none',
        }}
      />
    </div>,
    document.body,
  )
}

function GalleryTile({
  item,
  onClick,
  style,
}: {
  item: GalleryRow
  onClick: () => void
  style?: CSSProperties
}) {
  const src = gallerySource(item)
  if (!src) return null

  return (
    <ClickableDiv
      onClick={onClick}
      className="block overflow-hidden cursor-zoom-in"
      ariaLabel="画像を拡大表示"
      style={{
        width: '100%',
        aspectRatio: '1 / 1',
        borderRadius: 12,
        background: 'var(--bg)',
        border: '1px solid var(--fg)',
        overflow: 'hidden',
        ...style,
      }}
    >
      <img
        src={src}
        alt=""
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          objectPosition: 'center',
        }}
      />
    </ClickableDiv>
  )
}

function MasonryGallery({
  items,
  onSelect,
}: {
  items: GalleryRow[]
  onSelect: (item: GalleryRow) => void
}) {
  if (!items.length) return null

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: 8,
        width: '100%',
      }}
    >
      {items.map((item, index) => {
        const src = gallerySource(item)
        if (!src) return null

        return (
          <div
            key={`masonry-${item.url || item.urls || index}`}
            style={{
              width: '100%',
              marginBottom: 8,
              breakInside: 'avoid',
              background: 'var(--bg)',
              border: '1px solid var(--fg)',
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <ClickableDiv
              onClick={() => onSelect(item)}
              ariaLabel="画像を拡大表示"
            >
              <img
                src={src}
                alt=""
                style={{
                  display: 'block',
                  width: '100%',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: 12,
                }}
              />
            </ClickableDiv>
          </div>
        )
      })}
    </div>
  )
}

function FrontGallery({
  preview,
  type0Items,
  type1Items,
  type2Items,
  open,
  onToggle,
  onSelect,
}: {
  preview: GalleryRow[]
  type0Items: GalleryRow[]
  type1Items: GalleryRow[]
  type2Items: GalleryRow[]
  open: boolean
  onToggle: () => void
  onSelect: (item: GalleryRow) => void
}) {
  const topToggleRef = useRef<HTMLDivElement>(null)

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
        paddingInline: '12px',
      }}
    >
      {!open ? (
        <>
          <div
            style={{
              width: 'min(45%, 100%)',
              minWidth: 0,
              display: 'grid',
              gap: 8,
              paddingInline: 0,
            }}
          >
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
                  key={`preview-${item.url || item.urls || index}`}
                  item={item}
                  onClick={() => onSelect(item)}
                />
              ))}
            </div>
            <div ref={topToggleRef}>
              <ShowMoreToggle
                open={false}
                onToggle={onToggle}
              />
            </div>
          </div>
        </>
      ) : (
        <>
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
                  width: 40,
                  height: 40,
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
            {type1Items.length > 0 ? (
              <MasonryGallery
                items={type1Items}
                onSelect={onSelect}
              />
            ) : null}

            {type2Items.length > 0 ? (
              <MasonryGallery
                items={type2Items}
                onSelect={onSelect}
              />
            ) : null}

            {type0Items.length > 0 ? (
              <MasonryGallery
                items={type0Items}
                onSelect={onSelect}
              />
            ) : null}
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
                  width: 40,
                  height: 40,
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
          gridTemplateColumns: 'minmax(150px, 0.85fr) minmax(0, 1.15fr)',
          gap: 16,
          alignItems: 'center',
          width: 'min(100%, 720px)',
        }}
      >
        <div className="rounded-[24px] bg-white/5 p-3">
          <RadarChart items={radarItems} />
        </div>
        <div className="grid gap-3">
          {rightBars.map(([label, value]) => (
            <StatBar key={label} label={label} value={value} />
          ))}
        </div>
      </div>

      {powerRows.length ? (
        <div className="grid gap-3" style={{ width: 'min(100%, 420px)' }}>
          {powerRows.map(([label, value]) => (
            <ValueLine key={label} label={label} value={value} />
          ))}
        </div>
      ) : null}

      <ShowMoreToggle
        open={moreOpen}
        onToggle={onToggleMore}
      />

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
                width: 32,
                height: 32,
                color: 'var(--fg)',
              }}
            />
          </ClickableDiv>

          {detailGroups.map(({ label, rows }) => (
            <div key={label} className="grid gap-2">
              <div className="text-[12px] font-bold tracking-[0.1em]">{label}</div>
              {rows.map(([rowLabel, value]) => (
                <ValueLine key={rowLabel} label={rowLabel} value={value} />
              ))}
            </div>
          ))}
          <div className="grid gap-2">
            <div className="text-[12px] font-bold tracking-[0.1em]">武器</div>
            <ValueLine label="武器種類" value={signatureWeapon} />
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
  symbolImage,
  deathImage,
  raceImage,
  relationCards,
  /*TASITA*/
  gallery,
  suggestedAlias,
/*TASITA*/
}: {
  character: Row
  ids0Row: Row | null
  color: string
  colorV: string
  colorH: string
  standImage: string
  symbolImage: string
  deathImage: string
  raceImage: string
  relationCards: RelatedCard[]
    /*TASITA*/
  gallery: GalleryRow[]
  suggestedAlias: string
  /*TASITA*/
}) {
  const [view, setView] = useState<'front' | 'back' | 'private'>('front')
  const [transition, setTransition] = useState<'toBack' | 'toFront' | 'toPrivate' | null>(null)
  const [isAtBottom, setIsAtBottom] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [scrollMax, setScrollMax] = useState(0)
  const [speech, setSpeech] = useState<Speech | null>(null)
  const [selectedGallery, setSelectedGallery] = useState<GalleryRow | null>(null)
  const [nameSwapped, setNameSwapped] = useState(false)
  const [openPanels, setOpenPanels] = useState({
    basic: true,
    status: true,
    statusMore: false,
    galleryMore: false,
    tags: true,
    conditions: true,
    dialogue: true,
  })

const fallbackCards: RelatedCard[] = [/*キャラが足りないときすでにあるのを増やして表示する！*/
  { label: '???', subLabel: 'unknown' },
  { label: '???', subLabel: 'unknown' },
  { label: '???', subLabel: 'unknown' },
  { label: '???', subLabel: 'unknown' },
  { label: '???', subLabel: 'unknown' },
]

  const displayCards = [...relationCards, ...fallbackCards].slice(0, 5)

  const timerRef = useRef<number | null>(null)

  const pageStyle = useMemo((

    ) => {/*色*/
    if (view === 'front') {/*表色*/
      return {
        '--ggradBack':read(character, 'color_v'),
        '--ggradFront': read(character, 'color_v'),

        '--bg': colorV, 
        '--fg': color,
        '--line': color,
      } as CSSProperties
    }
    if (view === 'back') {/*裏色*/
      return {
        '--ggradBack':read(character, 'color_h')||
                      read(character, 'color'),
        '--ggradFront': read(character, 'color'),
        '--bg': color,
        '--fg': colorV,
        '--line': colorV,
      } as CSSProperties
    }
    return {/*プラベ色*/
      '--ggradBack': read(character, 'color_v'),
      '--ggradFront': read(character, 'color_v'),
      '--bg': colorV,
      '--fg': color,
      '--line': color,
    } as CSSProperties
  }, [view, color, colorV, colorH])

  const alias = read(character, 'alias')
  const tempSurname = read(character, 'temp_surname')
  const givenName = read(character, 'given_name')
  const tempSurnamePhonetic = read(character, 'temp_surname_phonetic')
  const givenNamePhonetic = read(character, 'given_name_phonetic')
  const surname = read(character, 'surname')
  const surnamePhonetic = read(character, 'surname_phonetic')
  const sex = read(character, 'sex')


const frontStandImage =
  standImage ||
  read(character, 'stand_image') ||
  read(ids0Row, 'stand_image')
const frontSymbolImage =
  symbolImage ||
  read(character, 'symbol_image') ||
  read(ids0Row, 'symbol_image')
const frontRaceImage =
  raceImage ||
  read(character, 'race_image') ||
  read(ids0Row, 'race_image')
const frontDeathImage =
  deathImage ||
  read(character, 'death_image') ||
  read(character, 'stand_image') ||
  read(ids0Row, 'stand_image')

  const backPortrait = useMemo(() => {
    const death = frontDeathImage
    if (death) return { src: death, reversed: false }

    if (frontStandImage) return { src: frontStandImage, reversed: true }

    const ids0Stand = read(ids0Row, 'stand_image')
    if (ids0Stand) return { src: ids0Stand, reversed: false }

    return { src: '', reversed: false }
  }, [character, frontDeathImage, frontStandImage])

  const birthMonth = read(character, 'birth_month')
  const birthDay = read(character, 'birth_day')
  const zodiac = read(character, 'zodiac')

  const basicRows = [
    ['年齢', read(character, 'prime_age')],
    ['身長', read(character, 'height')],
    ['誕生日', [birthMonth,"/",birthDay,zodiac].filter(Boolean).join(' ')  ],
    ['利き手', read(character, 'dominant_hand')],
    ['係', read(character, 'club_order')],
    ['一人称', read(character, 'first_person_pronoun')],
    ['二人称', read(character, 'second_person_pronoun')],
    ['三人称', read(character, 'shird_person_pronoun')],
  ] as const

  const basicRows2 = [
    ['性格', read(character, 'personality')],
    ['ギャップ', read(character, 'hidden_side')],
  ] as const

  const radarItems = [
    { label: 'ATK', value: read(character, 'atk') || 0 },
    { label: 'DEF', value: read(character, 'def') || 0 },
    { label: 'STR', value: read(character, 'str') || 0 },
    { label: 'HP', value: read(character, 'hp') || 0 },
    { label: 'STA', value: read(character, 'stamina') || 0 },
    { label: 'MP', value: read(character, 'mp') || 0 },
    { label: 'DEX', value: read(character, 'dex_evasion') || 0 },
    { label: 'ASPD', value: read(character, 'attack_speed') || 0 },
  ]

  const rightBars = [
    [read(ids0Row, 'hp') || 'HP', read(character, 'hp')],
    [read(ids0Row, 'def') || 'def', read(character, 'def')],
    [read(ids0Row, 'str') || 'str', read(character, 'str')],
    [read(ids0Row, 'stamina') || 'stamina', read(character, 'stamina')],
    [read(ids0Row, 'mp') || 'mp', read(character, 'mp')],
    [read(ids0Row, 'dex_evasion') || 'dex_evasion', read(character, 'dex_evasion')],
    [read(ids0Row, 'attack_speed') || 'attack_speed', read(character, 'attack_speed')],
    [read(ids0Row, 'magic_power') || 'magic_power', read(character, 'magic_power')],
  ] as const

  const powerRows = [
    ['物理適性', read(character, 'physical_power')],
    ['魔法適性', read(character, 'arcane_power')],
  ] as const

  const meleeRows = [
    ['近距離適正', read(character, 'melee_aptitude')],
    ['近距離武器', read(character, 'melee_weapon')],
    ['近距離役割', read(character, 'melee_role')],
    ['近距離ウルト1', read(character, 'melee_ultimate1')],
    ['近距離ウルト', read(character, 'melee_ultimate')],
  ] as const

  const midRows = [
    ['中距離適正', read(character, 'mid_aptitude')],
    ['中距離武器', read(character, 'mid_weapon')],
    ['中距離役割', read(character, 'mid_role')],
    ['中距離ウルト1', read(character, 'mid_ultimate1')],
    ['中距離ウルト', read(character, 'mid_ultimate')],
  ] as const

  const longRows = [
    ['遠距離適正', read(character, 'long_aptitude')],
    ['遠距離武器', read(character, 'long_weapon')],
    ['遠距離役割', read(character, 'long_role')],
    ['遠距離ウルト1', read(character, 'long_ultimate1')],
    ['遠距離ウルト', read(character, 'long_ultimate')],
  ] as const

  const supportRows = [
    ['外野適正', read(character, 'support_aptitude')],
    ['外野武器', read(character, 'support_weapon')],
    ['外野役割', read(character, 'support_role')],
    ['外野ウルト1', read(character, 'support_ultimate1')],
    ['外野ウルト', read(character, 'support_ultimate')],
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

  const randomTags = useMemo(() => {
    return tags
      .slice(0, 3)
      .map((tag) => String(tag).replace(/[#＃]/g, '').trim())
      .filter(Boolean)
  }, [tags])

  const conditionRows = [
    ['来訪条件', read(character, 'spawn_condition')],
    ['親友条件', read(character, 'best_friend_condition')],
    ['恋人ルート', read(character, 'romance_route')],
    ['共通場所', read(character, 'common_area')],
  ] as const

  const [dialogueTab, setDialogueTab] = useState<'daily' | 'season' | 'room' | 'quest' | 'battle' | 'other'>('daily')

  const speechPool = useMemo(() => { /*ランダム台詞？*/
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

  const allClosed =
    !openPanels.basic &&
    !openPanels.status &&
    !openPanels.statusMore &&
    !openPanels.galleryMore &&
    !openPanels.tags &&
    !openPanels.conditions &&
    !openPanels.dialogue

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      setScrollY(y)
      setScrollMax(max)
      setIsAtBottom(max <= 0 ? true : y >= max - 24)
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
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const switchView = (next: 'front' | 'back' | 'private') => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    if (view === next) return

    const nextTransition =
      view === 'front' && next === 'back'
        ? 'toBack'
        : view === 'back' && next === 'front'
          ? 'toFront'
          : 'toPrivate'

    setTransition(nextTransition)
    timerRef.current = window.setTimeout(() => {
      setView(next)
      setTransition(null)
      timerRef.current = null
    }, 560)
  }

  const handleNameChangerClick = () => {
    setNameSwapped((swapped) => !swapped)
  }

const safeGallery = useMemo(() => gallery ?? [], [gallery])

const closedGallerySource = useMemo(() => {
  return safeGallery
    /*TASITA*/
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
    /*TASITA*/
    .filter((item) => Number(item.look) === 2)
}, [safeGallery, alias, suggestedAlias])

const closedGallery = useMemo(() => {
  const seed = `${alias}|${suggestedAlias}|${closedGallerySource.length}`
  const base = [...closedGallerySource]
    .map((item, index) => ({
      item,
      score: hashText(
        `${seed}|${index}|${item.url || item.urls || item.alias || ''}`,
      ),
    }))
    .sort((a, b) => a.score - b.score)
    .map(({ item }) => item)
    .slice(0, 8)
  if (!base.length) return []
  const filled = [...base]
  while (filled.length < 8) {
    filled.push(base[filled.length % base.length])
  }
  return filled.slice(0, 8)
}, [closedGallerySource, alias, suggestedAlias])

const openGallery = safeGallery
  .filter((item) => String(item.alias ?? '').trim() === String(suggestedAlias).trim())
  .filter((item) => {
    const look = Number(item.look)
    return look >= 1 && look <= 6
  })
  /*TASITA*/

const type1Gallery = openGallery.filter(
  
  (item) => String(item.type).trim() === '1'
)

const type2Gallery = openGallery.filter(
  (item) => String(item.type).trim() === '2'
)

const type0Gallery = openGallery.filter(
  (item) => String(item.type).trim() === '0'
)
const backPortraitStyle: CSSProperties | undefined = backPortrait.reversed
  ? { filter: 'invert(1) hue-rotate(180deg)' }
  : undefined

const selectedGallerySrc = selectedGallery ? gallerySource(selectedGallery) : ''
const standScrollRatio =
  scrollMax > 0 ? clamp(scrollY / scrollMax, 0, 1) : 1
const activeStandImage =
  view === 'back' ? backPortrait.src || frontStandImage : frontStandImage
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

return (
    <main
      className="mx-auto min-h-screen max-w-screen h-full w-full  px-3 pb-32 pt-16"
      style={{
        ...pageStyle,
        color: 'var(--fg)',
        position: 'relative',
        overflowX: 'clip',
      }}
    >

      {transition === 'toBack' ? (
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
  href="/characters/aleph"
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
            onClick={() => switchView(view === 'private' ? 'front' : 'private')}
            className="grid h-7 w-7 place-items-center opacity-25"
            aria-label="プライベートへ"
            
          >
            <MaskIcon src={PRIVATE_BUTTON} style={{
    width: 40,
    height: 40,
    color: 'var(--bg)',
    display: 'inline-block',
    position: 'fixed',
    right: '0',
    top: '0',
  }}
/>
          </ClickableDiv>
      {activeStandImage && view !== 'private' ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-20vh',
            right: '-5vw',
            height: '130vh',
            zIndex: 0,
            pointerEvents: 'none',
            transform: `translateY(calc(${-standScrollRatio * 10}vh))`,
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
              ...(view === 'back' && backPortrait.reversed ? backPortraitStyle : {}),
            }}
          />
        </div>
      ) : null}
      {view === 'front' ? (
        <div className="grid gap-4" style={{ position: 'relative', zIndex: 1 }}>
          <section className="grid gap-4">
            <div className="grid gap-4">
<div
  style={{
    width: '100%',
    paddingLeft: '3em',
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
  symbolImage={frontSymbolImage}
  swapped={nameSwapped}
  onNameChangerClick={handleNameChangerClick}
  showNameChanger={true}
  showSex={false}
  onSymbolClick={() => switchView('back')}/> 
</div>
              </div>

            </div>
          </section>

          <SectionToggle /*第一プロフ*/
            icon="◀"
            side="left"
            open={openPanels.basic}
            onToggle={() => setOpenPanels((s) => ({ ...s, basic: !s.basic }))}
          >
            <section className="grid gap-3">
              {basicRows.map(([label, value]) => (
                <ValueLine key={label} label={label} value={value} />
              ))}
              {basicRows2.map(([label, value]) => (
                <InversePill key={label} label={label} value={value} />
              ))}
            </section>
          </SectionToggle>

          <SectionToggle 
            icon="a◀aaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
            side="left"
            open={openPanels.status}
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
              weaponImage={weaponImage}
              moreOpen={openPanels.statusMore}
              onToggleMore={() =>
                setOpenPanels((state) => ({ ...state, statusMore: !state.statusMore }))
              }
            />
          </SectionToggle>
          <div
            className="grid gap-4"
            style={{
              width: '100%',
            }}
          >
            <FrontGallery
              preview={closedGallery}
              type0Items={type0Gallery}
              type1Items={type1Gallery}
              type2Items={type2Gallery}
              open={openPanels.galleryMore}
              onToggle={() =>
                setOpenPanels((state) => ({ ...state, galleryMore: !state.galleryMore }))
              }
              onSelect={setSelectedGallery}
            />
          </div>

          {!openPanels.galleryMore ? (
            <SectionToggle
              icon="▶"
              side="right"
              open={openPanels.tags}
              onToggle={() => setOpenPanels((s) => ({ ...s, tags: !s.tags }))}
            >
              <div className="tag-area">
                <div className="tag-slab">
                  {randomTags.map((tag, i) => (
                    <div key={`${tag}-${i}`} className="tag-slab__item">
                      {tag}
                    </div>
                  ))}
                </div>
              </div>
            </SectionToggle>
          ) : null}

          <SectionToggle
            icon="▶"
            side="right"
            open={openPanels.conditions}
            onToggle={() => setOpenPanels((s) => ({ ...s, conditions: !s.conditions }))}
          >
            <section className="grid gap-3">
              {conditionRows.map(([label, value]) => {
                const text = read({ v: value } as Row, 'v')
                if (!text) return null
                return (
                  <div key={label} className="grid min-h-[48px] grid-cols-[120px_1fr] items-center gap-2">
                    <div className="text-right text-[12px] font-bold tracking-[0.1em]">
                      {label}
                    </div>
                    <div className="justify-self-start rounded-[14px] bg-[color:var(--fg)] px-3 py-2 text-[13px] text-[color:var(--bg)]">
                      {text}
                    </div>
                  </div>
                )
              })}
            </section>
          </SectionToggle>

          <section className="related-area overflow-x-auto" style={{ marginRight: '16px' }}>
            <RelatedBubble items={displayCards} />
          </section>

          <SectionToggle
            icon="◀"
            side="left"
            open={openPanels.dialogue}
            onToggle={() => setOpenPanels((s) => ({ ...s, dialogue: !s.dialogue }))}
          >
            <section className="grid gap-3">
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

                  {dialogueTab === 'season' && (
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
            </section>
          </SectionToggle>

<section className="grid gap-3">
</section>

        </div>
      ) : null}

      {view === 'back' ? (
        <div className="grid gap-4" style={{ position: 'relative', zIndex: 1 }}>
          <section className="grid gap-4">
            <div className="border-b border-[color:var(--line)] pb-3">
              <div className="grid grid-cols-[1fr] items-center gap-3">

<NameSwap
  alias={alias}
  tempSurname={surname}
  givenName={givenName}
  tempSurnamePhonetic={surnamePhonetic}
  givenNamePhonetic={givenNamePhonetic}
  sex={sex}
  symbolImage={frontSymbolImage}
  swapped
  showNameChanger={false}
  showSex={true}
  onSymbolClick={() => switchView('front')}
/>
          </div>
            </div>

            <div className="text-[12px] leading-5 opacity-85">
              種族
              <MaskIcon
                src={frontRaceImage}
                style={{
                  height: '7em',
                  width: '7em',
                  color: 'var(--fg)',
                  display: 'inline-block',
                }}
              />
            </div>

            <div className="grid gap-3">
              {[
                'element_affinity',
                'show_hide',
                'age_at_death',
                'intent',
                'premeditation',
                'scars',
                'cause_of_death',
                'reason',
                'weapon_used',
                'killer',
                'awareness_of_death',
                'mood',
              ]
                .filter((field) => {
                  if (showHide === '0' && hiddenWhenShowHideZero.has(field)) {
                    return false
                  }
                  return exists(read(character, field))
                })
                .map((field) => (
                  <ValueLine
                    key={field}
                    label={read(ids0Row, field)}
                    value={read(character, field)}
                  />
                ))}
            </div>
          </section>

          <div className="grid gap-3">
            <ValueLine label="家族" value={read(character, 'family')} />
            <ValueLine label="背景" value={read(character, 'background')} />
            <ValueLine label="好き" value={read(character, 'likes')} />
            <ValueLine label="嫌い" value={read(character, 'dislikes')} />
            {showHide === '0' && hiddenWhenShowHideZero.has('motive') ? null : (
              <ValueLine label="動機" value={read(character, 'motive')} />
            )}
          </div>
        </div>
      ) : null}

      {view === 'private' ? (
        <div className="grid gap-4 bg-white text-black" style={{ position: 'relative', zIndex: 1 }}>
          <section className="grid gap-4">
            <div className="border-b border-black/10 pb-3">
              <div className="flex items-start gap-3">
                <div className="mt-1 h-11 w-11 shrink-0" />
                <div className="min-w-0 flex-1">            
                </div>

              
              </div>
            </div>

            <div className="grid gap-3">
            {[
              'alias',
              'alias_origin',
              'surname',
              'given_name',
              'name_origin',
              'archetype',
              'sync_detail',
              'faction1',
              'core_elements',
              'outfit',
              'memo',
            ]
            .filter((field) => read(character, field))
            .map((field) => (
              <ValueLine
                key={field}
                label={read(ids0Row, field)}
                value={read(character, field)}
              />
            ))}
            </div>

            <div className="rounded-[24px] bg-white p-4 text-black">
              <div className="mb-2 text-[11px] font-bold tracking-[0.12em] opacity-75">
                らふ / image
              </div>
            </div>
          </section>
        </div>
      ) : null}

      <div className="fixed bottom-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2" style={{ zIndex: 1000 }}>
        <ClickableDiv
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="grid place-items-center rounded-full bg-[color:var(--fg)]"
          style={{ color: 'var(--bg)', width: '20vw', minWidth: '120px', maxWidth: '260px', height: '72px' }}
          aria-label="上へ戻る"
        >
          <MaskIcon
            src={PAGE_UP}
            style={{
              width: '70%',
              height: '70%',
              display: 'inline-block',
            }}
          />
        </ClickableDiv>

        <div
          id="bottom-images"
          className="fixed bottom-4 right-4 overflow-visible"
          style={{
            zIndex: 1000,
            pointerEvents: isAtBottom ? 'auto' : 'none',
          }}
        >
          {isAtBottom ? (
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
          ) : null}
        </div>
      </div>

      {speech ? <SpeechBubble source={speech.key} text={speech.text} /> : null}
      {selectedGallerySrc ? (
        <GalleryLightbox
          src={selectedGallerySrc}
          onClose={() => setSelectedGallery(null)}
          backdropColor={view === 'front' ? colorV : view === 'back' ? color : '#ffffff'}
        />
      ) : null}
</main>
  )
}

