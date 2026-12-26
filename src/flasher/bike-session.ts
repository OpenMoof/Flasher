import { crc32 } from './crc32'
import { AesEcb } from './aes-ecb'
import { hexToBytes } from './hex'
import { buildPack, type PackMember } from './pack'
import { S3S4Transport, type FlashProgress } from './transport'
import type { WebBikeLink } from './web-bike-link'
import type { BikeSeries } from './series'

export interface OpenOptions {
  link: WebBikeLink
  series: BikeSeries
  key: Uint8Array | string // 16-byte AES key
  keyIndex: number // user key id / slot
}

export class BikeSession {
  constructor(private readonly transport: S3S4Transport) {}

  isCharging(): Promise<boolean> {
    return this.transport.isCharging()
  }

  batteryLevel(): Promise<number | null> {
    return this.transport.batteryLevel()
  }

  bleVersion(): Promise<string> {
    return this.transport.bleVersion()
  }

  async flash(members: PackMember[], onProgress?: FlashProgress): Promise<void> {
    if (members.length === 0) throw new Error('add a firmware file first')
    const pack = buildPack(members)
    await this.transport.uploadFirmware(pack, crc32(pack), onProgress)
  }
}

// Logs in to the connected bike and returns a session. A wrong key/slot makes the bike drop
// the connection, surfaced as a failed read/write.
export async function openBike(opts: OpenOptions): Promise<BikeSession> {
  const key = typeof opts.key === 'string' ? hexToBytes(opts.key) : opts.key
  const transport = new S3S4Transport(opts.link, opts.series, new AesEcb(key))
  await transport.login(opts.keyIndex)
  return new BikeSession(transport)
}
