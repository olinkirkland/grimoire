<template>
    <div class="talent-picker flex flex-col gap-4 w-full">
        <p v-if="!pathId" class="muted">{{ t('Create.Talents.no-path') }}</p>
        <template v-else>
            <div class="talent-picker__chosen flex flex-col items-start gap-4 w-full">
                <h4 class="talent-picker__heading">
                    {{ t('Create.Talents.chosen', { made: picked.length, total: budget }) }}
                </h4>
                <ul class="talent-picker__chosen-list grid gap-4 w-full">
                    <li v-for="talent in chosenTalents" :key="talent.id" class="flex">
                        <TalentCard :talent="talent" :path-name="talentPathName(talent.id)" chosen>
                            <template v-if="!talent.core" #action>
                                <Button primary @click="remove(talent.id)">
                                    <i class="fas fa-trash"></i>
                                    <span>{{ t('Create.Talents.remove') }}</span>
                                </Button>
                            </template>
                        </TalentCard>
                    </li>
                </ul>
            </div>
            <div class="talent-picker__all flex flex-col items-start gap-4 w-full">
                <CheckboxInput
                    v-if="block.mode !== 'open'"
                    class="self-end"
                    name="show-unavailable"
                    :label="t('Create.Talents.show-unavailable', { count: unavailableCount })"
                    :value="showUnavailable"
                    @update="showUnavailable = $event === true"
                />
                <!-- Rows run edge to edge; the card is able to overflow so a lock's popover isn't clipped. -->
                <Card v-if="rows.length" overflow class="talent-picker__rows p-0!">
                    <ul class="flex flex-col w-full">
                        <li
                            v-for="row in rows"
                            :key="row.talent.id"
                            class="talent-picker__row py-3 px-5"
                            :class="`talent-picker__row--${row.state}`"
                        >
                            <TalentCard
                                :talent="row.talent"
                                :path-name="talentPathName(row.talent.id)"
                                :unavailable="row.state === 'locked'"
                            >
                                <template #action>
                                    <div class="flex items-center gap-2 shrink-0">
                                        <Popover
                                            v-if="row.state === 'locked'"
                                            :label="t('Create.Talents.why-unavailable', { talent: row.talent.name })"
                                            width="26rem"
                                        >
                                            <template #anchor="{ attrs }">
                                                <Button
                                                    icon
                                                    :aria-label="
                                                        t('Create.Talents.why-unavailable', { talent: row.talent.name })
                                                    "
                                                    v-bind="attrs"
                                                >
                                                    <i class="fas fa-lock"></i>
                                                </Button>
                                            </template>
                                            <section>
                                                <p class="title">
                                                    <i class="fas fa-lock"></i> {{ t('Create.Talents.unavailable') }}
                                                </p>
                                                <p v-for="(message, index) in messages(row.talent.id)" :key="index">
                                                    {{ message }}
                                                </p>
                                            </section>
                                        </Popover>
                                        <Button v-if="row.state === 'added'" disabled class="talent-picker__add">
                                            <i class="fas fa-check"></i>
                                            <span>{{ t('Create.Talents.added') }}</span>
                                        </Button>
                                        <Button
                                            v-else
                                            class="talent-picker__add"
                                            :disabled="row.state !== 'open'"
                                            @click="add(row.talent.id)"
                                        >
                                            <i class="fas fa-plus"></i>
                                            <span>{{ t('Create.Talents.add') }}</span>
                                        </Button>
                                    </div>
                                </template>
                            </TalentCard>
                        </li>
                    </ul>
                </Card>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import type { TalentPickerBlock } from '@/blocks/talent-picker';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import Popover from '@/components/ui/Popover.vue';
import type { Prerequisite } from '@/schema/world';
import { talentPath } from '@/utils/character/path-talents';
import { orderByPath, orderChosen, rowState } from '@/utils/character/talent-list';
import type { PickProblem } from '@/utils/character/talent-picks';
import { ruleMessage } from '@/utils/character/prerequisite-message';
import { coreTalent, pickableTalents, pickBudget, pickProblem } from '@/utils/character/talent-picks';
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

/** Chosen talents on top: the core talent first, then the picks in the order they were made. */
const chosenTalents = computed(() => (world.value ? orderChosen(world.value, chosenIds.value) : []));

/** Shows talents whose prerequisites aren't met (dimmed, with a lock); off hides them. */
const showUnavailable = ref(true);

/** Why each offered talent can't be added (null when it can; "taken" once chosen), for the current picks. */
const problems = computed(() => {
    const current = world.value;
    const path = pathId.value;
    if (!current || !path) return new Map<string, PickProblem | null>();
    return new Map(
        pickableTalents(props.block, current, path).map((talent) => [
            talent.id,
            pickProblem(props.block, current, path, picked.value, talent.id)
        ])
    );
});

/** How many offered talents are unavailable (locked), whether or not they are shown. */
const unavailableCount = computed(
    () => [...problems.value.values()].filter((problem) => rowState(problem) === 'locked').length
);

/** Every offered talent, your path's first, with the state of its row; locked ones only when shown. */
const rows = computed(() => {
    const current = world.value;
    const path = pathId.value;
    if (!current || !path) return [];
    return orderByPath(
        current.talents.filter((talent) => problems.value.has(talent.id)),
        current,
        path
    )
        .map((talent) => ({ talent, state: rowState(problems.value.get(talent.id) ?? null) }))
        .filter((row) => showUnavailable.value || row.state !== 'locked');
});

function pathName(id: string): string {
    return world.value?.paths.find((path) => path.id === id)?.name ?? id;
}

/** The name of the path a talent is shown under: yours when it names the talent, else the first that does. */
function talentPathName(talentId: string): string {
    return (world.value && talentPath(world.value, talentId, pathId.value)?.name) ?? '';
}

function addable(id: string): boolean {
    return problems.value.get(id) === null;
}

function talentName(id: string): string {
    return world.value?.talents.find((talent) => talent.id === id)?.name ?? id;
}

/** A rule's own message, or one made from it ("Needs Spellcraft", "Not for the Wizard path"). */
function messageOf(rule: Prerequisite): string {
    return ruleMessage(rule, { path: pathName, talent: talentName }, t);
}

/** Why a talent is unavailable; empty when it is available or only out of free picks. */
function messages(id: string): string[] {
    const problem = problems.value.get(id);
    if (problem?.reason === 'unmet') return problem.rules.map(messageOf);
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
}

.talent-picker__chosen-list {
    grid-template-columns: repeat(auto-fill, minmax(32rem, 1fr));

    @media (max-width: 767px) {
        grid-template-columns: 1fr;
    }
}

.talent-picker__row {
    &:nth-child(odd) {
        background-color: var(--overlay);
    }

    &:first-child {
        border-radius: var(--radius) var(--radius) 0 0;
    }

    &:last-child {
        border-radius: 0 0 var(--radius) var(--radius);
    }

    &:only-child {
        border-radius: var(--radius);
    }
}
</style>
