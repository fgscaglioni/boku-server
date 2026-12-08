import { defineConfig } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  root: '.',
  build: {
    outDir: path.resolve(__dirname, '../dist/public'),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true,
      },
      '/game_status': 'http://localhost:3000',
      '/move': 'http://localhost:3000',
      '/restart': 'http://localhost:3000',
      '/is_my_turn': 'http://localhost:3000',
      '/player': 'http://localhost:3000',
      '/board': 'http://localhost:3000',
      '/final': 'http://localhost:3000',
      '/available_moviments': 'http://localhost:3000',
      '/num_movimentos': 'http://localhost:3000',
      '/last_move': 'http://localhost:3000',
    },
  },
});