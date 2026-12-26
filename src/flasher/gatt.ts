import type { BikeSeries } from './series'

export interface GattAddress {
  service: string;         
  characteristic: string;
}

const S3_BASE = (id16: number) => `6acc${hex4(id16)}-e631-4069-944d-b8ca7598ad50`;
const S4_BASE = (id16: number) => `278d${hex4(id16)}-4692-039f-3445-a23fc55333d0`;

function hex4(id: number): string {
  return id.toString(16).padStart(4, '0');
}

export const CHAR = {
  challenge: 0x5501,
  keyIndex: 0x5502,
  motorBatteryLevel: 0x5541,
  motorBatteryState: 0x5542,
  bleChipFirmwareVersion: 0x554b,
  firmwareMetadata: 0x5511,
  firmwareBlock: 0x5512,
} as const;

export function address(series: BikeSeries, charId: number): GattAddress {
  const serviceId = charId & 0xfff0;
  const base = series === 's3' ? S3_BASE : S4_BASE;
  return { service: base(serviceId), characteristic: base(charId) };
}

export function flashServices(): string[] {
  const serviceIds = [0x5500, 0x5510, 0x5540];
  return serviceIds.flatMap((id) => [S3_BASE(id), S4_BASE(id)]);
}

// The name a bike advertises: ES3-/ES4- then the MAC (12 hex digits, upper case, no colons)
export function advertisedName(series: BikeSeries, mac: string): string {
  const digits = mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
  return (series === 's3' ? 'ES3-' : 'ES4-') + digits;
}
