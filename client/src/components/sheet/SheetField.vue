<template>
    <div class="sheet-field">
        <span v-if="label" class="sheet-field__label">{{ label }}</span>
        <div class="sheet-field__value">
            <slot></slot>
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    /** Small uppercase label in the top-left corner of the white box. */
    label?: string;
}>();
</script>

<style scoped lang="scss">
.sheet-field {
    display: flex;
    flex-direction: column;
    gap: 0.02in;
    background: white;
    border-radius: 0.04in;
    padding: 0.05in 0.06in;
    min-width: 0;
}

.sheet-field__label {
    font-size: 0.8em;
    font-weight: bold;
    text-transform: uppercase;
}

.sheet-field__value {
    flex: 1;
    color: var(--sheet-ink);
    overflow-wrap: anywhere;
    white-space: pre-line;
}
</style>
