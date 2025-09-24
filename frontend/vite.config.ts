// frontend/vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"

export default defineConfig({
  plugins: [react()],
  define: {
    'global': 'window'
  },
  resolve: {
    alias: {
      // Criamos "apelidos" para os arquivos gerados pelo Anchor
      "idl": path.resolve(__dirname, "../anchor_project/blog_dapp/target/idl/blog_dapp.json"),
      "types": path.resolve(__dirname, "../anchor_project/blog_dapp/target/types/blog_dapp.ts"),
    },
  },
  server: {
    fs: {
      // Permite que o servidor Vite acesse a pasta do projeto Anchor
      allow: ['..'],
    },
  },
})