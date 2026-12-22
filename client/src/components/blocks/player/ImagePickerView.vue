<template>
    <Card class="image-picker" data-image-picker>
        <ul class="image-picker__grid w-full" :aria-label="t('Create.ImagePicker.portraits')">
            <li v-for="portrait in portraits" :key="portrait.id">
                <PortraitTile
                    :src="portraitUrl(portrait)"
                    :label="portrait.label"
                    :selected="value === portrait.id"
                    :data-portrait="portrait.id"
                    @click="write(block.bind, portrait.id)"
                />
            </li>
        </ul>
        <div v-if="block.allowUrl" class="w-full flex items-end gap-4" data-image-url>
            <div class="grow">
                <TextInput
                    :label="t('Create.ImagePicker.url')"
                    name="image-url"
                    :placeholder="t('Create.ImagePicker.url-placeholder')"
                    :value="urlText"
                    :error="urlError"
                    @update="onUrl"
                />
            </div>
            <div v-if="isUrl" class="image-picker__preview flex-none" data-image-url-preview>
                <PortraitImage :src="value" :alt="t('Create.ImagePicker.preview')" />
            </div>
        </div>
    </Card>
</template>

<script setup lang="ts">
import { offeredPortraits, type ImagePickerBlock } from '@/blocks/image-picker';
import Card from '@/components/ui/Card.vue';
import PortraitImage from '@/components/ui/PortraitImage.vue';
import PortraitTile from '@/components/ui/PortraitTile.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { getPortrait, isHttpsUrl, portraitUrl, type Portrait } from '@/utils/portraits';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields, useStringField } from './use-field';

// An image picker: a grid of the offered portraits, the picked one outlined (clicking it again keeps it picked),
// and with `allowUrl` a field for an https:// image URL with a small preview. Only a valid URL is written.
const props = defineProps<{ block: ImagePickerBlock }>();
const { t } = useI18n();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);

const portraits = computed(() =>
    offeredPortraits(props.block)
        .map(getPortrait)
        .filter((portrait): portrait is Portrait => portrait !== undefined)
);
const isUrl = computed(() => isHttpsUrl(value.value));

// What is typed in the URL field; it follows the stored value unless the player is typing something not yet valid.
const urlText = ref(isUrl.value ? value.value : '');
watch(value, (stored) => {
    if (isHttpsUrl(stored)) urlText.value = stored;
    else if (getPortrait(stored) || !stored) urlText.value = '';
});
const urlError = computed(() =>
    urlText.value && !isHttpsUrl(urlText.value.trim()) ? t('Create.ImagePicker.url-invalid') : undefined
);

function onUrl(text: string | undefined) {
    urlText.value = text ?? '';
    const url = urlText.value.trim();
    if (isHttpsUrl(url)) write(props.block.bind, url);
    else if (!url && isUrl.value) write(props.block.bind, undefined);
}
</script>

<style scoped lang="scss">
.image-picker__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
    gap: 1rem;
}

.image-picker__preview {
    width: 6.4rem;
}
</style>
