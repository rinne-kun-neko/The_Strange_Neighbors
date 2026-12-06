'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'


export default function Loading() {
  const searchParams = useSearchParams()
 const color = searchParams.get('loadingColor') || 'var(--fg)'
const image = searchParams.get('loadingImage') || ''
const loadingBg = searchParams.get('loadingBg') || '#2D557E'
const loadingFg = searchParams.get('loadingFg') || '#5a1010'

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
    {image ? (
      <span
        aria-hidden="true"
        style={{
          display: 'block',
          width: '220px',
          height: '220px',
          backgroundColor: color,
          WebkitMaskImage: `url("${image}")`,
          maskImage: `url("${image}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          animation: 'loadingSpin 2s linear infinite',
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