<script setup lang="ts">
import { computed, reactive, shallowRef, ref, onMounted, onUnmounted } from 'vue'
import logoUrl from './assets/om_logo.svg'
import firmwareUrl from './assets/firmware_icon.svg'
import bikeReminderUrl from './assets/bike_has_connetion_reminder_ilustration.svg'
import batteryReminderUrl from './assets/battery_reminder_ilustration.svg'
import securityWarningUrl from './assets/bike_security_warning.svg'
import {
  PhGlobe,
  PhGithubLogo,
  PhArrowsClockwise,
  PhDiscordLogo,
  PhSignIn,
  PhSignOut,
  PhKey,
  PhBluetooth,
  PhLightning,
  PhShieldCheck,
  PhCaretLeft,
  PhCaretRight,
  PhBatteryCharging,
  PhBatteryWarning,
  PhBatteryMedium,
  PhCheckCircle,
} from '@phosphor-icons/vue'
import {
  requestBike,
  advertisedName,
  openBike,
  signIn,
  listBikes,
  guessPart,
  latestBleware,
  downloadBleware,
  isOlder,
  PATCHED_BLEWARE,
  FIRMWARE_PARTS,
  type AccountBike,
  type FirmwarePart,
  type BikeSeries,
} from './flasher'
import BlewarePopup from './components/BlewarePopup.vue'
import BikeIcon from './components/BikeIcon.vue'
import KnownIssue from './components/KnownIssue.vue'
import SelectMenu from './components/SelectMenu.vue'
import { t, lang, setLang, LANGUAGES } from './i18n'

type Stage = 'setup' | 'flashing' | 'done' | 'error'
type Mode = 'account' | 'manual'
type Step = 'auth' | 'bikes' | 'connect' | 'flash'

interface DroppedFile {
  id: number
  name: string
  data: Uint8Array
  partKey: string
  only?: BikeSeries // the image runs on this series alone
}

function partOf(key: string): FirmwarePart {
  return FIRMWARE_PARTS.find((p) => p.key === key) ?? FIRMWARE_PARTS[0]!
}

const languageOptions = LANGUAGES.map((l) => ({
  value: l.code,
  label: l.label,
  short: l.code.toUpperCase(),
}))
const partOptions = computed(() =>
  FIRMWARE_PARTS.map((p) => ({ value: p.key, label: t('part.' + p.key) })),
)

