<template>
    <!-- The crucible only fills another field; that field prints on its own. -->
    <span hidden></span>
</template>

<script setup lang="ts">
import type { CrucibleBlock } from '@/blocks/crucible';
import type { SheetViewProps } from './types';

defineProps<SheetViewProps<CrucibleBlock>>();
</script>
