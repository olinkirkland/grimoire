<template>
    <div class="custom-talent">
        <p v-if="data.name || data.description" class="custom-talent__text">
            <strong class="custom-talent__name">{{ data.name }}</strong
            ><template v-if="data.name && data.description">: </template>{{ data.description }}
            <span v-if="data.growth"> [{{ t('Step.Core-talent.growth') }}: {{ data.growth }}]</span>
        </p>
    </div>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { computed } from 'vue';

// The adventurer path's core talent is the player's own: plain text, written in the sheet's ink color
const props = defineProps<{ adventurer: Adventurer; color: string }>();

const data = computed(() => props.adventurer.talentsData.custom ?? { name: '', description: '', growth: '' });
</script>

<style scoped lang="scss">
.custom-talent {
    min-height: 0.9in;
    margin: 0.04in 0;
    padding: 0.05in 0.06in;
    background: white;
    border-radius: 0.04in;
    color: v-bind(color);
}

.custom-talent__text {
    font-size: 9.5pt;
    line-height: 1.3;
    text-align: justify;
    white-space: pre-line;
}

.custom-talent__name {
    font-variant: small-caps;
    font-size: 1.3em;
    line-height: 1;
}
</style>
