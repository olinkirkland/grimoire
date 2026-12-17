<template>
    <div class="talent-picker flex flex-col gap-4 w-full">
        <p v-if="!pathId" class="muted">{{ t('Create.Talents.no-path') }}</p>
        <template v-else>
            <h4 class="talent-picker__heading">
                {{ t('Create.Talents.chosen', { made: picked.length, total: budget }) }}
            </h4>
            <TalentCard
                v-for="talent in chosenTalents"
                :key="talent.id"
                :talent="talent"
                :path-name="pathName(talent.path)"
                chosen
            >
                <template v-if="!talent.core" #action>
                    <Button @click="remove(talent.id)">
                        <i class="fas fa-trash"></i>
                        <span>{{ t('Create.Talents.remove') }}</span>
                    </Button>
                </template>
            </TalentCard>
            <template v-for="group in groups" :key="group.id">
                <h4 v-if="group.talents.length" class="talent-picker__heading">{{ group.label }}</h4>
                <TalentCard
                    v-for="talent in group.talents"
                    :key="talent.id"
                    :talent="talent"
                    :path-name="pathName(talent.path)"
                >
                    <template #action>
                        <Button :disabled="!addable(talent.id)" @click="add(talent.id)">
                            <i class="fas fa-plus"></i>
                            <span>{{ t('Create.Talents.add') }}</span>
                        </Button>
                    </template>
                </TalentCard>
            </template>
        </template>
    </div>
</template>

<script setup lang="ts">
import type { TalentPickerBlock } from '@/blocks/talent-picker';
import Button from '@/components/ui/Button.vue';
import type { Talent } from '@/schema/world';
import { canPick, coreTalent, pickableTalents, pickBudget } from '@/utils/talent-picks';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TalentCard from './TalentCard.vue';
import { useCharacterFields, useStringField, useStringListField } from './use-field';

const props = defineProps<{ block: TalentPickerBlock }>();
const { t } = useI18n();
const { world, write } = useCharacterFields();
const pathId = useStringField(() => props.block.pathFrom);
const chosenIds = useStringListField(() => props.block.bind);

const core = computed(() => (world.value ? coreTalent(world.value, pathId.value) : undefined));
const budget = computed(() => pickBudget(props.block));
const picked = computed(() => chosenIds.value.filter((id) => id !== core.value?.id));

const chosenTalents = computed(() =>
    chosenIds.value
        .map((id) => world.value?.talents.find((talent) => talent.id === id))
        .filter((talent): talent is Talent => talent !== undefined)
);

/** Talents still to pick from: your path's first, then the others. */
const groups = computed(() => {
    if (!world.value || !pathId.value) return [];
    const open = pickableTalents(props.block, world.value, pathId.value).filter(
        (talent) => !chosenIds.value.includes(talent.id)
    );
    return [
        {
            id: 'own',
            label: t('Create.Talents.own-path', { path: pathName(pathId.value) }),
            talents: open.filter((talent) => talent.path === pathId.value)
        },
        {
            id: 'other',
            label: t('Create.Talents.other-paths'),
            talents: open.filter((talent) => talent.path !== pathId.value)
        }
    ];
});

function pathName(id: string): string {
    return world.value?.paths.find((path) => path.id === id)?.name ?? id;
}

function addable(id: string): boolean {
    const current = world.value;
    return current ? canPick(props.block, current, pathId.value, picked.value, id) : false;
}

function add(id: string) {
    if (!addable(id)) return;
    write(props.block.bind, [...chosenIds.value, id]);
}

function remove(id: string) {
    write(
        props.block.bind,
        chosenIds.value.filter((chosen) => chosen !== id)
    );
}
</script>

<style scoped lang="scss">
.talent-picker__heading {
    text-align: left;
    opacity: 0.7;
}
</style>
