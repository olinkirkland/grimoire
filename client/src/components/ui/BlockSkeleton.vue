<template>
    <div class="block-skeleton gap-2 p-3" :data-skeleton="type" aria-hidden="true">
        <template v-if="type === 'text'">
            <span class="sk sk-chip sk-w-3"></span>
            <span class="sk sk-bar sk-w-10"></span>
            <span class="sk sk-bar sk-w-9"></span>
            <span class="sk sk-bar sk-w-6"></span>
        </template>
        <template v-else-if="type === 'text-field'">
            <span class="sk sk-bar sk-w-4"></span>
            <span class="sk sk-box sk-h-4 sk-w-10"></span>
        </template>
        <template v-else-if="type === 'image-picker'">
            <div class="sk-row gap-1.5">
                <span v-for="tile in 4" :key="tile" class="sk sk-box sk-square sk-grow"></span>
            </div>
            <span class="sk sk-box sk-h-3 sk-w-10"></span>
        </template>
        <template v-else-if="type === 'text-list'">
            <span class="sk sk-box sk-h-3 sk-w-10"></span>
            <span class="sk sk-box sk-h-3 sk-w-10"></span>
            <span class="sk sk-box sk-h-3 sk-w-10"></span>
        </template>
        <template v-else-if="type === 'choice'">
            <div class="sk-row gap-1.5">
                <span class="sk sk-box sk-h-8 sk-grow"></span>
                <span class="sk sk-box sk-h-8 sk-grow"></span>
                <span class="sk sk-box sk-h-8 sk-grow"></span>
            </div>
        </template>
        <template v-else-if="type === 'plus-minus'">
            <div class="sk-row gap-1.5">
                <div class="sk-col gap-1.5 sk-grow">
                    <span class="sk sk-chip sk-w-5"></span>
                    <span class="sk sk-bar sk-w-9"></span>
                    <span class="sk sk-bar sk-w-7"></span>
                </div>
                <div class="sk-col gap-1.5 sk-grow">
                    <span class="sk sk-chip sk-w-5"></span>
                    <span class="sk sk-bar sk-w-9"></span>
                    <span class="sk sk-bar sk-w-7"></span>
                </div>
            </div>
        </template>
        <template v-else-if="type === 'stats'">
            <div v-for="row in 3" :key="row" class="sk-row gap-1.5 sk-center">
                <span class="sk sk-bar sk-w-4"></span>
                <span class="sk-dots gap-1">
                    <span v-for="dot in 4" :key="dot" class="sk sk-dot"></span>
                </span>
            </div>
        </template>
        <template v-else-if="type === 'path-picker'">
            <div v-for="row in 2" :key="row" class="sk-row gap-1.5">
                <span class="sk sk-box sk-h-4 sk-grow"></span>
                <span class="sk sk-box sk-h-4 sk-grow"></span>
            </div>
        </template>
        <template v-else-if="type === 'talent-picker'">
            <div class="sk-row gap-1.5">
                <span class="sk sk-box sk-h-9 sk-grow"></span>
                <span class="sk sk-box sk-h-9 sk-grow"></span>
                <span class="sk sk-box sk-h-9 sk-grow"></span>
            </div>
        </template>
        <template v-else-if="type === 'tracker'">
            <span class="sk sk-bar sk-w-4"></span>
            <div class="sk-row gap-1.5">
                <span v-for="box in 5" :key="box" class="sk sk-box sk-square"></span>
            </div>
        </template>
        <template v-else-if="type === 'frame'">
            <div class="sk-frame sk-col gap-1.5 p-1.5">
                <span class="sk sk-bar sk-w-7"></span>
                <span class="sk sk-box sk-h-3 sk-w-10"></span>
                <span class="sk sk-box sk-h-3 sk-w-10"></span>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
// A tiny gray sketch of a block's shape (bars, boxes, chips), for the designer's block palette. Presentational only.
// A type without a sketch renders an empty wrapper; BlockSkeleton.test.ts fails for any registry type that has none.
defineProps<{
    type: string;
}>();
</script>

<style scoped lang="scss">
.block-skeleton {
    display: flex;
    flex-direction: column;
    width: 9rem;
    flex-shrink: 0;
    background-color: var(--background);
    border: 1px dashed var(--surface-border);
    border-radius: var(--radius);
}

.sk {
    display: block;
    background-color: var(--surface);
    border: 1px solid var(--surface-border);
}

.sk-bar {
    height: 0.5rem;
    border-radius: 0.3rem;
}

.sk-chip {
    height: 0.8rem;
    border-radius: 0.8rem;
    background-color: color-mix(in srgb, var(--surface-dark) 45%, transparent);
    border-color: color-mix(in srgb, var(--surface-dark) 45%, transparent);
}

.sk-box {
    border-radius: 0.3rem;
}

.sk-dot {
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 50%;
}

.sk-square {
    width: 1.2rem;
    height: 1.2rem;
}

.sk-row {
    display: flex;
}

.sk-col {
    display: flex;
    flex-direction: column;
}

.sk-center {
    align-items: center;
    justify-content: space-between;
}

.sk-wrap {
    flex-wrap: wrap;
}

.sk-dots {
    display: flex;
}

.sk-frame {
    border: 1px solid var(--surface-dark);
    border-radius: 0.3rem;
}

.sk-grow {
    flex: 1;
}

.sk-h-3 {
    height: 1rem;
}
.sk-h-4 {
    height: 1.4rem;
}
.sk-h-8 {
    height: 3.2rem;
}
.sk-h-9 {
    height: 3.6rem;
}

@each $n, $pct in (3: 30%, 4: 40%, 5: 50%, 6: 60%, 7: 70%, 9: 90%, 10: 100%) {
    .sk-w-#{$n} {
        width: $pct;
    }
}
</style>
