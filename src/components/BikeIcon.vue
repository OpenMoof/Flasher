<script setup lang="ts">
import bikeUrl from '../assets/bike_icon_duo.svg'

defineProps<{ size: number }>()
const mask = `url("${bikeUrl}") center / contain no-repeat`
</script>

<template>
  <span class="bike-icon" aria-hidden="true" :style="{ width: size + 'px', mask, WebkitMask: mask }" />
</template>

<style scoped>
.bike-icon {
  display: inline-block;
  flex: none;
  aspect-ratio: 97 / 57;
  background: currentColor;
}
</style>
