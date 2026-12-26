<script setup lang="ts" generic="T extends string">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { PhCaretDown, PhCheck } from '@phosphor-icons/vue'

interface Option {
  value: T
  label: string
  short?: string
}

const props = defineProps<{ options: readonly Option[]; label: string; disabled?: boolean }>()
const value = defineModel<T>({ required: true })

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const current = computed(() => props.options.find((o) => o.value === value.value) ?? props.options[0]!)

const items = () => Array.from(root.value?.querySelectorAll<HTMLElement>('[role=menuitemradio]') ?? [])

async function show() {
  open.value = true
  await nextTick()
  items()[props.options.indexOf(current.value)]?.focus()
}

function close() {
  open.value = false
  trigger.value?.focus()
}

function pick(next: T) {
  value.value = next
  close()
}

function move(by: number) {
  if (props.disabled) return
  if (!open.value) return void show()
  const all = items()
  const at = all.indexOf(document.activeElement as HTMLElement)
  all[(at + by + all.length) % all.length]?.focus()
}

function closeOutside(e: Event) {
  if (!root.value?.contains(e.target as Node)) open.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('focusin', closeOutside)
})
</script>

<template>
  <div
    ref="root"
    class="select"
    @keydown.down.prevent="move(1)"
    @keydown.up.prevent="move(-1)"
    @keydown.esc="open && close()"
  >
    <button
      ref="trigger"
      class="trigger"
      type="button"
      :disabled="disabled"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="label + ': ' + current.label"
      @click="open ? close() : show()"
    >
      <span :class="{ full: current.short }">{{ current.label }}</span>
      <span v-if="current.short" class="short">{{ current.short }}</span>
      <PhCaretDown :size="12" weight="bold" class="caret" :class="{ up: open }" />
    </button>
    <div v-if="open" class="menu" role="menu" :aria-label="label">
      <button
        v-for="o in options"
        :key="o.value"
        type="button"
        role="menuitemradio"
        :aria-checked="o.value === value"
        :class="{ on: o.value === value }"
        @click="pick(o.value)"
      >
        {{ o.label }}
        <PhCheck v-if="o.value === value" :size="14" weight="bold" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.select {
  flex: none;
  position: relative;
}
button {
  display: flex;
  align-items: center;
  border: none;
  font: inherit;
  font-size: 13px;
  color: var(--text);
  white-space: nowrap;
  cursor: pointer;
}
.trigger {
  gap: 8px;
  height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  background: var(--field);
}
.trigger:hover {
  color: var(--accent);
}
.trigger:disabled {
  color: var(--muted);
  cursor: default;
}
.caret {
  flex: none;
  color: var(--muted);
  transition: transform 0.15s;
}
.caret.up {
  transform: rotate(180deg);
}
.short {
  display: none;
}
.menu {
  position: absolute;
  z-index: 2; /* over the version bubble and the page footer */
  top: calc(100% + 10px);
  right: 0;
  min-width: 160px;
  padding: 6px;
  background: var(--card);
  border: 1px solid var(--divider);
  border-radius: 16px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
}
.menu button {
  width: 100%;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: none;
  text-align: left;
}
.menu button:hover,
.menu button:focus-visible {
  background: var(--field);
  outline: none;
}
.menu .on {
  color: var(--accent);
  font-weight: 600;
}
@media (max-width: 440px) {
  .full {
    display: none;
  }
  .short {
    display: inline;
  }
}
</style>
