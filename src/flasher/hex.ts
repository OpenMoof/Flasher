export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/[\s:]/g, '')
  if (clean.length % 2 !== 0) throw new Error('hex must have an even length')
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i++) {
    const byte = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16)
    if (Number.isNaN(byte)) throw new Error('invalid hex')
    out[i] = byte
  }
  return out
}
