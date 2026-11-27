import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
    root,
    server: {
        port: 5173
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        rollupOptions: {
            input: {
                main: fileURLToPath(new URL('./index.html', import.meta.url)),
                register: fileURLToPath(new URL('./register.html', import.meta.url)),
                superadmin: fileURLToPath(new URL('./superadmin.html', import.meta.url))
            }
        }
    }
});
