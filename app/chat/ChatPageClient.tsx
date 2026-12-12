'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'

type CharacterComment = {
  id: number
  character_name: string
  body: string
  created_at: string
}

export default function ChatPageClient({
  comments,
}: {
  comments: CharacterComment[]
}) {
  const [selectedTag, setSelectedTag] = useState('すべて')

  const tags = useMemo(
    () => [...new Set(comments.map((comment) => comment.character_name))].sort(),
    [comments],
  )

  const filteredComments =
    selectedTag === 'すべて'
      ? comments
      : comments.filter((comment) => comment.character_name === selectedTag)

  return (
    <main
      style={{
        minHeight: '100vh',
        padding: '28px 5% 60px',
        background: 'var(--bg)',
        color: 'var(--fg)',
        boxSizing: 'border-box',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 28,
        }}
      >
        <h1 style={{ margin: 0, fontSize: 24 }}>チャット</h1>
        <Link href="/" style={{ color: 'inherit' }}>
          ホームへ戻る
        </Link>
      </header>

      <div style={{ marginBottom: 22 }}>
        <label
          htmlFor="chat-tag-filter"
          style={{ display: 'block', marginBottom: 8, fontSize: 13 }}
        >
          キャラクターで絞り込み
        </label>

        <select
          id="chat-tag-filter"
          value={selectedTag}
          onChange={(event) => setSelectedTag(event.target.value)}
          style={{
            maxWidth: '100%',
            minWidth: 180,
            padding: '9px 12px',
            border: '1px solid var(--fg)',
            borderRadius: 8,
            background: 'var(--bg)',
            color: 'var(--fg)',
            font: 'inherit',
          }}
        >
          <option value="すべて">すべて</option>
          {tags.map((tag) => (
            <option key={tag} value={tag}>
              #{tag}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
        {filteredComments.length === 0 ? (
          <p style={{ opacity: 0.65 }}>コメントはまだありません。</p>
        ) : (
          filteredComments.map((comment) => (
            <article
              key={comment.id}
              style={{
                padding: '16px 18px',
                border: '1px solid var(--fg)',
                borderRadius: 14,
                overflowWrap: 'anywhere',
              }}
            >
              <div style={{ marginBottom: 10 }}>
                <span style={{ fontWeight: 700 }}>
                  #{comment.character_name}
                </span>
                <time
                  dateTime={comment.created_at}
                  style={{
                    display: 'block',
                    marginTop: 4,
                    fontSize: 11,
                    opacity: 0.6,
                  }}
                >
                  {new Date(comment.created_at).toLocaleString('ja-JP')}
                </time>
              </div>

              <p
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.8,
                }}
              >
                {comment.body}
              </p>
            </article>
          ))
        )}
      </div>
    </main>
  )
}