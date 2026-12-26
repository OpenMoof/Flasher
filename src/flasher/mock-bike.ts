import { BikeSession } from './bike-session'
import type { FlashProgress } from './transport'
import type { PackMember } from './pack'
import { WebBikeLink } from './web-bike-link'

const CHARGER_AFTER_MS = 6000 
const FLASH_MS = 8000
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

// Starts vulnerable; flashing a Bleware file patches it
let version = '2.4.1'

class MockSession extends BikeSession {
  private readonly connectedAt = Date.now()

  constructor() {
    super(null as never) // every method that would use the transport is overridden
  }

  override async isCharging(): Promise<boolean> {
    return Date.now() - this.connectedAt > CHARGER_AFTER_MS
  }

  override async bleVersion(): Promise<string> {
    return version
  }

  override async batteryLevel(): Promise<number | null> {
    return (await this.isCharging()) ? 48 : 22
  }

  override async flash(members: PackMember[], onProgress?: FlashProgress): Promise<void> {
    const total = members.reduce((sum, m) => sum + m.data.length, 0)
    const steps = 80
    for (let i = 1; i <= steps; i++) {
      await wait(FLASH_MS / steps)
      onProgress?.(Math.round((total * i) / steps), total)
    }
    if (members.some((m) => m.name === 'bleware')) version = '2.5.1'
  }
}

export async function connectMockBike(): Promise<{ link: WebBikeLink; session: BikeSession }> {
  await wait(800)
  const device = { name: 'ES3-MOCK', addEventListener() {} }
  const server = {
    connected: true,
    disconnect() {
      this.connected = false
    },
  }
  const link = new WebBikeLink(
    device as unknown as BluetoothDevice,
    server as unknown as BluetoothRemoteGATTServer,
  )
  return { link, session: new MockSession() }
}
