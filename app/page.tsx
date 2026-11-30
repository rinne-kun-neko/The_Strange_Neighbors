import { supabase } from '@/lib/supabaseClient'
import TopPageClient from './TopPageClient'

type CharacterRow = {
  ids?: number | string | null
  suggested_alias?: string | null
  color?: string | null
  window_image?: string | null
  symbol_image?: string | null
}

export default async function Page() {
  const [{ data: characters, error }, { data: ids0Row }] = await Promise.all([
    supabase
      .from('characters')
      .select('ids, suggested_alias, color, window_image, symbol_image')
      .order('ids', { ascending: true }),
    supabase
      .from('characters')
      .select('symbol_image')
      .eq('ids', 0)
      .maybeSingle<CharacterRow>(),
  ])

  if (error) {
    return <main>characters エラー: {error.message}</main>
  }

  return (
    <TopPageClient
      characters={(characters ?? []) as CharacterRow[]}
      fallbackSymbol={ids0Row?.symbol_image ?? ''}
    />
  )
}
