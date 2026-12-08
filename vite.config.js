import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Relatif agar build yang sama jalan di localhost, GitHub Pages subpath (/repo/), dan Vercel.
  base: './',
  // ES2022 agar top-level await (pemuatan GeoJSON) tersedia di browser modern.
  build: { target: 'es2022' },
  plugins: [tailwindcss()],
})
