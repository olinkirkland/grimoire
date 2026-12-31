<template>
    <div class="path-picker w-full">
        <p v-if="!paths.length" class="muted">{{ t('Create.Choice.no-options') }}</p>
        <ul v-else class="path-picker__paths grid gap-6.5">
            <li v-for="path in paths" :key="path.id" class="flex">
                <PathCard
                    :name="path.name"
                    :tagline="path.tagline"
                    :description="path.description"
                    :variable="variable"
                    :core-talent="path.core"
                    :selected="picked === path.id"
                    class="path-picker__path h-full w-full"
                    @toggle="write(block.bind, picked === path.id ? undefined : path.id)"
                />
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
import type { PathPickerBlock } from '@/blocks/path-picker';
import PathCard from '@/components/ui/PathCard.vue';
import { coreTalent } from '@/utils/character/path-talents';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields, useStringField } from './use-field';
import { useVariables } from './use-variables';

// Every path of the world as a card. The player picks one; clicking it again clears the pick.
const props = defineProps<{ block: PathPickerBlock }>();
const { t } = useI18n();
const { world, write } = useCharacterFields();
const variable = useVariables();
const picked = useStringField(() => props.block.bind);

const paths = computed(() => {
    const current = world.value;
    return current ? current.paths.map((path) => ({ ...path, core: coreTalent(current, path.id)?.name })) : [];
});
</script>

<style scoped lang="scss">
.path-picker__paths {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    @media (max-width: 767px) {
        grid-template-columns: minmax(0, 1fr);
    }
}

.path-picker__path {
    text-align: center;
}
</style>
