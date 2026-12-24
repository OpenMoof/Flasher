import aesjs from 'aes-js'

export class AesEcb {
  private readonly ecb: { encrypt(d: Uint8Array): Uint8Array; decrypt(d: Uint8Array): Uint8Array }

  constructor(key: Uint8Array) {
    if (key.length !== 16) throw new Error('key must be 16 bytes')
    this.ecb = new aesjs.ModeOfOperation.ecb(key)
  }

  encrypt(data: Uint8Array): Uint8Array {
    if (data.length % 16 !== 0) throw new Error('data length must be a multiple of 16')
    return this.ecb.encrypt(data)
  }

  decrypt(data: Uint8Array): Uint8Array {
    if (data.length % 16 !== 0) throw new Error('data length must be a multiple of 16')
    return this.ecb.decrypt(data)
  }
}
