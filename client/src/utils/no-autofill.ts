/**
 * Attributes for a text input that holds game content, not personal data (a character, step or world name, a
 * description), so browsers and password managers leave it alone. Chrome and Edge ignore `autocomplete="off"`
 * on a field whose label looks like a person's name, but they offer nothing for a value they don't know, so the
 * value is a made-up token. The `data-*` flags are the opt-outs of 1Password, LastPass and Bitwarden-style tools.
 */
export const NO_AUTOFILL = {
    autocomplete: 'grimoire-no-autofill',
    autocorrect: 'off',
    'data-1p-ignore': true,
    'data-lpignore': 'true',
    'data-form-type': 'other'
} as const;
