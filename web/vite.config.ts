import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { sprig } from './src/paint/leaves.js'

/** The opening sprig goes straight into the page, so it shows before anything else has loaded. */
const opening = { name: 'opening', transformIndexHtml: (html: string) => html.replace('<!-- sprig -->', sprig()) }

// Relative paths, so it works at any address.
export default defineConfig({ base: './', plugins: [react(), opening] })
