import type { Plugin } from 'vite';

// Preloads the Arvo regular and bold woff2 files so bold text never first paints in the fallback font,
// and the Grenze Gotisch logo face, which sits above the fold on the home page.
// `file` is the file name stem (matched in the build output); `dev` is the path the dev server serves it from.
const FILES = [
    { file: 'arvo-latin-400-normal', dev: 'src/assets/fonts/arvo-latin-400-normal.woff2' },
    { file: 'arvo-latin-700-normal', dev: 'src/assets/fonts/arvo-latin-700-normal.woff2' },
    {
        file: 'grenze-gotisch-latin-900-normal',
        dev: 'node_modules/@fontsource/grenze-gotisch/files/grenze-gotisch-latin-900-normal.woff2'
    }
];

export function fontPreload(): Plugin {
    let base = '/';
    return {
        name: 'font-preload',
        configResolved(config) {
            base = config.base.endsWith('/') ? config.base : `${config.base}/`;
        },
        transformIndexHtml(_html, ctx) {
            const hrefs = ctx.bundle
                ? Object.keys(ctx.bundle)
                      .filter((name) => FILES.some(({ file }) => name.includes(file)) && name.endsWith('.woff2'))
                      .map((name) => `${base}${name}`)
                : FILES.map(({ dev }) => `${base}${dev}`);
            return hrefs.map((href) => ({
                tag: 'link',
                injectTo: 'head-prepend' as const,
                attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: '' }
            }));
        }
    };
}
