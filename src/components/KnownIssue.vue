<script setup lang="ts">
import { PhAppleLogo } from '@phosphor-icons/vue'
import { t } from '../i18n'
</script>

<template>
  <div class="issue">
    <PhAppleLogo :size="18" weight="duotone" />
    <p>{{ t('issue.body') }}</p>
  </div>
</template>

<style scoped>
.issue {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--divider);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.4;
}
svg {
  flex: none;
}
p {
  margin: 0;
}
</style>
