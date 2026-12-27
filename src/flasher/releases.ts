const BASE = import.meta.env.VITE_FIRMWARE_API_BASE || '/openmoof/'

export interface FirmwareRelease {
  version: string 
  bytes: number
  sha256: string 
  uploadedAt: string 
}

export interface ChangelogEntry {
  version: string
  uploadedAt: string
  comment: string
}

export const PATCHED_BLEWARE = '2.5.1'

export function isOlder(version: string, other: string): boolean {
  const parse = (v: string) => /^\s*v?(\d+)\.(\d+)(?:\.(\d+))?/i.exec(v)?.slice(1).map((n) => Number(n ?? 0))
  const a = parse(version)
  const b = parse(other)
  if (!a || !b) return false
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i]! < b[i]!
  return false
}

async function get(path: string): Promise<Response> {
  return fetch(BASE + path, { cache: 'no-store' })
}

// The newest Bleware release, or null when none is published
export async function latestBleware(): Promise<FirmwareRelease | null> {
  const res = await get('firmware/bleware/latest')
  if (res.status === 404) return null
  if (!res.ok) throw new Error('OpenMoof returned ' + res.status)
  const body = (await res.json()) as Partial<FirmwareRelease>
  if (!body.version || !body.sha256) throw new Error('OpenMoof sent an invalid release')
  return body as FirmwareRelease
}

// Downloads the newest Bleware image. Throws unless it is exactly the image of ""release""", so a
// damaged download, or one that raced a new upload, never reaches a bike.
export async function downloadBleware(release: FirmwareRelease): Promise<Uint8Array<ArrayBuffer>> {
  const res = await get('firmware/bleware/download')
  if (!res.ok) throw new Error('OpenMoof returned ' + res.status)
  const data = new Uint8Array(await res.arrayBuffer())
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  const hex = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
  if (data.length === 0 || hex !== release.sha256.toLowerCase()) {
    throw new Error('checksum mismatch')
  }
  return data
}

// Every published Bleware version with its notes, newest first. Null when the back office has
// the changelog switched off (it answers 404 then), so the app simply shows no changelog.
export async function blewareChangelog(): Promise<ChangelogEntry[] | null> {
  const res = await get('firmware/bleware/changelog')
  if (res.status === 404) return null
  if (!res.ok) throw new Error('OpenMoof returned ' + res.status)
  const body = (await res.json()) as unknown
  const rows = Array.isArray(body) ? body : (body as { releases?: unknown } | null)?.releases
  if (!Array.isArray(rows)) throw new Error('OpenMoof sent an invalid changelog')
  // The back office names the notes "changelog"; "comment" is the name this app first agreed on.
  return (rows as (Partial<ChangelogEntry> & { changelog?: unknown })[])
    .filter((row) => typeof row?.version === 'string' && row.version)
    .map((row) => {
      const notes = row.changelog ?? row.comment
      return {
        version: row.version!,
        uploadedAt: typeof row.uploadedAt === 'string' ? row.uploadedAt : '',
        comment: typeof notes === 'string' ? notes.trim() : '',
      }
    })
}
