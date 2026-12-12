import { supabase } from '@/lib/supabaseClient'
import ChatPageClient from './ChatPageClient'

export type CharacterComment = {
  id: number
  character_name: string
  body: string
  created_at: string
}

export default async function ChatPage() {
  const { data, error } = await supabase
    .from('character_comments')
    .select('id, character_name, body, created_at')
    .order('created_at', { ascending: false })

  if (error) {
    return <main>コメント取得エラー：{error.message}</main>
  }

  return <ChatPageClient comments={(data ?? []) as CharacterComment[]} />
}