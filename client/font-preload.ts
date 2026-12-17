import type { Plugin } from 'vite';

// Preloads the Arvo regular and bold woff2 files so bold text never first paints in the fallback font.
const FILES = ['arvo-latin-400-normal', 'arvo-latin-700-normal'];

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
                      .filter((name) => FILES.some((file) => name.includes(file)) && name.endsWith('.woff2'))
                      .map((name) => `${base}${name}`)
                : FILES.map((file) => `${base}node_modules/@fontsource/arvo/files/${file}.woff2`);
            return hrefs.map((href) => ({
                tag: 'link',
                injectTo: 'head-prepend' as const,
                attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: '' }
            }));
        }
    };
}
