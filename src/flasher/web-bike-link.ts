import type { GattAddress } from './gatt'
import { flashServices } from './gatt'

export class WebBikeLink {
  private readonly chars = new Map<string, BluetoothRemoteGATTCharacteristic>();

  constructor(
    readonly device: BluetoothDevice,
    private readonly server: BluetoothRemoteGATTServer,
  ) {}

  get isOpen(): boolean {
    return this.server.connected;
  }

  private async characteristic(a: GattAddress): Promise<BluetoothRemoteGATTCharacteristic> {
    const key = `${a.service}/${a.characteristic}`;
    let c = this.chars.get(key);
    if (!c) {
      const service = await this.server.getPrimaryService(a.service);
      c = await service.getCharacteristic(a.characteristic);
      this.chars.set(key, c);
    }
    return c;
  }

  async read(a: GattAddress): Promise<Uint8Array> {
    const view = await (await this.characteristic(a)).readValue();
    return new Uint8Array(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength));
  }

  async write(a: GattAddress, value: Uint8Array, withResponse = true): Promise<void> {
    const c = await this.characteristic(a);
    const buffer = new Uint8Array(value.length);
    buffer.set(value);
    if (withResponse) await c.writeValueWithResponse(buffer);
    else await c.writeValueWithoutResponse(buffer);
  }

  close(): void {
    this.server.disconnect();
  }
}

// Prompts the browser's device chooser, connects GATT. Must be called from a user gesture
// A namePrefix (ES3-/ES4-) narrows the picker to that series bikes
export async function requestBike(opts: { namePrefix?: string } = {}): Promise<WebBikeLink> {
  if (!navigator.bluetooth) throw new Error('This browser has no Web Bluetooth support.');
  const services = flashServices();
  const options: RequestDeviceOptions = opts.namePrefix
    ? { filters: [{ namePrefix: opts.namePrefix }], optionalServices: services }
    : { acceptAllDevices: true, optionalServices: services };
  const device = await navigator.bluetooth.requestDevice(options);
  if (!device.gatt) throw new Error('The selected device exposes no GATT server.');
  const server = await device.gatt.connect();
  return new WebBikeLink(device, server);
}
