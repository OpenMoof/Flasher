# OpenMoof Flasher (Web)

A browser-based firmware flasher for VanMoof **S3 / X3** and **S4 / X4** e-bikes.
It talks to the bike over **Web Bluetooth** — no app, no cable, nothing to install.

> ⚠️ Flashing firmware can brick a bike. A wrong or truncated image may leave it
> needing service, and there is no undo. Use at your own risk.

## How it works

The bike accepts a firmware image as a [PACK](src/flasher/pack.ts) archive uploaded
over its documented BLE firmware service. The upload is sent **unencrypted**, in
15-byte blocks, which is the bike's normal update path. Sign-in,
challenge/response and status reads use AES-128-ECB with the bike's key.

To flash you need the bike's **encryption key** and **key slot**. Two ways to get them:

- **VanMoof account** — sign in and the app loads your bikes and their keys.
- **Bike key** — paste the key (32 hex characters) and slot yourself.

## Browser support

Web Bluetooth is required:

- ✅ Chrome, Edge, Opera — desktop and Android
- 🍏 iPhone / iPad — Safari and others have no Web Bluetooth; use the
  [**Bluefy**](https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055) browser
- ❌ Firefox, Safari on macOS

The app shows the right hint for your browser.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
```

Account sign-in in dev goes through a Vite proxy at `/vanmoof/` so the browser
makes same-origin calls (the VanMoof API sends no CORS headers).

```bash
npm run build      # type-check + production build into dist/
npm run preview    # serve the built app
```

## Privacy

Everything runs in your browser. The only thing that leaves your device is your
VanMoof **sign-in** (when you use account login), which goes to VanMoof via the proxy.

## License

GNU Affero General Public License v3.0 or later — see [`LICENSE`](LICENSE).

The bundled Outfit and Doto fonts are under the SIL Open Font License
([Outfit](src/assets/fonts/OFL.txt), [Doto](src/assets/fonts/OFL-Doto.txt)).