const WEIGHT = 'duotone' as const
const appVersion = __APP_VERSION__
const hasBluetooth = typeof navigator !== 'undefined' && !!navigator.bluetooth
// iOS/iPadOS has no Web Bluetooth in any browser except Bluefy (iPadOS reports as MacIntel).
const isIos =
  typeof navigator !== 'undefined' &&
  (/iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

const step = ref<Step>('auth')

// MOCK: a pretend bike, on the dev server only (see flasher/mock-bike.ts)
const mockLabel = import.meta.env.DEV ? 'Mock bike (dev only)' : ''
const mock = ref(false)
function useMockBike() {
  if (!import.meta.env.DEV) return
  mock.value = true
  mode.value = 'manual'
  series.value = 's3'
  keyHex.value = '0'.repeat(32)
  step.value = 'connect'
}

// credentials
const mode = ref<Mode>('account')
const isAccount = computed(() => mode.value === 'account')
const email = ref('')
const password = ref('')
const token = ref('')
const bikes = ref<AccountBike[]>([])
const selectedId = ref('')
const signinBusy = ref(false)
const signinError = ref('')

const series = ref<BikeSeries>('s3')
const keyHex = ref('')
const keyIndex = ref(0)

const keyValid = computed(() => /^[0-9a-fA-F]{32}$/.test(keyHex.value.replace(/[\s:]/g, '')))
const selectedBike = computed(() => bikes.value.find((b) => b.id === selectedId.value) ?? null)
const creds = computed(() => {
  if (isAccount.value) {
    const b = selectedBike.value
    return b ? { series: b.series, key: b.keyHex, keyIndex: b.keyIndex } : null
  }
  return keyValid.value ? { series: series.value, key: keyHex.value, keyIndex: keyIndex.value } : null
})
const bikeLabel = computed(() => {
  if (isAccount.value) return selectedBike.value?.name ?? 'bike'
  return series.value === 's3' ? 'S3 / X3' : 'S4 / X4'
})
// Connect-step title: the connected device's name if we have it, else the bike label.
const connectTitle = computed(() => deviceName.value || bikeLabel.value || t('step.connect'))
// The name the bike advertises in the Bluetooth picker: ES3-/ES4- then the MAC.
const deviceHint = computed(() => {
  const b = selectedBike.value
  if (isAccount.value) return b && b.mac ? advertisedName(b.series, b.mac) : 'ES3-… / ES4-…'
  return advertisedName(series.value, '') + '…'
})

// connection + session
const link = shallowRef<Awaited<ReturnType<typeof requestBike>> | null>(null)
const session = shallowRef<Awaited<ReturnType<typeof openBike>> | null>(null)
const deviceName = ref('')
const bleVersion = ref('')
const warningDismissed = ref(false)
const patchBusy = ref(false)
const patchFailed = ref(false)
// S3/X3 only: the patched Bleware does not run on an S4/X4.
const vulnerable = computed(
  () => creds.value?.series === 's3' && isOlder(bleVersion.value, PATCHED_BLEWARE),
)
const connecting = ref(false)
const connectError = ref('')

// battery / charger heads-up (never blocks the flash)
const charging = ref(false)
const chargerChecked = ref(false)
const batteryLevel = ref<number | null>(null)
const lowBattery = computed(() => batteryLevel.value !== null && batteryLevel.value < 30)
// The heads-up line: a style class plus the translated message.
const batteryHint = computed<{ cls: string; text: string }>(() => {
  if (!chargerChecked.value) return { cls: '', text: t('battery.checking') }
  const pct = batteryLevel.value
  if (charging.value)
    return { cls: 'ok', text: pct !== null ? t('battery.charging', { percent: pct }) : t('battery.chargingUnknown') }
  if (lowBattery.value) return { cls: 'danger', text: t('battery.low', { percent: pct ?? 0 }) }
  return { cls: '', text: pct !== null ? t('battery.ok', { percent: pct }) : t('battery.unknown') }
})
let chargerTimer = 0

// firmware
const files = reactive<DroppedFile[]>([])
const dragging = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
let nextId = 1

// flashing
const stage = ref<Stage>('setup')
const progress = ref(0)
const status = ref('')
const errorText = ref('')
let flashStart = 0
const confirming = ref(false)
const confirmText = ref('')

const busy = computed(() => stage.value === 'flashing')
const canFlash = computed(
  () =>
    session.value !== null &&
    files.length > 0 &&
    !wrongSeries.value &&
    !busy.value,
)
// OpenMoof Bleware is built for the S3/X3 module; it must never reach an S4/X4.
const wrongSeries = computed(() => files.some((f) => f.only && f.only !== creds.value?.series))

function messageOf(e: unknown): string {
  if (e instanceof DOMException && e.name === 'NotFoundError') return t('err.nobike')
  if (e instanceof Error) return e.message
  return String(e)
}


function back() {
  if (step.value === 'flash') {
    step.value = 'connect'
  } else if (step.value === 'connect') {
    disconnect()
    step.value = isAccount.value ? 'bikes' : 'auth'
    // MOCK
    if (mock.value) {
      mock.value = false
      mode.value = 'account'
      keyHex.value = ''
    }
  } else if (step.value === 'bikes') {
    step.value = 'auth'
  }
}


async function doSignIn() {
  signinBusy.value = true
  signinError.value = ''
  try {
    token.value = await signIn(email.value, password.value)
    bikes.value = await listBikes(token.value)
    if (bikes.value.length === 1) selectedId.value = bikes.value[0]!.id
    step.value = 'bikes'
  } catch (e) {
    signinError.value = messageOf(e)
  } finally {
    signinBusy.value = false
  }
}

function signOut() {
  token.value = ''
  bikes.value = []
  selectedId.value = ''
  password.value = ''
}

function pickBike(id: string) {
  selectedId.value = id
  step.value = 'connect'
}

function manualContinue() {
  if (keyValid.value) step.value = 'connect'
}

// --- connect + charger ---
async function connect() {
  const c = creds.value
  if (!c) return
  connecting.value = true
  warningDismissed.value = false
  patchFailed.value = false
  connectError.value = ''
  try {
    // MOCK
    if (import.meta.env.DEV && mock.value) {
      const bike = await (await import('./flasher/mock-bike')).connectMockBike()
      deviceName.value = bike.link.device.name ?? ''
      session.value = bike.session
      link.value = bike.link
      await loadBleVersion()
      if (session.value) startCharger()
      return
    }
    const l = await requestBike({ namePrefix: c.series === 's3' ? 'ES3-' : 'ES4-' })
    l.device.addEventListener('gattserverdisconnected', onDisconnected)
    deviceName.value = l.device.name || 'bike'
    session.value = await openBike({ link: l, series: c.series, key: c.key, keyIndex: c.keyIndex })
    link.value = l
    // Before the charger polling: Web Bluetooth rejects overlapping GATT operations.
    await loadBleVersion()
    if (session.value) startCharger()
  } catch (e) {
    connectError.value = messageOf(e)
    link.value?.close()
    link.value = null
    session.value = null
    deviceName.value = ''
  } finally {
    connecting.value = false
  }
}

async function loadBleVersion() {
  const s = session.value
  bleVersion.value = ''
  if (!s) return
  try {
    const version = await s.bleVersion()
    if (session.value === s) bleVersion.value = version
  } catch {
    // informational only, flashing works without it
  }
}

function onDisconnected() {
  if (busy.value) return
  stopCharger()
  link.value = null
  session.value = null
  deviceName.value = ''
}

function disconnect() {
  stopCharger()
  link.value?.close()
  link.value = null
  session.value = null
  deviceName.value = ''
}

async function checkCharger() {
  const s = session.value
  if (!s || !link.value?.isOpen || busy.value) return
  try {
    charging.value = await s.isCharging()
    batteryLevel.value = await s.batteryLevel()
    chargerChecked.value = true
  } catch {
    // transient read during a busy connection
  }
}

function startCharger() {
  chargerChecked.value = false
  charging.value = false
  batteryLevel.value = null
  void checkCharger()
  chargerTimer = window.setInterval(() => void checkCharger(), 2500)
}

function stopCharger() {
  if (chargerTimer) {
    clearInterval(chargerTimer)
    chargerTimer = 0
  }
}

// Adds the patched Bleware to the flash list, then moves on to the charger check.
async function installPatch() {
  patchBusy.value = true
  patchFailed.value = false
  try {
    const release = await latestBleware()
    if (!release || isOlder(release.version, PATCHED_BLEWARE)) throw new Error('no patched release')
    useBleware({ name: `bleware-${release.version}.bin`, data: await downloadBleware(release) })
    warningDismissed.value = true
  } catch {
    patchFailed.value = true
  } finally {
    patchBusy.value = false
  }
}

function toFlash() {
  step.value = 'flash'
}

// --- firmware ---
async function addFiles(list: FileList) {
  for (const f of Array.from(list)) {
    const data = new Uint8Array(await f.arrayBuffer())
    files.push({ id: nextId++, name: f.name, data, partKey: guessPart(f.name).key })
  }
}

function browse() {
  fileInput.value?.click()
}

async function onPick(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files) await addFiles(input.files)
  input.value = ''
}

