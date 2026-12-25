import { videoIdIn } from './core/recipe'

/** What YouTube says about a video. The description is only there when the site has a key for it. */
export interface Video { title: string; by: string; description: string | null }

const key: string = import.meta.env.VITE_YOUTUBE_KEY ?? ''

/** Asks YouTube directly, so there's no server in between. Only the video's id is sent. */
export async function lookUpVideo(link: string): Promise<Video | null> {
  const id = videoIdIn(link)
  if (!id) return null
  if (key) {
    const found = await ask(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${id}&key=${encodeURIComponent(key)}`)
    const about = found?.items?.[0]?.snippet
    if (about) return { title: neatTitle(about.title), by: String(about.channelTitle ?? ''), description: String(about.description ?? '') }
  }
  const found = await ask(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`)
  return found ? { title: neatTitle(found.title), by: String(found.author_name ?? ''), description: null } : null
}

async function ask(url: string) {
  try {
    const answer = await fetch(url, { signal: AbortSignal.timeout(8000), credentials: 'omit' })
    return answer.ok ? await answer.json() : null
  } catch {
    return null
  }
}

/** "Crispy tofu 😍 #shorts #recipe" is just crispy tofu. */
const neatTitle = (title: unknown) =>
  String(title ?? '').replace(/#[\p{L}\p{N}_]+/gu, '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').replace(/[\s|:-]+$/, '').trim()
