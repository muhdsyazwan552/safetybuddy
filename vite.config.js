import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [
        laravel({
            input: 'resources/js/app.jsx',
            refresh: true,
        }),
        react(),
    ],

    server: {
        host: '0.0.0.0',
        port: 5173,
        hmr: {
            host: 'localhost',
        },
        // the video tooling (its own node_modules and thousands of recorded frames) and the rendered
        // videos are not part of the app: watching them makes the dev server use a lot of memory
        watch: {
            ignored: ['**/video-tutorials/**', '**/docs/videos/**', '**/storage/**', '**/vendor/**'],
        },
    },
});
