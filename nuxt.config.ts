export default defineNuxtConfig({
  extends: ['@nuxt-layers/clock', '@nuxt-layers/configuration'],
  configuration: { pages: { enabled: false } },
})
