export interface PackMember {
  name: string;      
  data: Uint8Array;
}

// PACK layout (all offsets little-endian, from the start of the archive)
export function buildPack(members: PackMember[]): Uint8Array {
  if (members.length === 0) throw new Error('a PACK needs at least one member');
  const headerBytes = 12, entryBytes = 64, nameBytes = 56;
  const directoryOffset = headerBytes;
  const directorySize = members.length * entryBytes;

  let cursor = directoryOffset + directorySize;
  const offsets = members.map((m) => {
    const at = cursor;
    cursor += m.data.length;
    return at;
  });

  const out = new Uint8Array(cursor);
  const view = new DataView(out.buffer);
  out.set([0x50, 0x41, 0x43, 0x4b], 0); // "PACK"
  view.setUint32(4, directoryOffset, true);
  view.setUint32(8, directorySize, true);

  for (let i = 0; i < members.length; i++) {
    const member = members[i]!;
    const name = new TextEncoder().encode(member.name);
    if (name.length >= nameBytes) throw new Error(`name at most ${nameBytes - 1} characters`);
    const entry = directoryOffset + i * entryBytes;
    out.set(name, entry); // the rest of the name stays zero
    view.setUint32(entry + nameBytes, offsets[i]!, true);
    view.setUint32(entry + nameBytes + 4, member.data.length, true);
  }
  for (let i = 0; i < members.length; i++) out.set(members[i]!.data, offsets[i]!);
  return out;
}
