import { defineConfig } from 'electron-vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    plugins: [svelte()],
    // Dev reload server only (npm run dev); the app itself opens no port.
    server: { host: '127.0.0.1' }
  }
})
