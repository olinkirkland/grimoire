<template>
    <div class="sheet-field">
        <span v-if="label" class="sheet-field__label">{{ label }}</span>
        <span class="sheet-field__value">
            <template v-if="values.length">{{ values.join(', ') }}</template>
        </span>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

/** A label with a ruled line; the line stays empty to write on when there is no value. */
const props = defineProps<{ label?: string; value?: string | string[] }>();
const values = computed(() => (Array.isArray(props.value) ? props.value : props.value ? [props.value] : []));
</script>

<style scoped lang="scss">
.sheet-field {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    min-height: 22px;
    font-size: 12px;
}

.sheet-field__label {
    flex-shrink: 0;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}

.sheet-field__value {
    flex: 1;
    min-height: 16px;
    border-bottom: 1px solid #111;
    color: var(--sheet-ink, #111);
    overflow-wrap: anywhere;
}
</style>
