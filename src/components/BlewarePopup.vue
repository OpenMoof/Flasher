<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  PhCheckCircle,
  PhCircleNotch,
  PhCloudSlash,
  PhDownloadSimple,
  PhLightning,
  PhWarning,
} from '@phosphor-icons/vue'
import {
  latestBleware,
  downloadBleware,
  blewareChangelog,
  type FirmwareRelease,
  type ChangelogEntry,
} from '../flasher'
import { t, lang } from '../i18n'

const props = defineProps<{
  installed: string 
  blocked: boolean // the chosen bike cannot run this image
}>()
const emit = defineEmits<{ use: [file: { name: string; data: Uint8Array }] }>()

const WEIGHT = 'duotone' as const
const state = ref<'loading' | 'ready' | 'none' | 'error'>('loading')
const release = ref<FirmwareRelease | null>(null)
const downloading = ref(false)
const downloadFailed = ref(false)
const added = ref(false)
const tab = ref<'latest' | 'changelog'>('latest')
const changelog = ref<ChangelogEntry[] | null>(null)

const bare = (version: string) => version.trim().replace(/^v/i, '')
const upToDate = computed(
  () => !!props.installed && !!release.value && bare(props.installed) === bare(release.value.version),
)
const facts = computed(() => {
  const r = release.value
  if (!r) return ''
  const parts = ['S3 / X3', Math.round(r.bytes / 1024) + ' KB']
  const date = new Date(r.uploadedAt)
  if (!Number.isNaN(date.getTime())) {
    parts.splice(1, 0, date.toLocaleDateString(lang.value, { dateStyle: 'medium' }))
  }
  return parts.join(' · ')
})

function day(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(lang.value, { dateStyle: 'medium' })
}

async function loadChangelog() {
  try {
    changelog.value = await blewareChangelog()
  } catch {
    changelog.value = null // only an extra; the latest release above reports its own errors
  }
}

async function load() {
  state.value = 'loading'
  added.value = false
  downloadFailed.value = false
  try {
    release.value = await latestBleware()
    state.value = release.value ? 'ready' : 'none'
  } catch {
    state.value = 'error'
  }
}

async function download(use: boolean) {
  const r = release.value
  if (!r) return
  downloading.value = true
  downloadFailed.value = false
  try {
    const data = await downloadBleware(r)
    const name = `bleware-${r.version}.bin`
    if (use) {
      emit('use', { name, data })
      added.value = true
    } else {
      save(name, data)
    }
  } catch {
    downloadFailed.value = true
  } finally {
    downloading.value = false
  }
}

