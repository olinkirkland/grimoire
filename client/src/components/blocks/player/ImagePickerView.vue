<template>
    <Card class="image-picker" data-image-picker>
        <div class="w-full flex items-end gap-5 max-md:flex-col max-md:items-start">
            <figure class="image-picker__current flex flex-col items-center gap-1.5 flex-none" data-image-current>
                <span class="image-picker__image">
                    <PortraitImage :src="src" :alt="currentLabel" />
                </span>
                <figcaption class="image-picker__caption" data-image-caption>{{ currentLabel }}</figcaption>
            </figure>
            <div class="grow flex flex-col items-start gap-4 w-full">
                <Button data-action="choose-portrait" @click="choosing = true">
                    <i class="fas fa-images"></i>
                    <span>{{ t('Create.ImagePicker.choose') }}</span>
                </Button>
                <div v-if="block.allowUrl" class="w-full" data-image-url>
                    <TextInput
                        :label="t('Create.ImagePicker.url')"
                        name="image-url"
                        :placeholder="t('Create.ImagePicker.url-placeholder')"
                        :value="urlText"
                        :error="urlError"
                        @update="onUrl"
                    />
                </div>
            </div>
        </div>
        <PickPortraitModal :open="choosing" :offered="offered" :value="value" @pick="pick" @close="choosing = false" />
    </Card>
</template>

<script setup lang="ts">
import { offeredPortraits, type ImagePickerBlock } from '@/blocks/image-picker';
import PickPortraitModal from '@/components/modals/PickPortraitModal.vue';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import PortraitImage from '@/components/ui/PortraitImage.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { getPortrait, isHttpsUrl, portraitSrc } from '@/utils/portraits';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields, useStringField } from './use-field';

// An image picker: the current portrait (Anonymous when there is none) as one tile, and a button opening the chooser,
// where a click on an offered portrait picks it and closes. With `allowUrl`, a field for an https:// image URL stays
// on the step; only a valid URL is written.
const props = defineProps<{ block: ImagePickerBlock }>();
const { t } = useI18n();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);

const offered = computed(() => offeredPortraits(props.block));
const isUrl = computed(() => isHttpsUrl(value.value));
const src = computed(() => portraitSrc(value.value));
const currentLabel = computed(() => {
    const portrait = getPortrait(value.value);
    if (portrait) return portrait.label;
    return isUrl.value ? t('Create.ImagePicker.preview') : t('Create.ImagePicker.anonymous');
});

const choosing = ref(false);

function pick(id: string) {
    write(props.block.bind, id);
    choosing.value = false;
}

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
.image-picker__image {
    display: block;
    width: 6rem;
}

.image-picker__caption {
    max-width: 8rem;
    font-size: 1.2rem;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: anywhere;
}
</style>
