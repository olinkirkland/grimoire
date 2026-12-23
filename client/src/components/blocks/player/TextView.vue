<template>
    <ReferenceCard :label="block.badge?.trim()" :color="block.badgeColor" class="text-view">
        <RichText :text="block.body" :variable="variable" />
    </ReferenceCard>
</template>

<script setup lang="ts">
import type { TextBlock } from '@/blocks/text';
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import RichText from '@/components/ui/RichText.vue';
import { indexBinds } from '@/schema/world-index';
import { withEffects } from '@/utils/character/effects';
import { variableText } from '@/utils/character/text-variables';
import { computed } from 'vue';
import { useCharacterFields } from './use-field';

// A text block: the world's own text, with its badge (game text) as the ribbon when it has one. Each
// `{{bind.path}}` in it shows the character's answer at that path, with the effects of their path and talents.
defineProps<{ block: TextBlock }>();
const { fields, world } = useCharacterFields();
const binds = computed(() => (world.value ? indexBinds(world.value) : null));
const shown = computed(() =>
    world.value && binds.value ? withEffects(world.value, fields.value, binds.value) : fields.value
);

function variable(path: string): string {
    return world.value && binds.value ? variableText(world.value, shown.value, path, binds.value) : '';
}
</script>