async function onDrop(e: DragEvent) {
  dragging.value = false
  if (e.dataTransfer?.files) await addFiles(e.dataTransfer.files)
}

function removeFile(id: number) {
  const i = files.findIndex((f) => f.id === id)
  if (i >= 0) files.splice(i, 1)
}

function kb(bytes: number) {
  return Math.round(bytes / 1024)
}

function eta(sent: number, total: number): string {
  if (flashStart === 0 || sent <= 0) return '–:––'
  const elapsed = Date.now() - flashStart
  if (elapsed <= 0) return '–:––'
  const remaining = (elapsed * (total - sent)) / sent
  const secs = Math.ceil(remaining / 1000)
  return Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')
}

function askFlash() {
  confirmText.value = ''
  confirming.value = true
}

async function doFlash() {
  confirming.value = false
  const s = session.value
  // Checked again: the file list can change while the confirmation is open.
  if (!s || !canFlash.value) return
  stopCharger()
  stage.value = 'flashing'
  progress.value = 0
  status.value = ''
  errorText.value = ''
  flashStart = Date.now()
  try {
    await s.flash(
      files.map((f) => ({ name: partOf(f.partKey).memberName, data: f.data })),
      (sent, total) => {
        progress.value = sent / total
        status.value = t('status.uploading', { sent: kb(sent), total: kb(total), eta: eta(sent, total) })
      },
    )
    stage.value = 'done'
    status.value = t('status.done')
  } catch (e) {
    stage.value = 'error'
    errorText.value = messageOf(e)
  }
}

