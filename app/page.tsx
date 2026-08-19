import { supabase } from '@/lib/supabaseClient'

export default async function Page() {
  const [
    { data: characters, error: characterError },
    { data: glossary, error: glossaryError },
    { data: kobanashi, error: kobanashiError },
    { data: gallery, error: galleryError },
  ] = await Promise.all([
    supabase
      .from('characters')
      .select('*')
      .limit(10),

    supabase
      .from('glossary')
      .select('*'),

    supabase
      .from('character_kobanashi')
      .select('*'),

    supabase
      .from('gallery')
      .select('*'),
  ])

  if (characterError) {
    return <div>characters エラー: {characterError.message}</div>
  }

  if (glossaryError) {
    return <div>glossary エラー: {glossaryError.message}</div>
  }

  if (kobanashiError) {
    return (
      <div>
        character_kobanashi エラー: {kobanashiError.message}
      </div>
    )
  }

  if (galleryError) {
    return <div>gallery エラー: {galleryError.message}</div>
  }

  return (
    <div>
      <h2>characters</h2>
      <pre>{JSON.stringify(characters, null, 2)}</pre>

      <h2>glossary</h2>
      <pre>{JSON.stringify(glossary, null, 2)}</pre>

      <h2>character_kobanashi</h2>
      <pre>{JSON.stringify(kobanashi, null, 2)}</pre>

      <h2>gallery</h2>
      <pre>{JSON.stringify(gallery, null, 2)}</pre>
    </div>
  )
}