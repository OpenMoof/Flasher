import type { BikeSeries } from './series'

const BASE = import.meta.env.VITE_API_BASE || '/vanmoof/'
const API_KEY = 'fcb38d47-f14b-30cf-843b-26283f6a5819'

function base64(text: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)))
}

async function call(path: string, init: RequestInit): Promise<Record<string, unknown>> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: { 'Api-Key': API_KEY, Accept: 'application/json', ...init.headers },
    })
  } catch {
    throw new Error('Could not reach VanMoof. Is the proxy running?')
  }
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const message = (body.message ?? body.error) as string | undefined
    if (res.status === 401) throw new Error('Sign-in failed. Check your e-mail and password.')
    throw new Error(message ?? 'VanMoof returned ' + res.status)
  }
  return body
}

// Returns the bearer token for the My VanMoof API
export async function signIn(email: string, password: string): Promise<string> {
  const body = await call('authenticate', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + base64(email.trim() + ':' + password) },
  })
  return body.token as string
}

export interface AccountBike {
  id: string
  name: string
  frameNumber: string
  series: BikeSeries
  keyHex: string
  keyIndex: number
  mac: string // MAC address, for the ES3-/ES4- advertised name
}

// The account's S3/S4 bikes that carry a key (the only ones this tool can flash)
export async function listBikes(token: string): Promise<AccountBike[]> {
  const body = await call('getCustomerData?includeBikeDetails', {
    method: 'GET',
    headers: { Authorization: 'Bearer ' + token },
  })
  const data = body.data as { bikeDetails?: unknown[] } | undefined
  const out: AccountBike[] = []
  for (const raw of data?.bikeDetails ?? []) {
    const bike = raw as {
      id: string
      name?: string
      frameNumber: string
      bleProfile?: string
      macAddress?: string
      key?: { encryptionKey?: string; userKeyId?: number }
    }
    const series = seriesOf(bike.bleProfile)
    const keyHex = bike.key?.encryptionKey
    if (!series || !keyHex) continue
    out.push({
      id: bike.id,
      name: bike.name || (series === 's3' ? 'S3 / X3' : 'S4 / X4'),
      frameNumber: bike.frameNumber,
      series,
      keyHex,
      keyIndex: bike.key?.userKeyId ?? 0,
      mac: bike.macAddress ?? '',
    })
  }
  return out
}

function seriesOf(bleProfile: string | undefined): BikeSeries | null {
  switch (bleProfile) {
    case 'ELECTRIFIED_2020':
    case 'ELECTRIFIED_2021':
      return 's3'
    case 'ELECTRIFIED_2023_TRACK_1':
    case 'ELECTRIFIED_2023_TRACK1':
      return 's4'
    default:
      return null
  }
}
