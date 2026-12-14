<template>
    <Transition name="consent-transition">
        <Card
            v-if="isVisible"
            class="consent-banner fixed bottom-6.5 left-6.5 right-6.5 max-w-192 z-100"
            shadow
            role="dialog"
            :aria-label="t('Consent.message')"
        >
            <p>{{ t('Consent.message') }}</p>
            <ButtonBar>
                <Button primary @click="onChoose(true)">{{ t('Consent.allow') }}</Button>
                <Button @click="onChoose(false)">{{ t('Consent.decline') }}</Button>
            </ButtonBar>
        </Card>
    </Transition>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import Card from '@/components/ui/Card.vue';
import { t } from '@/i18n/locale';
import { getConsent, setConsent } from '@/tracker';
import { ref } from 'vue';

const isVisible = ref(getConsent() === null);

function onChoose(consent: boolean) {
    setConsent(consent);
    isVisible.value = false;
}
</script>

<style scoped lang="scss">
.consent-banner {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
}

.consent-transition-enter-active,
.consent-transition-leave-active {
    transition: all 0.2s ease;
}

.consent-transition-enter-from,
.consent-transition-leave-to {
    opacity: 0;
    transform: translateY(1rem);
}
</style>