function reset() {
  stage.value = 'setup'
  progress.value = 0
  status.value = ''
  errorText.value = ''
}

// --- firmware release popup ---
const updateOpen = ref(false)
const updateRoot = ref<HTMLElement | null>(null)

// Small bubble under the update button on page load, naming the latest version for a while.
const HINT_MS = 8000
const hintVersion = ref('')
let hintTimer = 0

async function showHint() {
  try {
    const release = await latestBleware()
    if (!release || updateOpen.value) return
    hintVersion.value = release.version
    hintTimer = window.setTimeout(hideHint, HINT_MS)
  } catch {
    // only a hint; the popup itself reports errors
  }
}

function hideHint() {
  clearTimeout(hintTimer)
  hintVersion.value = ''
}

function toggleUpdate() {
  hideHint()
  updateOpen.value = !updateOpen.value
}

// Takes the place of any Bleware file already listed: a PACK carries one image per part.
function useBleware(file: { name: string; data: Uint8Array }) {
  if (busy.value) return
  for (const f of files.filter((f) => f.partKey === 'ble')) removeFile(f.id)
  files.push({ id: nextId++, name: file.name, data: file.data, partKey: 'ble', only: 's3' })
}

function closeUpdateOutside(e: PointerEvent) {
  if (!updateRoot.value?.contains(e.target as Node)) updateOpen.value = false
}

function closeUpdateOnEscape(e: KeyboardEvent) {
  if (e.key === 'Escape') updateOpen.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', closeUpdateOutside)
  document.addEventListener('keydown', closeUpdateOnEscape)
  void showHint()
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', closeUpdateOutside)
  document.removeEventListener('keydown', closeUpdateOnEscape)
  hideHint()
  stopCharger()
})
</script>

