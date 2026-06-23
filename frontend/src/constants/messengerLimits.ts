// Character limits as of mid-2026, verified against vendor docs/help centers.
// `behavior` describes what actually happens when the text (including our URL)
// exceeds the limit:
//   - 'rejects' — the client/API refuses to send; the user must shorten the text first
//   - 'splits'  — the platform silently breaks the text into several separate messages
//   - 'wrapped' — the platform replaces any link with its own fixed-length short link
//                 before counting characters, so the original URL's length never matters
//                 (only X/Mastodon do this — Threads, for example, deliberately does not)
export type LimitBehavior = 'rejects' | 'splits' | 'wrapped'

export interface MessengerLimit {
  id: string
  platform: string
  context: string
  limit: number
  behavior: LimitBehavior
}

export const MESSENGER_LIMITS: readonly MessengerLimit[] = [
  { id: 'sms', platform: 'SMS', context: 'message (single GSM-7 segment)', limit: 160, behavior: 'splits' },

  { id: 'whatsapp_message', platform: 'WhatsApp', context: 'message', limit: 65536, behavior: 'rejects' },
  { id: 'whatsapp_status_text', platform: 'WhatsApp', context: 'status (text-only)', limit: 700, behavior: 'rejects' },
  { id: 'whatsapp_status_caption', platform: 'WhatsApp', context: 'status caption (photo/video)', limit: 1024, behavior: 'rejects' },

  { id: 'telegram', platform: 'Telegram', context: 'message', limit: 4096, behavior: 'splits' },
  { id: 'viber', platform: 'Viber', context: 'message', limit: 1000, behavior: 'rejects' },
  { id: 'discord', platform: 'Discord', context: 'message (free)', limit: 2000, behavior: 'rejects' },

  { id: 'x_post', platform: 'X (Twitter)', context: 'post', limit: 280, behavior: 'wrapped' },
  { id: 'x_dm', platform: 'X (Twitter)', context: 'DM', limit: 10000, behavior: 'rejects' },

  { id: 'mastodon', platform: 'Mastodon', context: 'post (default instance)', limit: 500, behavior: 'wrapped' },
  { id: 'threads', platform: 'Threads', context: 'post', limit: 500, behavior: 'rejects' },

  { id: 'instagram_caption', platform: 'Instagram', context: 'post caption', limit: 2200, behavior: 'rejects' },
  { id: 'instagram_comment', platform: 'Instagram', context: 'comment', limit: 2200, behavior: 'rejects' },
  { id: 'instagram_dm', platform: 'Instagram', context: 'DM', limit: 1000, behavior: 'rejects' },

  { id: 'facebook_post', platform: 'Facebook', context: 'post', limit: 63206, behavior: 'rejects' },
  { id: 'facebook_comment', platform: 'Facebook', context: 'comment', limit: 8000, behavior: 'rejects' },
  { id: 'facebook_messenger', platform: 'Facebook', context: 'Messenger DM', limit: 20000, behavior: 'rejects' },

  { id: 'linkedin_post', platform: 'LinkedIn', context: 'post', limit: 3000, behavior: 'rejects' },
  { id: 'linkedin_comment', platform: 'LinkedIn', context: 'comment', limit: 1250, behavior: 'rejects' },
  { id: 'linkedin_dm', platform: 'LinkedIn', context: 'message (DM)', limit: 8000, behavior: 'rejects' },

  { id: 'tiktok_caption', platform: 'TikTok', context: 'video caption', limit: 2200, behavior: 'rejects' },
  { id: 'tiktok_comment', platform: 'TikTok', context: 'comment', limit: 150, behavior: 'rejects' },

  { id: 'youtube_description', platform: 'YouTube', context: 'video description', limit: 5000, behavior: 'rejects' },
  { id: 'youtube_comment', platform: 'YouTube', context: 'comment', limit: 10000, behavior: 'rejects' },

  { id: 'reddit_title', platform: 'Reddit', context: 'post title', limit: 300, behavior: 'rejects' },
  { id: 'reddit_comment', platform: 'Reddit', context: 'comment', limit: 10000, behavior: 'rejects' },

  { id: 'pinterest_description', platform: 'Pinterest', context: 'pin description', limit: 500, behavior: 'rejects' },
] as const

export type FitStatus = 'fits' | 'splits' | 'rejected' | 'unaffected'

export interface MessengerFit extends MessengerLimit {
  status: FitStatus
}

// `urlLength` is the full shortened URL (domain + slug) as it would appear pasted
// into a message — the only thing that varies per-request is the slug length.
export function evaluateMessengerFit(urlLength: number): MessengerFit[] {
  return MESSENGER_LIMITS.map((platform) => {
    if (platform.behavior === 'wrapped') {
      return { ...platform, status: 'unaffected' }
    }
    if (urlLength <= platform.limit) {
      return { ...platform, status: 'fits' }
    }
    return { ...platform, status: platform.behavior === 'splits' ? 'splits' : 'rejected' }
  })
}
