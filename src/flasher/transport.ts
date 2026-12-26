import { AesEcb } from './aes-ecb';
import type { WebBikeLink } from './web-bike-link'
import { address, CHAR } from './gatt'
import type { BikeSeries } from './series'

export type FlashProgress = (sent: number, total: number) => void;

// AES-128-ECB(key, [nonce 2][payload]
function nonceFrame(nonce: Uint8Array, payload: Uint8Array): Uint8Array {
  if (nonce.length !== 2) throw new Error('nonce must be 2 bytes');
  const body = nonce.length + payload.length;
  const length = body <= 16 ? 16 : Math.ceil(body / 16) * 16;
  const out = new Uint8Array(length);
  out.set(nonce, 0);
  out.set(payload, 2);
  return out;
}

export class S3S4Transport {
  constructor(
    private readonly link: WebBikeLink,
    private readonly series: BikeSeries,
    private readonly cipher: AesEcb,
  ) {}

  // Logs in with the user key and its slot number. A wrong key/slot makes the firmware drop
  // the connection
  async login(keyIndex: number): Promise<void> {
    const challenge = await this.link.read(address(this.series, CHAR.challenge));
    const nonce = challenge.slice(0, 2);

    const plaintext = new Uint8Array(16);
    plaintext.set(nonce, 0);
    const encrypted = this.cipher.encrypt(plaintext);

    const request = new Uint8Array(20);
    request.set(encrypted, 0);
    new DataView(request.buffer).setUint32(16, keyIndex);
    await this.link.write(address(this.series, CHAR.keyIndex), request);
  }

  private async readDecrypted(charId: number): Promise<Uint8Array> {
    const raw = await this.link.read(address(this.series, charId))
    return raw.length > 0 && raw.length % 16 === 0 ? this.cipher.decrypt(raw) : raw
  }

  async isCharging(): Promise<boolean> {
    const data = await this.readDecrypted(CHAR.motorBatteryState)
    return data.length > 0 && data[0] === 1
  }

  // Motor battery state of charge, 0-100, or null if the bike reports nothing readable.
  async batteryLevel(): Promise<number | null> {
    const data = await this.readDecrypted(CHAR.motorBatteryLevel)
    return data.length > 0 ? data[0]! : null
  }

  // Bleware version: ASCII up to the first zero byte, empty if the bike reports none
  async bleVersion(): Promise<string> {
    const data = await this.readDecrypted(CHAR.bleChipFirmwareVersion)
    const end = data.indexOf(0)
    return String.fromCharCode(...(end < 0 ? data : data.subarray(0, end)))
  }

  private async writeEncrypted(charId: number, payload: Uint8Array): Promise<void> {
    const challenge = await this.link.read(address(this.series, CHAR.challenge));
    const frame = nonceFrame(challenge.slice(0, 2), payload);
    await this.link.write(address(this.series, charId), this.cipher.encrypt(frame));
  }

  // Writes firmware metadata, then pushes the plaintext PACK in 15-byte blocks
  async uploadFirmware(file: Uint8Array, crc32Value: number, onProgress?: FlashProgress): Promise<void> {
    if (file.length === 0) throw new Error('firmware is empty');

    const metadata = new Uint8Array(9);
    metadata[0] = 0; 
    const mv = new DataView(metadata.buffer);
    mv.setUint32(1, file.length);    
    mv.setUint32(5, crc32Value >>> 0);
    await this.writeEncrypted(CHAR.firmwareMetadata, metadata);

    const blockSize = 15;
    const target = address(this.series, CHAR.firmwareBlock);
    for (let offset = 0; offset < file.length; offset += blockSize) {
      if (!this.link.isOpen) throw new Error('the bike disconnected during the upload');
      const end = Math.min(offset + blockSize, file.length);
      await this.link.write(target, file.slice(offset, end), false);
      onProgress?.(end, file.length);
      await new Promise<void>((r) => setTimeout(r, 40));
    }
  }
}
