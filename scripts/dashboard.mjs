import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const child = spawn(process.execPath, [require.resolve('nuxt/bin/nuxt.mjs'), 'dev', '--host', '127.0.0.1', '--port', '3118'], {
  stdio: 'inherit', env: { ...process.env, CLOCK_TEST_MODE: 'dashboard' },
})
child.on('error', error => { console.error(error.message); process.exitCode = 1 })
child.on('exit', code => { process.exitCode = code ?? 1 })
