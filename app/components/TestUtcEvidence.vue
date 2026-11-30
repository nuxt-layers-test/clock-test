<script setup lang="ts">
const { data, error, refresh } = useFetch('/api/utc-evidence', { server: false, cache: 'no-store' })
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => { timer = setInterval(() => { void refresh() }, 5000) })
onBeforeUnmount(() => { if (timer !== undefined) clearInterval(timer) })
</script>

<template>
  <aside class="mx-auto mb-step-lg max-w-[88rem] rounded-panel border border-edge-base-default bg-fill-base-default p-step-md text-pen-base-default" aria-label="Infrastructure UTC evidence">
    <h2 class="text-heading font-semibold">Infrastructure UTC evidence</h2>
    <p class="text-caption">Host-level evidence only. Clock does not certify synchronisation or authorise protected operations.</p>
    <p><strong>Publisher status:</strong> {{ error ? 'unavailable' : data?.status ?? 'waiting' }}</p>
    <dl v-if="!error && data?.evidence" class="grid grid-cols-1 gap-step-sm sm:grid-cols-2 lg:grid-cols-3">
      <div><dt>State</dt><dd>{{ data.evidence.state }}</dd></div>
      <div><dt>Applied source</dt><dd>{{ data.evidence.appliedSource ?? 'Unknown' }}</dd></div>
      <div><dt>NTS witness</dt><dd>{{ data.evidence.witnessSource ?? 'Unknown' }} · {{ data.evidence.witnessAuthentication }}</dd></div>
      <div><dt>Host offset (ms)</dt><dd>{{ data.evidence.offsetMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Container offset (ms)</dt><dd>{{ data.evidence.containerOffsetMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Uncertainty (ms)</dt><dd>{{ data.evidence.uncertaintyMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Observed at</dt><dd class="break-all">{{ data.evidence.observedAt }}</dd></div>
      <div><dt>Valid until</dt><dd class="break-all">{{ data.evidence.validUntil ?? 'Unknown' }}</dd></div>
    </dl>
  </aside>
</template>
