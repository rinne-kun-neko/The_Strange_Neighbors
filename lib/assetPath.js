
export function toAssetUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return value

  let path = value.trim().replace(/\\/g, '/')

  // URLはそのまま
  if (/^(https?:\/\/|data:|blob:)/i.test(path)) {
    return path
  }

  // Windows絶対パスからpublic以降を取得
  const match = path.match(/\/public\/(.+)$/i)

  if (match) {
    path = match[1]
  } else if (/^public\//i.test(path)) {
    path = path.slice(7)
  } else if (path.startsWith('/')) {
    path = path.slice(1)
  } else {
    return value
  }

  return '/' + path.split('/').map(segment => {
    try {
      return encodeURIComponent(decodeURIComponent(segment))
    } catch {
      return encodeURIComponent(segment)
    }
  }).join('/')
}

// CSS内のurl(...)を変換
export function normalizeCssPaths(css) {
  if (typeof css !== 'string') return css

  return css.replace(
    /url\(\s*(['"]?)(.*?)\1\s*\)/gi,
    (original, quote, path) => {
      return `url("${toAssetUrl(path)}")`
    }
  )
}

// DBデータ全体を再帰的に変換
export function normalizeAssetPaths(data) {
  if (typeof data === 'string') {
    return normalizeCssPaths(toAssetUrl(data))
  }

  if (Array.isArray(data)) {
    return data.map(normalizeAssetPaths)
  }

  if (data && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data).map(([key, value]) => [
        key,
        normalizeAssetPaths(value),
      ])
    )
  }

  return data
}
