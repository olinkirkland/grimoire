<template>
    <div class="page p-0 overflow-y-auto">
        <div
            class="page__content w-full min-h-full p-4 pb-20 flex-col justify-center items-center gap-8 max-md:pt-5 max-md:pb-4"
            :class="{ center: displayedAdventurers.length === 0 }"
        >
            <h1 class="logo">{{ t('Brand.name') }}</h1>
            <Card class="hero">
                <div class="logo-header w-full flex-col justify-center mb-3">
                    <h2
                        v-html="
                            t('Brand.tagline', {
                                url: 'https://www.drivethrurpg.com/en/product/508618/grimwild?affiliate_id=4237062'
                            })
                        "
                    ></h2>
                </div>

                <div class="controls w-full justify-center">
                    <Button primary class="btn-xl" @click="onClickNewAdventurer">
                        <span> {{ t('Home.new-adventurer') }} </span>
                    </Button>
                </div>

                <Card class="adventurers" v-if="displayedAdventurers.length > 0">
                    <ul class="adventurers-list flex-col w-full max-h-96">
                        <li
                            v-for="adventurer in displayedAdventurers"
                            :key="adventurer.id"
                            class="w-full items-center gap-4 py-3 px-5"
                            @click="onClickAdventurer(adventurer)"
                        >
                            <i class="fas fa-user"></i>
                            <span class="max-md:overflow-hidden">{{ adventurer.name }}</span>
                            <em v-if="adventurer.path" class="muted ml-auto">{{
                                t(`Step.Path.${capitalizeFirstLetter(adventurer.path)}.name`)
                            }}</em>
                        </li>
                    </ul>
                </Card>
            </Card>
            <div class="home-actions fixed bottom-4 right-4 z-10 max-md:static max-md:mt-4">
                <Button @click="onClickSettings">
                    <i class="fas fa-cog"></i>
                    <span>{{ t('Home.settings-button') }}</span>
                </Button>
                <Button @click="onClickAttribution">
                    <i class="fas fa-info-circle"></i>
                    <span>{{ t('Home.attribution-button') }}</span>
                </Button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import Adventurer, { createAdventurer } from '@/adventurer';
import ModalController from '@/controllers/modal-controller';
import { t } from '@/i18n/locale';
import { PageName, router } from '@/router';
import { useAdventurersStore } from '@/store/adventurers-store';
import { trackEvent } from '@/tracker';
import { capitalizeFirstLetter, getUniqueName } from '@/utils/string-util';
import { onMounted, ref } from 'vue';
import AppSettingsModal from '../modals/templates/AppSettingsModal.vue';
import AttributionModal from '../modals/templates/AttributionModal.vue';

const adventurersStore = useAdventurersStore();
const displayedAdventurers = ref<Adventurer[]>([]);

onMounted(updateDisplayedAdventurers);

function updateDisplayedAdventurers() {
    // Update displayedAdventurers with the adventurers from the store
    displayedAdventurers.value = [...adventurersStore.adventurers].sort((a, b) => {
        // Sort by last modified date (most recent first)
        return b.updatedAt - a.updatedAt;
    });
}

function onClickNewAdventurer() {
    const newAdventurer = createAdventurer(
        getUniqueName(
            adventurersStore.adventurers.map((adventurer) => adventurer.name),
            t('Home.new-adventurer-name')
        )
    );

    adventurersStore.addAdventurer(newAdventurer);

    // Open the new adventurer in the editor
    router.push({
        name: PageName.ADVENTURER,
        params: { id: newAdventurer.id }
    });

    trackEvent('new-adventurer');
}

function onClickSettings() {
    ModalController.open(AppSettingsModal);
}

function onClickAttribution() {
    ModalController.open(AttributionModal);
}

function onClickAdventurer(adventurer: Adventurer) {
    router.push({
        name: PageName.ADVENTURER,
        params: { id: adventurer.id }
    });
}
</script>

<style lang="scss" scoped>
.page {
    gap: 0;
    align-items: flex-start;
    justify-content: flex-start;
    scrollbar-width: none;
}

.page__content {
    display: flex;
}

.card.hero {
    width: unset;
    box-shadow: var(--shadow-sm);
    border-radius: 5px;
    padding: 2rem;
    gap: 1.2rem;
    > .logo-header > h1 {
        margin-bottom: 1.2rem;
    }
}

.card.adventurers {
    padding: 0;
    max-width: 64rem;
    min-width: 40rem;
    width: 100%;
}

ul.adventurers-list {
    display: flex;
    > li {
        display: flex;
        cursor: pointer;
        &:nth-of-type(odd) {
            background-color: var(--overlay);
        }

        > i {
            color: var(--surface-alt);
        }
    }
}

.logo-header {
    display: flex;
    text-align: center;
}

.controls {
    display: flex;
}

// Extra-large call-to-action: the most prominent element on the page
.btn-xl :deep(.btn__content) {
    height: 7.2rem;
    padding: 0 6.4rem;
    font-size: 3.2rem;
}

.home-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 1.2rem;
}

h1.logo {
    font-weight: normal;
    font-size: 6.4rem;
    text-shadow: 0.2rem 0.2rem 0 var(--surface-alt);
}

@media (max-width: 768px) {
    .home-actions {
        align-items: stretch;
        width: 100%;
    }

    .btn-xl,
    .btn-xl :deep(.btn__content) {
        width: 100%;
        justify-content: center;
    }

    .card.adventurers {
        min-width: unset;
    }

    ul.adventurers-list {
        > li {
            > span {
                text-overflow: ellipsis;
            }
            em {
                display: none;
            }
        }
    }
}
</style>
