import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    server: { deps: { inline: [/@nuxt-layers\/clock/, /@nuxt-layers\/configuration/] } },
  },
})
