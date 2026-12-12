
import { createClient } from '@supabase/supabase-js'
import { normalizeAssetPaths } from './assetPath'
import { supabase as commentSupabase } from '@/lib/supabaseClient'
const supabaseUrl = 'https://pzrdpwkoewnlwzgzpglv.supabase.co'

// 今まで使っていた anon key をそのまま使用
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6cmRwd2tvZXdubHd6Z3pwZ2x2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NDg1NDAsImV4cCI6MjA5MjAyNDU0MH0.GbbQDnAWk-wROwJPhbl2DM-IDS-KEiEFqpuPX0MLA_8'

// Supabaseのテーブル取得結果を自動変換する共通fetch

const assetPathFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init)

  const requestUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url

  if (!requestUrl.includes('/rest/v1/')) return response

  if (
    !response.ok ||
    response.status === 204 ||
    !response.headers.get('content-type')?.includes('application/json')
  ) {
    return response
  }

  try {
    const data = await response.clone().json()
    const normalized = normalizeAssetPaths(data)

    const body = JSON.stringify(normalized)

    // 元のResponseのヘッダーやstatusTextを再利用しない
    return new Response(body, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    })
  } catch (error) {
    console.error('画像パス変換エラー:', error)
    return response
  }
}


export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    global: {
      fetch: assetPathFetch,
    },
  }
)
