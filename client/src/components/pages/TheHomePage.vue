<template>
    <main class="home w-full h-full p-4 flex flex-col items-center justify-center gap-4">
        <h1 class="logo">{{ t('Brand.name') }}</h1>
        <p class="muted">{{ t('Brand.tagline') }}</p>
        <div class="w-full max-w-xl">
            <Notice
                v-if="characterStore.notice"
                :message="t(`Notice.${characterStore.notice}`)"
                :dismiss-label="t('Notice.dismiss')"
                @dismiss="characterStore.dismissNotice()"
            />
        </div>
        <div class="flex flex-wrap justify-center gap-4 mt-4">
            <Button primary @click="router.push({ name: PageName.CREATE })">
                <i class="fas fa-feather-alt"></i>
                <span>{{ hasDraft ? t('Home.continue') : t('Home.create') }}</span>
            </Button>
            <Button v-if="hasDraft" @click="onNew">
                <i class="fas fa-redo"></i>
                <span>{{ confirming ? t('Home.confirm-new') : t('Home.new') }}</span>
            </Button>
        </div>
    </main>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import Notice from '@/components/ui/Notice.vue';
import { PageName } from '@/router';
import { useCharacterStore } from '@/store/character-store';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

const { t } = useI18n();
const router = useRouter();
const characterStore = useCharacterStore();

const hasDraft = computed(() => Object.keys(characterStore.character.fields).length > 0);

/** Starting over discards the draft, so it takes a second click. */
const confirming = ref(false);

function onNew() {
    if (!confirming.value) {
        confirming.value = true;
        return;
    }
    confirming.value = false;
    characterStore.reset();
}
</script>

<style scoped lang="scss">
h1 {
    font-size: 6.4rem;
    color: var(--primary-alt);
}
</style>
