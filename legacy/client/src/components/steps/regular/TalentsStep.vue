<template>
    <StepFrame>
        <ReferenceCard :page="54">
            <p v-html="t('Step.Talents.instructions')"></p>
        </ReferenceCard>
        <Card glass class="added-talents">
            <ul class="talents-list grid w-full gap-4 h-min max-md:flex max-md:flex-col max-md:overflow-hidden">
                <p v-if="!props.adventurer.talents.length" class="no-results">
                    {{ t('Step.Talents.no-added-talents') }}
                </p>
                <li v-else v-for="(talent, index) in props.adventurer.talents" :key="index" class="w-full h-full">
                    <Card class="h-full">
                        <div class="talent-info w-full max-md:overflow-hidden">
                            <header class="items-start justify-between gap-2.5 max-md:w-full max-md:mt-1 max-md:gap-4">
                                <i class="fas fa-info-circle relative top-3" @click="onClickTalent(talent)"></i>
                                <h3 class="w-full overflow-hidden">
                                    {{ t(`Step.Talents.${capitalizeFirstLetter(talent)}.name`) }}
                                </h3>
                                <Button @click="onClickRemoveTalent(index, talent)" primary class="ml-auto">
                                    <i class="fas fa-trash"></i>
                                    <span>{{ t('Step.Talents.remove') }}</span>
                                </Button>
                            </header>
                            <h2 v-if="talentSource(talent)" class="-mt-1.5 mb-3">
                                {{ getSourceLabel(talentSource(talent) ?? '') }}
                            </h2>
                        </div>
                    </Card>
                </li>
            </ul>
        </Card>
        <Card class="talents">
            <div class="filters items-center justify-between gap-4 w-full max-md:flex-col max-md:items-start">
                <div class="search-container flex-1 w-full">
                    <InputGroup :placeholder="t('Step.Talents.search-placeholder')" v-model="searchTerm" class="search">
                        <i class="fas fa-search"></i>
                    </InputGroup>
                </div>
                <ButtonBar v-if="props.adventurer.path && props.adventurer.path !== 'adventurer'">
                    <Button @click="filterOnlyMyPath = true" :pressed="filterOnlyMyPath">
                        <span
                            v-html="
                                t('Step.Talents.filter-by-path', {
                                    path: t(`Step.Path.${capitalizeFirstLetter(props.adventurer.path)}.name`)
                                })
                            "
                        ></span>
                    </Button>
                    <Button @click="filterOnlyMyPath = false" :pressed="!filterOnlyMyPath">
                        <span v-html="t('Step.Talents.filter-all-paths')"></span>
                    </Button>
                </ButtonBar>
            </div>
            <Card class="filtered-talents" v-if="filteredTalents.length">
                <ul class="talents-list flex-col w-full">
                    <li v-for="(talent, index) in filteredTalents" :key="index" class="w-full p-3">
                        <div class="talent-info">
                            <header class="items-start justify-between gap-4">
                                <h3 class="overflow-hidden">
                                    {{ t(`Step.Talents.${capitalizeFirstLetter(talent.id)}.name`) }}
                                </h3>
                                <Button
                                    :disabled="adventurer.talents.includes(talent.id)"
                                    @click="onClickAddTalent(talent.id)"
                                >
                                    <i v-if="adventurer.talents.includes(talent.id)" class="fas fa-check"></i>
                                    <i v-else class="fas fa-plus"></i>
                                    <span v-if="adventurer.talents.includes(talent.id)">
                                        {{ t('Step.Talents.added') }}
                                    </span>
                                    <span v-else>{{ t('Step.Talents.add') }}</span>
                                </Button>
                            </header>
                            <h2 class="-mt-1.5 mb-3">{{ getSourceLabel(talent.source) }}</h2>
                            <p v-html="t(`Step.Talents.${capitalizeFirstLetter(talent.id)}.description`)"></p>
                        </div>
                    </li>
                </ul>
            </Card>
            <p class="no-results" v-else>{{ t('Step.Talents.no-results') }}</p>
        </Card>
    </StepFrame>
</template>

