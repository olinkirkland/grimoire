<template>
    <div class="chosen-talents">
        <section v-for="talent in talents" :key="talent.id" class="chosen-talents__talent" data-talent>
            <h4 class="chosen-talents__name">
                {{ talent.name }}<small v-if="talent.page"> · {{ t('Sheet.page', { page: talent.page }) }}</small>
            </h4>
            <p class="chosen-talents__text"><SheetText :text="talent.text" /></p>
            <SheetItem
                v-for="(block, index) in talent.blocks?.filter((b) => b.type !== 'text')"
                :key="`b${index}`"
                :item="block"
                :world="world"
                :fields="fields"
            />
            <p v-if="talent.growth" class="chosen-talents__growth">
                <strong>{{ t('Sheet.growth') }}:</strong> <SheetText :text="talent.growth" />
            </p>
            <SheetItem
                v-for="(tracker, index) in talent.trackers"
                :key="`t${index}`"
                :item="tracker"
                :world="world"
                :fields="fields"
            />
        </section>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { FieldValue } from '@/schema/character';
import type { Talent, World } from '@/schema/world';
import { asStrings } from '@/utils/sheet-lookup';
import { computed } from 'vue';
import SheetItem from './SheetItem.vue';
import SheetText from './SheetText.vue';

/** The talents the character took (the bind of the world's talent-picker), in the order chosen. */
const { t } = useI18n();
const props = defineProps<{ world: World; fields: Readonly<Record<string, FieldValue>> }>();

const talents = computed(() => {
    const picker = props.world.steps.flatMap((step) => step.blocks).find((block) => block.type === 'talent-picker');
    const ids = picker ? asStrings(props.fields[picker.bind]) : [];
    return ids.flatMap((id): Talent[] => props.world.talents.filter((talent) => talent.id === id));
});
</script>

<style scoped lang="scss">
.chosen-talents {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.chosen-talents__talent {
    display: flex;
    flex-direction: column;
    gap: 4px;
    break-inside: avoid;
}

.chosen-talents__name {
    margin: 0;
    padding-bottom: 2px;
    border-bottom: 1.5px solid #111;
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.04em;

    small {
        font-size: 9px;
        font-weight: 400;
    }
}

.chosen-talents__text,
.chosen-talents__growth {
    margin: 0;
    font-size: 11px;
    line-height: 1.35;
}
</style>
