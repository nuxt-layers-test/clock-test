export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  extends: ['@nuxt-layers/theme-manager', '@nuxt-layers/clock', '@nuxt-layers/configuration'],
  css: ['~/assets/css/clock-test.css'],
  configuration: { pages: { enabled: false } },
})