function save(name: string, data: Uint8Array<ArrayBuffer>) {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

void load()
void loadChangelog()
</script>

<template>
  <div class="popup" role="dialog" aria-label="OpenMoof Security Channel">
    <p class="channel">OpenMoof Security Channel</p>
    <div v-if="changelog?.length" class="tabs" role="tablist">
      <button role="tab" :aria-selected="tab === 'latest'" :class="{ on: tab === 'latest' }" @click="tab = 'latest'">
        {{ t('update.tab.latest') }}
      </button>
      <button
        role="tab"
        :aria-selected="tab === 'changelog'"
        :class="{ on: tab === 'changelog' }"
        @click="tab = 'changelog'"
      >
        {{ t('update.tab.changelog') }}
      </button>
    </div>
    <p v-else class="muted">{{ t('update.title') }}</p>

    <ol v-if="tab === 'changelog' && changelog?.length" class="log">
      <li v-for="entry in changelog" :key="entry.version">
        <p class="log-head">
          <strong>{{ entry.version }}</strong>
          <span class="muted">{{ day(entry.uploadedAt) }}</span>
          <span v-if="installed && bare(installed) === bare(entry.version)" class="tag">{{ t('update.onbike') }}</span>
        </p>
        <p class="notes" :class="{ muted: !entry.comment }">{{ entry.comment || t('update.nonotes') }}</p>
      </li>
    </ol>

    <p v-else-if="state === 'loading'" class="line muted">
      <PhCircleNotch :size="16" class="spin" /> {{ t('update.loading') }}
    </p>
    <p v-else-if="state === 'none'" class="line muted">{{ t('update.none') }}</p>
    <template v-else-if="state === 'error'">
      <p class="line bad"><PhCloudSlash :size="18" :weight="WEIGHT" /> {{ t('update.error') }}</p>
      <button class="secondary retry" @click="load">{{ t('update.retry') }}</button>
    </template>

    <template v-else-if="release">
      <p class="version">{{ release.version }}</p>
      <p class="muted">{{ facts }}</p>
      <p v-if="installed" class="line" :class="upToDate ? 'ok' : 'muted'">
        <PhCheckCircle v-if="upToDate" :size="16" :weight="WEIGHT" />
        {{ upToDate ? t('update.uptodate') : t('update.installed', { version: installed }) }}
      </p>

      <div class="actions">
        <button class="main" :disabled="downloading || added || blocked" @click="download(true)">
          <PhLightning :size="17" :weight="WEIGHT" /> {{ t('update.use') }}
        </button>
        <button
          class="secondary"
          :disabled="downloading"
          :title="t('update.save')"
          :aria-label="t('update.save')"
          @click="download(false)"
        >
          <PhDownloadSimple :size="19" :weight="WEIGHT" />
        </button>
      </div>
      <p v-if="blocked" class="line bad">
        <PhWarning :size="16" :weight="WEIGHT" /> {{ t('update.s3only') }}
      </p>
      <p v-if="downloading" class="line muted">
        <PhCircleNotch :size="16" class="spin" /> {{ t('update.downloading') }}
      </p>
      <p v-else-if="downloadFailed" class="line bad">
        <PhWarning :size="16" :weight="WEIGHT" /> {{ t('update.downloadfailed') }}
      </p>
      <p v-else-if="added" class="line ok">
        <PhCheckCircle :size="16" :weight="WEIGHT" /> {{ t('update.added') }}
      </p>

    </template>
  </div>
</template>

<style scoped>
.popup {
  position: absolute;
  top: calc(100% + 10px);
  right: -42px; /* lines up with the header's right edge, past the Discord button */
  width: min(320px, calc(100vw - 40px));
  background: var(--card);
  border: 1px solid var(--divider);
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
}
p {
  margin: 0;
}
.channel {
  font-size: 15px;
  font-weight: 600;
}
.muted {
  color: var(--muted);
  font-size: 13px;
}
.tabs {
  display: flex;
  gap: 6px;
  margin-top: 10px;
}
.tabs button {
  flex: 1;
  height: 32px;
  border-radius: 10px;
  background: var(--field);
  color: var(--muted);
  font-size: 13px;
}
.tabs button.on {
  background: var(--accent);
  color: #000;
}
.log {
  list-style: none;
  margin: 12px -6px 0 0;
  padding: 0 6px 0 0;
  max-height: min(340px, 55vh);
  overflow-y: auto;
}
.log li + li {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--divider);
}
.log-head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
}
.log-head strong {
  color: var(--accent);
  font-size: 16px;
  overflow-wrap: anywhere;
}
.tag {
  margin-left: auto;
  color: var(--success);
  font-size: 12px;
  font-weight: 600;
}
.notes {
  margin-top: 4px;
  font-size: 13px;
  line-height: 1.45;
  white-space: pre-wrap; /* the notes are plain text; keep the author's line breaks */
  overflow-wrap: anywhere;
}
.version {
  margin-top: 12px;
  color: var(--accent);
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
  overflow-wrap: anywhere;
}
/* a message with its icon */
.line {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 12px;
  font-size: 13px;
}
.line svg {
  flex: none;
}
.bad {
  color: var(--danger);
}
.ok {
  color: var(--success);
}
.actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 42px;
  border: none;
  border-radius: 12px;
  padding: 0 13px;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.main {
  flex: 1;
  background: var(--accent);
  color: #000;
}
.secondary {
  background: var(--field);
  color: var(--text);
}
.retry {
  width: 100%;
  margin-top: 12px;
}
button:disabled {
  background: var(--field);
  color: var(--muted);
  cursor: default;
}
.spin {
  animation: spin 0.9s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
