export default defineNuxtConfig({
  // Nuxt's serial builders add the legacy option after assembling Vite configuration.
  // Vite's mutable config hook runs before resolution and deprecation diagnostics.
  vite: {
    plugins: [{
      name: 'test-host-css-sourcemap-compatibility',
      enforce: 'pre',
      config(config) {
        const legacy = config.css?.devSourcemap
        if (legacy === undefined || !config.css) return
        delete config.css.devSourcemap
        const dev = config.dev ??= {}
        const previous = dev.sourcemap
        dev.sourcemap = typeof previous === 'boolean'
          ? { js: previous, css: previous }
          : { ...previous, css: previous?.css ?? legacy }
      },
    }],
  },
  compatibilityDate: '2025-07-15',
  extends: ['@nuxt-layers/theme-manager', '@nuxt-layers/clock', '@nuxt-layers/configuration', '@nuxt-layers/ui'],
  css: ['~/assets/css/clock-test.css'],
  configuration: { pages: { enabled: false } },
})
