<template>
    <div class="flex flex-col gap-1">
        <label class="checkbox-input flex items-center gap-3 py-1">
            <input
                type="checkbox"
                :checked="value === true"
                :indeterminate="indeterminate === true"
                :data-field="name"
                @change="onChange"
            />
            <span>{{ label }}</span>
        </label>
        <p v-if="hint" class="checkbox-input__hint">{{ hint }}</p>
    </div>
</template>

<script setup lang="ts">
// An optional yes/no setting of a block form. Unticked, it emits `undefined` and the key is removed. `indeterminate`
// shows a dash for a "some" state (a tri-state checkbox); clicking it then ticks.
defineProps<{ label: string; value: unknown; name?: string; hint?: string; indeterminate?: boolean }>();
const emit = defineEmits<{ update: [value: true | undefined] }>();

function onChange(event: Event) {
    emit('update', (event.target as HTMLInputElement).checked ? true : undefined);
}
</script>

<style scoped lang="scss">
.checkbox-input {
    font-size: 1.4rem;
    cursor: pointer;

    &:has(input:disabled) {
        cursor: default;
    }

    input {
        flex: none;
        appearance: none;
        position: relative;
        width: 2rem;
        height: 2rem;
        margin: 0.2rem;
        background-color: var(--background);
        border: 2px solid var(--surface-dark);
        border-radius: min(var(--radius), 5px); // A rounder one would pass for a radio button
        cursor: pointer;

        // The tick keeps its natural size (1rem box), centered with about 0.5rem of space around it.
        &::after {
            content: '';
            position: absolute;
            left: 50%;
            top: 45%;
            width: 0.4rem;
            height: 0.8rem;
            border: solid var(--primary);
            border-width: 0 0.2rem 0.2rem 0;
            transform: translate(-50%, -50%) rotate(45deg);
            opacity: 0;
        }

        &:checked {
            border-color: var(--primary);

            &::after {
                opacity: 1;
            }
        }

        // A dash for "some".
        &:indeterminate {
            border-color: var(--primary);

            &::after {
                top: 50%;
                width: 1rem;
                height: 0;
                border-width: 0 0 0.2rem;
                transform: translate(-50%, -50%);
                opacity: 1;
            }
        }

        &:focus-visible {
            outline: 2px solid var(--primary-dark);
            outline-offset: 2px;
        }

        &:disabled {
            opacity: 0.5;
            cursor: default;
        }
    }
}

.checkbox-input__hint {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
