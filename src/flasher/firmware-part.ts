export interface FirmwarePart {
  readonly key: string;
  readonly prefix: string;
  readonly label: string;
  readonly memberName: string;
}

export const FIRMWARE_PARTS: readonly FirmwarePart[] = [
  { key: 'main', prefix: 'ma', label: 'Main controller', memberName: 'mainware' },
  { key: 'motor', prefix: 'mo', label: 'Motor', memberName: 'motor' },
  { key: 'shifter', prefix: 'sh', label: 'E-shifter', memberName: 'shifter' },
  { key: 'battery', prefix: 'ba', label: 'Battery', memberName: 'battery' },
  { key: 'batteryBootloader', prefix: 'bm', label: 'Battery bootloader', memberName: 'bmbootloader' },
  { key: 'ble', prefix: 'bl', label: 'BLE chip', memberName: 'bleware' },
];

// Best guess for a dropped file, falling back to the main controller.
export function guessPart(fileName: string): FirmwarePart {
  const name = fileName.toLowerCase();
  for (const part of FIRMWARE_PARTS) {
    if (name.startsWith(part.prefix) || name.includes(part.key.toLowerCase())) return part;
  }
  return FIRMWARE_PARTS[0]!;
}
