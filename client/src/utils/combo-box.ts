// The logic of `ui/ComboBox.vue`: which options match what is typed, and how the chosen values change when one is
// added, removed or moved. Values are what is stored (a tag, a list id); labels are what is shown.

/** One choice of a combobox: the value stored and the label shown (the value itself when left out). */
export interface ComboOption {
    value: string;
    label?: string;
}

/** Options given as plain strings or as `ComboOption`s, each with its label filled in. */
export function normalizeOptions(options: readonly (string | ComboOption)[]): Required<ComboOption>[] {
    return options.map((option) =>
        typeof option === 'string'
            ? { value: option, label: option }
            : { value: option.value, label: option.label?.trim() ? option.label : option.value }
    );
}

/** The label of a chosen value: its option's label, else the value itself (a value no option offers). */
export function labelOf(value: string, options: readonly Required<ComboOption>[]): string {
    return options.find((option) => option.value === value)?.label ?? value;
}

/** The options not yet chosen whose label or value contains `query` (case ignored), in their order. */
export function matchingOptions(
    options: readonly Required<ComboOption>[],
    chosen: readonly string[],
    query: string
): Required<ComboOption>[] {
    const needle = query.trim().toLowerCase();
    return options.filter(
        (option) =>
            !chosen.includes(option.value) &&
            (option.label.toLowerCase().includes(needle) || option.value.toLowerCase().includes(needle))
    );
}

/**
 * What typed text adds when Enter is pressed with no option highlighted: an option whose label or value it matches
 * exactly (case ignored), else the trimmed text itself when custom values are allowed, else nothing.
 */
export function valueForText(
    text: string,
    options: readonly Required<ComboOption>[],
    allowCustom: boolean
): string | null {
    const typed = text.trim();
    if (!typed) return null;
    const lower = typed.toLowerCase();
    const exact = options.find(
        (option) => option.label.toLowerCase() === lower || option.value.toLowerCase() === lower
    );
    if (exact) return exact.value;
    return allowCustom ? typed : null;
}

/** The chosen values with `value` added at the end; the same list when it is blank or already chosen. */
export function addValue(values: readonly string[], value: string | null): string[] {
    if (!value || values.includes(value)) return [...values];
    return [...values, value];
}

/** The chosen values without the one at `index`. */
export function removeAt(values: readonly string[], index: number): string[] {
    return values.filter((_, place) => place !== index);
}

/** The chosen values with the one at `from` moved to `to` (clamped to the list); the same order when out of range. */
export function moveValue(values: readonly string[], from: number, to: number): string[] {
    const next = [...values];
    if (from < 0 || from >= next.length) return next;
    const target = Math.max(0, Math.min(next.length - 1, to));
    const [moved] = next.splice(from, 1);
    next.splice(target, 0, moved);
    return next;
}
