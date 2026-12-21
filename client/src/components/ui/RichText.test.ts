import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import RichText from './RichText.vue';

async function render(text: string, variable?: (path: string) => string) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(RichText, { text, variable }) });
    app.mount(root);
    await nextTick();
    const html = root.innerHTML;
    const element = root.firstElementChild;
    app.unmount();
    return { html, element };
}

describe('RichText variables', () => {
    it('fills a variable inside bold, as plain text', async () => {
        const { element } = await render('**Hi {{identity.name}}**!', () => 'Tamsin');
        expect(element?.querySelector('strong [data-variable="identity.name"]')?.textContent).toBe('Tamsin');
        expect(element?.textContent).toBe('Hi Tamsin!');
    });

    it('escapes an answer: no HTML and no markup from it', async () => {
        const { element, html } = await render('{{identity.name}}', () => '<img src=x onerror=alert(1)> **bold** _i_');
        expect(element?.querySelector('img, strong, em')).toBeNull();
        expect(html).toContain('&lt;img');
        expect(element?.textContent).toBe('<img src=x onerror=alert(1)> **bold** _i_');
    });

    it('shows a muted placeholder for an empty answer', async () => {
        const { element } = await render('Born {{heritage.name}}.', () => '');
        const empty = element?.querySelector('.rich-text__variable--empty');
        expect(empty?.textContent).toBe('…');
        expect(element?.textContent).toBe('Born ….');
    });

    it('keeps a variable as written without a resolver', async () => {
        const { element } = await render('Born {{heritage.name}}.');
        expect(element?.textContent).toBe('Born {{heritage.name}}.');
    });
});