<template>
  <main class="page">
    <header class="site-header">
      <div class="brand">
        <img :src="logoUrl" alt="OpenMoof" class="logo" />
        <span class="app-version">v{{ appVersion }}</span>
      </div>
      <div class="top-actions">
        <PhGlobe :size="18" :weight="WEIGHT" class="globe" />
        <SelectMenu
          :model-value="lang"
          :options="languageOptions"
          label="Language"
          @update:model-value="setLang"
        />
        <a class="icon-btn" href="https://github.com/OpenMoof" target="_blank" rel="noopener" aria-label="GitHub">
          <PhGithubLogo :size="20" :weight="WEIGHT" />
        </a>
        <div ref="updateRoot" class="update">
          <button
            class="icon-btn"
            type="button"
            :disabled="busy"
            :title="t('update.button')"
            :aria-label="t('update.button')"
            :aria-expanded="updateOpen"
            @click="toggleUpdate"
          >
            <PhArrowsClockwise :size="20" :weight="WEIGHT" />
          </button>
          <Transition name="hint">
            <button v-if="hintVersion && !busy" class="update-hint" type="button" @click="toggleUpdate">
              {{ t('update.hint') }} <strong>{{ hintVersion }}</strong>
            </button>
          </Transition>
          <BlewarePopup v-if="updateOpen" :installed="bleVersion" :blocked="step !== 'auth' && creds?.series === 's4'" @use="useBleware" />
        </div>
        <a class="icon-btn" href="https://discord.gg/ja4h4Ac8fe" target="_blank" rel="noopener" aria-label="Discord">
          <PhDiscordLogo :size="20" :weight="WEIGHT" />
        </a>
      </div>
    </header>

    <div class="card">
      <div v-if="step !== 'auth'" class="step-head">
        <button class="back" :disabled="busy" @click="back"><PhCaretLeft :size="18" :weight="WEIGHT" /></button>
        <h1 class="title">
          {{ step === 'bikes' ? t('step.bikes') : step === 'connect' ? connectTitle : t('step.flash', { name: bikeLabel }) }}
        </h1>
      </div>

      <p v-if="!hasBluetooth" class="banner">
        <template v-if="isIos">
          {{ t('banner.ios') }}
          <a href="https://apps.apple.com/us/app/bluefy-web-ble-browser/id1492822055" target="_blank" rel="noopener">Bluefy</a>.
        </template>
        <template v-else>{{ t('banner.nobluetooth') }}</template>
      </p>

      <!-- STEP 1: sign in -->
      <template v-if="step === 'auth'">
        <h1 class="auth-title">{{ mode === 'account' ? t('title.signin') : t('title.bikekey') }}</h1>
        <p class="lead">
          {{ mode === 'account' ? t('lead.account') : t('lead.manual') }}
        </p>

        <template v-if="mode === 'account'">
          <input v-model="email" class="field" type="email" :placeholder="t('field.email')" autocomplete="username" />
          <input
            v-model="password"
            class="field"
            type="password"
            :placeholder="t('field.password')"
            autocomplete="current-password"
            @keyup.enter="doSignIn"
          />
          <button class="primary" :disabled="signinBusy || !email || !password" @click="doSignIn">
            <PhSignIn :size="19" :weight="WEIGHT" />
            {{ signinBusy ? t('btn.signingin') : t('btn.signin') }}
          </button>
          <p v-if="signinError" class="error">{{ signinError }}</p>
          <button class="link" @click="mode = 'manual'">
            <PhKey :size="15" :weight="WEIGHT" /> {{ t('link.havekey') }}
          </button>
        </template>

        <template v-else>
          <div class="segmented">
            <button :class="{ on: series === 's3' }" @click="series = 's3'">S3 / X3</button>
            <button :class="{ on: series === 's4' }" @click="series = 's4'">S4 / X4</button>
          </div>
          <input
            v-model="keyHex"
            class="field mono"
            :placeholder="t('field.key')"
            spellcheck="false"
            autocomplete="off"
          />
          <input v-model.number="keyIndex" class="field" type="number" min="0" :placeholder="t('field.keyindex')" />
          <p v-if="keyHex && !keyValid" class="error">{{ t('err.key') }}</p>
          <button class="primary" :disabled="!keyValid" @click="manualContinue">
            {{ t('btn.continue') }} <PhCaretRight :size="18" :weight="WEIGHT" />
          </button>
          <button class="link" @click="mode = 'account'">
            <PhSignIn :size="15" :weight="WEIGHT" /> {{ t('link.useaccount') }}
          </button>
        </template>
        <!-- MOCK -->
        <button v-if="mockLabel" class="link" @click="useMockBike">
          <BikeIcon :size="20" /> {{ mockLabel }}
        </button>
      </template>

      <!-- STEP 2: pick a bike -->
      <template v-else-if="step === 'bikes'">
        <div class="connected">
          <span class="grow">{{ t('auth.signedin') }}</span>
          <button class="ghost" @click="signOut(); step = 'auth'"><PhSignOut :size="16" :weight="WEIGHT" /> {{ t('btn.signout') }}</button>
        </div>
        <p v-if="bikes.length === 0" class="empty">
          <BikeIcon :size="52" />
          <span>{{ t('bikes.empty') }}</span>
        </p>
        <button v-for="b in bikes" :key="b.id" class="pick" @click="pickBike(b.id)">
          <BikeIcon :size="38" class="pick-glyph" />
          <div class="grow">
            <p class="pick-name">{{ b.name }}</p>
            <p class="pick-sub">{{ b.series === 's3' ? 'S3 / X3' : 'S4 / X4' }} · {{ b.frameNumber }}</p>
          </div>
          <PhCaretRight :size="18" :weight="WEIGHT" class="pick-caret" />
        </button>
      </template>

      <!-- STEP 3: connect + charger gate -->
      <template v-else-if="step === 'connect'">
        <!-- also while connecting: the version is read before the next view is chosen -->
        <template v-if="!session || connecting">
          <img :src="bikeReminderUrl" class="illus" alt="" />
          <p class="lead">{{ t('connect.lead', { name: bikeLabel }) }}</p>
          <button class="primary" :disabled="(!hasBluetooth && !mock) || !creds || connecting" @click="connect">
            <PhBluetooth :size="19" :weight="WEIGHT" />
            {{ connecting ? t('btn.connecting') : t('btn.connect') }}
          </button>
          <p class="hint">{{ t('connect.hint', { name: deviceHint }) }}</p>
          <p v-if="connectError" class="error">{{ connectError }}</p>
        </template>
        <template v-else-if="vulnerable && !warningDismissed">
          <img :src="securityWarningUrl" class="illus" alt="" />
          <h2 class="warn-title">{{ t('warn.title') }}</h2>
          <p class="lead">{{ t('warn.body', { version: bleVersion }) }}</p>
          <button class="primary" :disabled="patchBusy" @click="installPatch">
            <PhShieldCheck :size="19" :weight="WEIGHT" />
            {{ patchBusy ? t('update.downloading') : t('warn.install') }}
          </button>
          <p v-if="patchFailed" class="error">{{ t('warn.failed') }}</p>
          <button class="link" :disabled="patchBusy" @click="warningDismissed = true">{{ t('warn.skip') }}</button>
          <KnownIssue />
        </template>
        <template v-else>
          <img :src="batteryReminderUrl" class="illus" alt="" />
          <div class="connected">
            <span class="dot" />
            <div class="grow">
              <span>{{ t('connect.connected', { name: deviceName }) }}</span>
              <p v-if="bleVersion" class="pick-sub">{{ t('connect.bleversion', { version: bleVersion }) }}</p>
            </div>
            <button class="ghost" @click="disconnect"><PhSignOut :size="16" :weight="WEIGHT" /> {{ t('btn.disconnect') }}</button>
          </div>
          <div class="charger" :class="batteryHint.cls">
            <PhBatteryCharging v-if="charging" :size="20" :weight="WEIGHT" />
            <PhBatteryWarning v-else-if="lowBattery" :size="20" :weight="WEIGHT" />
            <PhBatteryMedium v-else :size="20" :weight="WEIGHT" />
            <span>{{ batteryHint.text }}</span>
          </div>
          <button class="primary" @click="toFlash">
            {{ t('btn.continue') }} <PhCaretRight :size="18" :weight="WEIGHT" />
          </button>
        </template>
      </template>

      <!-- STEP 4: firmware + flash -->
      <template v-else>
        <div
          class="drop"
          :class="{ dragging }"
          @click="browse"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <img :src="firmwareUrl" alt="" class="glyph" />
          <p class="drop-hint">{{ t('firmware.drop') }}</p>
          <p class="drop-sub">{{ t('firmware.browse') }}</p>
        </div>
        <input ref="fileInput" type="file" multiple accept=".bin,.img,.pak" hidden @change="onPick" />

        <div v-for="f in files" :key="f.id" class="file">
          <div class="grow">
            <p class="file-name">{{ f.name }}</p>
            <p class="file-sub">{{ t('file.sentas', { kb: kb(f.data.length), name: partOf(f.partKey).memberName }) }}</p>
          </div>
          <SelectMenu v-model="f.partKey" :options="partOptions" :label="f.name" :disabled="busy" />
          <button class="x" :disabled="busy" title="Remove" @click="removeFile(f.id)">✕</button>
        </div>

        <p v-if="wrongSeries" class="error">{{ t('update.s3only') }}</p>
        <div v-if="status" class="status" :class="{ ok: stage === 'done' }">{{ status }}</div>
        <p v-if="errorText" class="error">{{ errorText }}</p>
        <div v-if="busy" class="bar"><span :style="{ width: Math.round(progress * 100) + '%' }" /></div>

        <button v-if="stage !== 'done'" class="primary flash" :disabled="!canFlash" @click="askFlash">
          <PhLightning :size="19" :weight="WEIGHT" />
          {{ busy ? t('btn.flashing') : t('btn.flash') }}
        </button>
        <div v-else class="done">
          <PhCheckCircle :size="20" :weight="WEIGHT" />
          <span>{{ t('done.short') }}</span>
        </div>
      </template>
    </div>

    <footer class="footer">
      <PhShieldCheck :size="15" :weight="WEIGHT" />
      <span>{{ t('footer.local') }}</span>
    </footer>

    <div v-if="confirming" class="overlay" @click.self="confirming = false">
      <div class="dialog">
        <p class="dialog-title">{{ t('confirm.title', { name: bikeLabel }) }}</p>
        <p class="dialog-body">{{ t('confirm.body', { count: files.length }) }}</p>
        <p class="dialog-body">{{ t('confirm.type') }}</p>
        <input v-model="confirmText" class="field" placeholder="UPDATE" spellcheck="false" />
        <div class="dialog-actions">
          <button class="ghost" @click="confirming = false">{{ t('btn.cancel') }}</button>
          <button class="primary" :disabled="confirmText.trim() !== 'UPDATE'" @click="doFlash">{{ t('btn.flashaction') }}</button>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 88px 16px 72px;
}
.card {
  width: 100%;
  max-width: 440px;
  background: var(--card);
  border: 1px solid var(--divider);
  border-radius: 20px;
  padding: 22px 24px 26px;
}
.site-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  background: linear-gradient(to bottom, var(--bg) 55%, transparent);
  z-index: 5;
}
.logo {
  height: 22px;
  display: block;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}
