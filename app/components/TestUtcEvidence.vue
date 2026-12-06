<script setup lang="ts">
const { data, error, status, refresh } = useFetch('/api/utc-evidence', { server: false, immediate: false, cache: 'no-store', dedupe: 'defer' })
const state = computed(() => {
  if (error.value || data.value?.status === 'unavailable' || data.value?.status === 'not-configured') return 'unavailable'
  if (!data.value) return 'checking'
  if (data.value.evidence?.state === 'degraded') return 'degraded'
  if (data.value.evidence?.state === 'unavailable') return 'unavailable'
  if (data.value.status === 'publisher-reports-trusted') return 'reported trusted'
  return 'uncertain'
})
const tone = computed(() => state.value === 'unavailable' ? 'error' : state.value === 'degraded' || state.value === 'uncertain' ? 'warning' : 'info')
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  // Keep SSR and initial hydration identical; begin client-only polling after mount.
  void refresh()
  timer = setInterval(() => { void refresh() }, 5000)
})
onBeforeUnmount(() => { if (timer !== undefined) clearInterval(timer) })
</script>

<template>
  <UiSurface as="aside" class="space-y-step-sm min-w-0" aria-label="Infrastructure UTC evidence">
    <h3 class="text-heading font-semibold">Infrastructure UTC evidence</h3>
    <p class="text-caption">Host-level evidence only. Clock does not certify synchronisation or authorise protected operations.</p>
    <UiBadge :tone="tone">{{ state }}</UiBadge>
    <p class="text-caption">Publisher status: {{ error ? 'unavailable' : data?.status ?? 'waiting' }}</p>
    <UiAlert v-if="state === 'unavailable' || state === 'degraded' || state === 'uncertain'" :tone="state === 'unavailable' ? 'error' : 'warning'">No policy-qualified UTC reading is established by this diagnostic view.</UiAlert>
    <dl v-if="!error && data?.evidence" class="grid grid-cols-1 gap-step-sm @min-[36rem]/clock:grid-cols-2">
      <div><dt>State</dt><dd>{{ data.evidence.state }}</dd></div>
      <div><dt>Applied source</dt><dd>{{ data.evidence.appliedSource ?? 'Unknown' }}</dd></div>
      <div><dt>NTS witness</dt><dd>{{ data.evidence.witnessSource ?? 'Unknown' }} · {{ data.evidence.witnessAuthentication }}</dd></div>
      <div><dt>Host offset (ms)</dt><dd>{{ data.evidence.offsetMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Container offset (ms)</dt><dd>{{ data.evidence.containerOffsetMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Uncertainty (ms)</dt><dd>{{ data.evidence.uncertaintyMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Observed at</dt><dd class="wrap-anywhere">{{ data.evidence.observedAt }}</dd></div>
      <div><dt>Valid until</dt><dd class="wrap-anywhere">{{ data.evidence.validUntil ?? 'Unknown' }}</dd></div>
    </dl>
    <UiButton variant="secondary" touch-target :busy="status === 'pending'" @click="refresh()">Refresh assurance</UiButton>
  </UiSurface>
</template>
