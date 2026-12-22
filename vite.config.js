import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Served from https://kejit80888752.github.io/oru-crm/
export default defineConfig({
  base: '/oru-crm/',
  plugins: [react()],
});