.app-version {
  color: #7c7c78;
  -webkit-text-stroke: 1px currentColor; /* outlines the letters, joining the dots */
  font-family: var(--font-dots);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
}
.top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.globe {
  color: var(--muted);
}
.update {
  position: relative;
}
.update-hint {
  position: absolute;
  top: calc(100% + 10px);
  right: -6px;
  background: var(--card-2);
  color: var(--text);
  border: 1px solid var(--divider);
  border-radius: 12px;
  padding: 8px 12px;
  font: inherit;
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
}
.update-hint strong {
  color: var(--accent);
}
/* the arrow, centred under the 34px update button */
.update-hint::before {
  content: '';
  position: absolute;
  top: -5px;
  right: 17px;
  width: 8px;
  height: 8px;
  background: inherit;
  border: inherit;
  border-right: none;
  border-bottom: none;
  transform: rotate(45deg);
}
.hint-enter-active,
.hint-leave-active {
  transition: opacity 0.25s, transform 0.25s;
}
.hint-enter-from,
.hint-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: var(--field);
  color: var(--text);
  text-decoration: none;
  border: none;
  padding: 0;
  cursor: pointer;
}
.icon-btn:hover {
  color: var(--accent);
}
.icon-btn:disabled {
  color: var(--muted);
  cursor: default;
}
.step-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: var(--field);
  color: var(--text);
  border: none;
  cursor: pointer;
}
.back:disabled {
  color: var(--muted);
  cursor: default;
}
.title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
}
.auth-title {
  margin: 0 0 6px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.3px;
}
.lead {
  color: var(--muted);
  font-size: 14px;
  margin: 0 0 18px;
  line-height: 1.45;
}
.warn-title {
  margin: 0 0 6px;
  font-size: 20px;
  font-weight: 700;
  color: var(--danger);
}
.illus {
  display: block;
  width: 100%;
  max-width: 240px;
  margin: 4px auto 18px;
}
.banner a {
  color: inherit;
  font-weight: 600;
}
.banner {
  background: rgba(255, 107, 94, 0.12);
  color: var(--danger);
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 13px;
  margin: 0 0 16px;
}
.field {
  width: 100%;
  background: var(--field);
  color: var(--text);
  border: none;
  border-radius: 12px;
  padding: 13px 14px;
  font: inherit;
  margin-bottom: 10px;
}
.field::placeholder {
  color: var(--muted);
}
.mono {
  font-family: ui-monospace, monospace;
  letter-spacing: 0.02em;
}
.segmented {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
.segmented button {
  flex: 1;
  background: var(--field);
  color: var(--muted);
  border: none;
  border-radius: 12px;
  padding: 11px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
}
.segmented button.on {
  background: var(--accent);
  color: #000;
}
.primary {
  width: 100%;
  height: 46px;
  background: var(--accent);
  color: #000;
  border: none;
  border-radius: 14px;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.primary:disabled {
  background: var(--field);
  color: var(--muted);
  cursor: default;
}
.ghost {
  background: var(--field);
  color: var(--text);
  border: none;
  border-radius: 12px;
  padding: 9px 14px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.note {
  color: var(--muted);
  font-size: 12px;
  margin: 10px 0 0;
  line-height: 1.4;
}
.link {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  background: none;
  border: none;
  color: var(--muted);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  margin-top: 14px;
  padding: 6px;
}
.link:hover {
  color: var(--accent);
}
.hint {
  color: var(--muted);
  font-size: 13px;
  text-align: center;
  margin: 12px 0 0;
  line-height: 1.4;
}
.hint strong {
  color: var(--text);
  font-weight: 600;
}
.footer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 14px 16px;
  color: var(--muted);
  font-size: 12px;
  text-align: center;
  background: linear-gradient(to top, var(--bg) 55%, transparent);
}
.footer svg {
  flex: none;
}
.connected {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--card-2);
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 12px;
}
.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--success);
  flex: none;
}
.grow {
  flex: 1;
  min-width: 0;
}
.charger {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
  padding: 2px 2px 14px;
}
.charger.ok {
  color: var(--success);
}
.charger.danger {
  color: var(--danger);
  font-weight: 600;
}
.charger svg {
  flex: none;
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--muted);
  text-align: center;
  padding: 24px 0;
}
.pick {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  background: var(--card-2);
  border: 1px solid transparent;
  border-radius: 14px;
  padding: 12px 14px;
  margin-bottom: 10px;
  cursor: pointer;
}
.pick:hover {
  border-color: var(--divider);
}
.pick-glyph {
  color: var(--accent);
  flex: none;
}
.pick-caret {
  color: var(--muted);
  flex: none;
}
.pick-name {
  margin: 0;
  font-weight: 600;
  color: var(--text);
}
.pick-sub {
  margin: 3px 0 0;
  color: var(--muted);
  font-size: 12px;
}
.drop {
  height: 128px;
  border: 1px solid var(--divider);
  border-radius: 16px;
  background: var(--card-2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  margin-bottom: 12px;
}
.drop.dragging {
  border: 2px solid var(--accent);
  background: var(--field);
}
.glyph {
  height: 40px;
  margin-bottom: 8px;
}
.drop-hint {
  margin: 0;
  font-weight: 600;
}
.drop-sub {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 12px;
}
.file {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--card-2);
  border-radius: 14px;
  padding: 10px 8px 10px 14px;
  margin-bottom: 10px;
}
.file-name {
  margin: 0;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.file-sub {
  margin: 3px 0 0;
  color: var(--muted);
  font-size: 12px;
}
.x {
  background: none;
  border: none;
  color: var(--muted);
  font-size: 16px;
  cursor: pointer;
  padding: 6px 8px;
}
.status {
  color: var(--muted);
  font-size: 13px;
  margin: 4px 0 12px;
}
.status.ok {
  color: var(--success);
}
.done {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--success);
  font-weight: 600;
  font-size: 14px;
  padding: 8px 0 2px;
}
.error {
  color: var(--danger);
  font-size: 13px;
  margin: 8px 0 0;
}
.bar {
  height: 8px;
  background: var(--field);
  border-radius: 6px;
  overflow: hidden;
  margin: 0 0 14px;
}
.bar span {
  display: block;
  height: 100%;
  background: var(--accent);
  transition: width 0.15s linear;
}
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.dialog {
  width: 100%;
  max-width: 400px;
  background: var(--card);
  border: 1px solid var(--divider);
  border-radius: 16px;
  padding: 20px;
}
.dialog-title {
  margin: 0 0 12px;
  font-weight: 700;
  font-size: 17px;
}
.dialog-body {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.4;
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 6px;
}
.dialog-actions .primary {
  width: auto;
  padding: 0 20px;
}
/* phones: keep all header buttons on screen */
@media (max-width: 440px) {
  .site-header {
    gap: 6px;
    padding: 16px 14px;
  }
  .brand {
    gap: 6px;
  }
  .app-version {
    font-size: 12px;
  }
  .logo {
    height: 18px;
  }
  .top-actions {
    gap: 6px;
  }
  .globe {
    display: none;
  }
}
/* no room beside the logo */
@media (max-width: 350px) {
  .app-version {
    display: none;
  }
}
</style>
