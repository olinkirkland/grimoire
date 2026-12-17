import { createI18n } from 'vue-i18n';
import en from './locales/en/translations.json';

// Only the app's own interface text lives here. Game content (steps, talents, tables, sheet labels)
// is plain English inside world JSON.
type MessageSchema = typeof en;

const i18n = createI18n<[MessageSchema], 'en'>({
    legacy: false, // Composition API
    locale: 'en',
    missing: (locale, key) => {
        console.warn(`Missing translation for ${key} in ${locale}`);
        return `[${key}]`;
    },
    messages: { en }
});

export default i18n;
