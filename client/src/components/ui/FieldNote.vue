<template>
    <small class="field-note muted"><slot></slot></small>
</template>

<script setup lang="ts">
// A short note under a field, such as "optional": small, uppercase and spaced out. `FieldShell` draws it.
</script>

<style scoped lang="scss">
.field-note {
    letter-spacing: 0.1rem;
    text-transform: uppercase;
}
</style>
