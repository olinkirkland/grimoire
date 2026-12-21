/**
 * Attributes for a text input that holds game content, not personal data (a character, step or world name, a
 * description), so browsers and password managers leave it alone. Chrome and Edge ignore `autocomplete="off"`
 * on a field whose label looks like a person's name, but they offer nothing for a value they don't know, so the
 * value is a made-up token. The `data-*` flags are the opt-outs of 1Password, LastPass, Dashlane (`data-form-type`),
 * Bitwarden and NordPass. NordPass documents no opt-out; `data-np-skip` is the one developers report it honours,
 * and it must be on the element when it is created, as it is here (NordPass caches the fields it has checked).
 */
export const NO_AUTOFILL = {
    autocomplete: 'grimoire-no-autofill',
    autocorrect: 'off',
    'data-1p-ignore': true,
    'data-lpignore': 'true',
    'data-form-type': 'other',
    'data-bwignore': true,
    'data-np-skip': true
} as const;
