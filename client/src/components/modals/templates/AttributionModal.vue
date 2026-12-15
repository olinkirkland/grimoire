<template>
    <ModalFrame>
        <template v-slot:header>
            <ModalHeader closeButton>
                <h2>{{ t('Modals.Attribution.title') }}</h2>
            </ModalHeader>
        </template>
        <template v-slot:content>
            <div class="attribution max-w-256 w-256 grid grid-cols-2 gap-8 max-md:max-w-full max-md:grid-cols-1">
                <div class="column">
                    <h3 class="logo">
                        {{ t('Brand.name') }}
                        <span class="version">v{{ version }}</span>
                    </h3>
                    <p v-html="t('Home.Attribution.code-and-design')"></p>
                    <p v-html="t('Home.Attribution.changelog')"></p>
                    <div>
                        <a href="https://opensource.org/licenses/MIT" target="_blank">{{
                            t('Home.Attribution.license')
                        }}</a>
                        •
                        <a href="https://github.com/olinkirkland/grimoire" target="_blank">Github</a>
                    </div>
                    <!-- TODO: Community Edition attribution text goes here (to be supplied by the project owner). -->
                    <p v-if="communityEditionText" class="community-edition" v-html="communityEditionText"></p>
                </div>
                <div class="column">
                    <p v-html="t('Home.Attribution.license-grimwild')"></p>
                    <div class="crafted-for grid grid-cols-2 gap-4 w-full">
                        <img src="@/assets/images/licensing/crafted-for-grimwild.png" alt="Crafted for Grimwild" />
                        <img src="@/assets/images/licensing/made-with-moxie.png" alt="Moxie" />
                    </div>
                    <p v-html="t('Home.Attribution.license-icons')"></p>
                </div>
            </div>
        </template>
    </ModalFrame>
</template>

<script setup lang="ts">
import { version } from '@/../package.json';
import ModalFrame from '@/components/modals/ModalFrame.vue';
import ModalHeader from '@/components/modals/ModalHeader.vue';
import { t } from '@/i18n/locale';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// TODO: Fill `Home.Attribution.community-edition` in translations.json once the Community Edition text is supplied.
// Until the key is non-empty nothing is rendered.
const { te } = useI18n();
const communityEditionText = computed(() => {
    const key = 'Home.Attribution.community-edition';
    return te(key) ? t(key).trim() : '';
});
</script>

<style scoped lang="scss">
.column {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
}

p,
a {
    font-size: 1.4rem;
    line-height: 1.4;
}

h3.logo {
    font-size: 2.4rem;
}

.crafted-for img {
    width: 100%;
    height: 100%;
    object-fit: contain;
}

@media (max-width: 768px) {
    p,
    a {
        font-size: 1.6rem;
    }
}
</style>
