import { supabase } from '@/lib/supabaseClient'
import CharacterListClient from './CharacterListClient'

type CharacterRow = {
  ids?: number | string | null
  suggested_alias?: string | null
  color?: string | null
  symbol_image?: string | null
}

export default async function CharacterListPage() {
  const [{ data: characters, error }, { data: ids0Row }] = await Promise.all([
    supabase
      .from('characters')
      .select('ids, suggested_alias, color, symbol_image')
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
    <CharacterListClient
      characters={(characters ?? []) as CharacterRow[]}
      fallbackSymbol={ids0Row?.symbol_image ?? ''}
    />
  )
}
