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
            <label class="talent-picker__toggle flex items-center gap-2 self-start">
                <input v-model="showUnavailable" type="checkbox" />
                <span>{{ t('Create.Talents.show-unavailable') }}</span>
            </label>
            <template v-for="group in groups" :key="group.id">
                <h4 v-if="group.talents.length" class="talent-picker__heading">{{ group.label }}</h4>
                <TalentCard
                    v-for="talent in group.talents"
                    :key="talent.id"
                    :talent="talent"
                    :path-name="pathName(talent.path)"
                    :unavailable="messages(talent.id).length > 0"
                >
                    <template #action>
                        <div class="flex items-center gap-2">
                            <LockPopover
                                v-if="messages(talent.id).length"
                                :messages="messages(talent.id)"
                                :label="t('Create.Talents.why-unavailable', { talent: talent.name })"
                                :close-label="t('Create.Talents.close')"
                            />
                            <Button :disabled="!addable(talent.id)" @click="add(talent.id)">
                                <i class="fas fa-plus"></i>
                                <span>{{ t('Create.Talents.add') }}</span>
                            </Button>
                        </div>
                    </template>
                </TalentCard>
            </template>
        </template>
    </div>
</template>

<script setup lang="ts">
import type { TalentPickerBlock } from '@/blocks/talent-picker';
import Button from '@/components/ui/Button.vue';
import LockPopover from '@/components/ui/LockPopover.vue';
import type { Prerequisite, Talent } from '@/schema/world';
import type { PickProblem } from '@/utils/talent-picks';
import { coreTalent, pickableTalents, pickBudget, pickProblem } from '@/utils/talent-picks';
import { computed, ref } from 'vue';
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

/** Shows talents whose prerequisites aren't met (dimmed, with a lock); off hides them. */
const showUnavailable = ref(true);

/** Why each offered talent can't be added (null when it can), for the current picks. */
const problems = computed(() => {
    const current = world.value;
    const path = pathId.value;
    if (!current || !path) return new Map<string, PickProblem | null>();
    return new Map(
        pickableTalents(props.block, current, path)
            .filter((talent) => !chosenIds.value.includes(talent.id))
            .map((talent) => [talent.id, pickProblem(props.block, current, path, picked.value, talent.id)])
    );
});

/** Talents still to pick from: your path's first, then the others. */
const groups = computed(() => {
    if (!world.value || !pathId.value) return [];
    const open = world.value.talents.filter(
        (talent) => problems.value.has(talent.id) && (showUnavailable.value || !messages(talent.id).length)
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
    return problems.value.get(id) === null;
}

function talentName(id: string): string {
    return world.value?.talents.find((talent) => talent.id === id)?.name ?? id;
}

/** A rule's own message, or one made from it ("Needs Spellcraft", "Not for the Wizard path"). */
function ruleMessage(rule: Prerequisite): string {
    if (rule.message) return rule.message;
    const name =
        rule.kind === 'path' ? pathName(rule.path) : rule.kind === 'talent' ? talentName(rule.talent) : rule.tag;
    return t(`Create.Talents.rule.${rule.kind}${rule.not ? '-not' : ''}`, { name });
}

/** Why a talent is unavailable; empty when it is available or only out of free picks. */
function messages(id: string): string[] {
    const problem = problems.value.get(id);
    if (problem?.reason === 'unmet') return problem.rules.map(ruleMessage);
    if (problem?.reason === 'breaks')
        return problem.talents.map((talent) => t('Create.Talents.rule.breaks', { name: talent.name }));
    return [];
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

.talent-picker__toggle {
    cursor: pointer;
}
</style>
