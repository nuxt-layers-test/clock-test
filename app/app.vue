<script setup lang="ts">
const mode = useCookie<'light' | 'dark'>('clock-test-appearance', { default: () => 'light', sameSite: 'lax' })
const dark = computed(() => mode.value === 'dark')
useHead({ htmlAttrs: { class: computed(() => dark.value ? 'dark' : ''), style: computed(() => dark.value ? 'color-scheme: dark' : 'color-scheme: light') } })
</script>

<template>
  <NuxtRouteAnnouncer />
  <div class="min-h-screen bg-fill-floor-default text-pen-floor-default">
    <header class="flex flex-wrap items-center justify-between gap-step-sm border-b border-edge-base-default bg-fill-base-default px-step-lg py-step-md text-pen-base-default">
      <div class="font-semibold">Nuxt Layers · Clock independent acceptance</div>
      <fieldset class="flex items-center gap-step-sm">
        <legend class="sr-only">Appearance</legend>
        <button v-for="choice in (['light', 'dark'] as const)" :key="choice" type="button" :aria-pressed="mode === choice" class="rounded-control border border-edge-base-default px-step-sm py-step-xs capitalize focus-visible:outline-focus focus-visible:outline-edge-base-focus" :class="mode === choice ? 'bg-fill-primary-selected text-pen-primary-selected' : 'bg-fill-base-default text-pen-base-default'" @click="mode = choice">{{ choice }}</button>
      </fieldset>
    </header>
    <main id="main-content">
      <ClockDiagnostics endpoint="/api/clock-sample" />
      <div class="px-step-md"><TestUtcEvidence /></div>
    </main>
  </div>
</template>