<script setup lang="ts">
import Adventurer from '@/adventurer';
import talentsData from '@/assets/data/talents.json';
import TalentModal from '@/components/modals/templates/TalentModal.vue';
import ModalController from '@/controllers/modal-controller';
import { t } from '@/i18n/locale';
import { getTalentTemplate } from '@/utils/adventurer-util';
import { capitalizeFirstLetter } from '@/utils/string-util';
import { computed, ref } from 'vue';

const props = defineProps({
    adventurer: {
        type: Object as () => Adventurer,
        required: true
    }
});

const searchTerm = ref<string>('');
const filterOnlyMyPath = ref<boolean>(!!props.adventurer.path && props.adventurer.path !== 'adventurer');

const filteredTalents = computed(() => {
    return talentsData
        .filter((talent) => {
            // Filter by path if the adventurer has one
            if (filterOnlyMyPath.value && talent.source !== props.adventurer.path) return false;

            // Filter by search term
            if (!searchTerm.value) return true;
            const name = t(`Step.Talents.${capitalizeFirstLetter(talent.id)}.name`).toLowerCase();
            const description = t(`Step.Talents.${capitalizeFirstLetter(talent.id)}.description`).toLowerCase();
            return (
                name.includes(searchTerm.value.toLowerCase()) || // Match name
                description.includes(searchTerm.value.toLowerCase()) || // Match description
                talent.source.toLowerCase().includes(searchTerm.value.toLowerCase()) // Match source
            );
        })
        .sort((a, b) => {
            // Sort by name
            const nameA = t(`Step.Talents.${capitalizeFirstLetter(a.id)}.name`).toLowerCase();
            const nameB = t(`Step.Talents.${capitalizeFirstLetter(b.id)}.name`).toLowerCase();
            if (nameA < nameB) return -1;
            if (nameA > nameB) return 1;
            return 0;
        });
});

function talentSource(id: string): string | undefined {
    return talentsData.find((t) => t.id === id)?.source;
}

function getSourceLabel(source: string): string {
    const path = t(`Step.Path.${capitalizeFirstLetter(source)}.name`);
    return t('Step.Talents.talent-by-path', { path });
}

function onClickTalent(talent: string) {
    ModalController.open(TalentModal, { talent });
}

function onClickAddTalent(talent: string) {
    props.adventurer.talents.push(talent);
    const talentTemplate = getTalentTemplate(talent);
    if (talentTemplate) props.adventurer.talentsData[talent] = talentTemplate;
}

function onClickRemoveTalent(index: number, talent: string) {
    props.adventurer.talents.splice(index, 1);
    delete props.adventurer.talentsData[talent];
}
</script>

<style scoped lang="scss">
ul.talents-list {
    > li {
        header {
            display: flex;
        }

        header > h3 {
            margin-bottom: 0;
            text-overflow: ellipsis;
        }

        h2 {
            font-style: italic;
            font-size: 1.4rem;
            color: var(--surface-alt);
        }

        &:nth-child(odd) {
            background-color: var(--overlay);
        }
    }
}

.added-talents ul.talents-list > li {
    .card {
        background-color: var(--primary-light);
        border: 1px solid var(--surface-border);
        box-shadow: var(--shadow-sm);

        h3,
        h2,
        p {
            color: var(--primary-alt);
        }

        h2 {
            font-size: 1.4rem;
            color: var(--primary);
            font-style: italic;
        }
    }
}

.filters {
    display: flex;
}

.card.filtered-talents ul.talents-list {
    display: flex;
}

p.no-results {
    font-style: italic;
}

.card.filtered-talents {
    padding: 0;
}

.card.added-talents {
    ul.talents-list {
        grid-template-columns: repeat(auto-fill, minmax(32rem, 1fr));
        > li {
            padding: 0;
            .card {
                header {
                    > i {
                        color: var(--primary-alt);
                        font-size: 1.4rem;
                        cursor: pointer;
                    }
                    > h3 {
                        white-space: nowrap;
                    }
                }
            }
        }
    }
}

@media (max-width: 768px) {
    // Hide the description from added talents
    .card.added-talents {
        > ul.talents-list {
            > li {
                max-width: 100%;
                > .card {
                    overflow: hidden;
                    > .talent-info {
                        > header {
                            > h3 {
                                text-overflow: ellipsis;
                                white-space: nowrap;
                            }
                            button:deep(span) {
                                display: none;
                            }
                        }
                    }
                }
            }
        }
    }
}
</style>
