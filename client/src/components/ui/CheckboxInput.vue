<template>
    <div class="flex flex-col gap-1">
        <label class="checkbox-input flex items-center gap-3 py-1">
            <input type="checkbox" :checked="value === true" :data-field="name" @change="onChange" />
            <span>{{ label }}</span>
        </label>
        <p v-if="hint" class="checkbox-input__hint">{{ hint }}</p>
    </div>
</template>

<script setup lang="ts">
// An optional yes/no setting of a block form. Unticked, it emits `undefined` and the key is removed.
defineProps<{ label: string; value: unknown; name?: string; hint?: string }>();
const emit = defineEmits<{ update: [value: true | undefined] }>();

function onChange(event: Event) {
    emit('update', (event.target as HTMLInputElement).checked ? true : undefined);
}
</script>

<style scoped lang="scss">
.checkbox-input {
    font-size: 1.4rem;
    cursor: pointer;

    input {
        flex: none;
        width: 2rem;
        height: 2rem;
        margin: 0.2rem;
        accent-color: var(--primary);
        cursor: pointer;
    }
}

.checkbox-input__hint {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
