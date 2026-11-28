import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));

// Предзагружаем Onest до парсинга CSS: меньше мигания текста.
function preloadOnest() {
    return {
        name: 'preload-onest',
        apply: 'build',
        closeBundle() {
            const dist = path.join(root, 'dist');
            const assets = path.join(dist, 'assets');
            if (!fs.existsSync(assets)) return;

            const fonts = fs.readdirSync(assets)
                .filter(file => /^onest-(cyrillic|latin)-wght-normal-.*\.woff2$/.test(file))
                .map(file => '/assets/' + file);
            if (fonts.length === 0) return;

            const tags = fonts
                .map(file => '<link rel="preload" as="font" type="font/woff2" href="' + file + '" crossorigin>')
                .join('\n    ');

            fs.readdirSync(dist)
                .filter(file => file.endsWith('.html'))
                .forEach(file => {
                    const full = path.join(dist, file);
                    let html = fs.readFileSync(full, 'utf8');
                    if (html.includes('rel="preload" as="font"')) return;
                    html = html.replace('</head>', '    ' + tags + '\n</head>');
                    fs.writeFileSync(full, html, 'utf8');
                });
        }
    };
}

export default defineConfig({
    root,
    plugins: [preloadOnest()],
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
