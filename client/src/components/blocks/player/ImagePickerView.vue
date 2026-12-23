<template>
    <Card class="image-picker" data-image-picker>
        <div class="w-full flex items-end gap-5 max-md:flex-col max-md:items-start">
            <span class="image-picker__image flex-none" data-image-current>
                <ImageFrame :src="src" :alt="currentAlt" />
            </span>
            <div class="grow flex flex-col items-start gap-4 w-full">
                <Button data-action="choose-image" @click="choosing = true">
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
        <PickImageModal :open="choosing" :offered="offered" :value="value" @pick="pick" @close="choosing = false" />
    </Card>
</template>

<script setup lang="ts">
import { offeredImages, type ImagePickerBlock } from '@/blocks/image-picker';
import PickImageModal from '@/components/modals/PickImageModal.vue';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import ImageFrame from '@/components/ui/ImageFrame.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { getImage, imageSrc, isHttpsUrl } from '@/utils/ui/images';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCharacterFields, useStringField } from './use-field';

// An image picker: the current image (Anonymous when there is none), uncaptioned, and a button opening the chooser,
// where Use applies the highlighted image. With `allowUrl`, a field for an https:// image URL stays on the step; only
// a valid URL is written.
const props = defineProps<{ block: ImagePickerBlock }>();
const { t } = useI18n();
const { write } = useCharacterFields();
const value = useStringField(() => props.block.bind);

const offered = computed(() => offeredImages(props.block));
const isUrl = computed(() => isHttpsUrl(value.value));
const src = computed(() => imageSrc(value.value));
// The current image's alt text: a built-in image's file name, else "Your image" or "Anonymous".
const currentAlt = computed(() => {
    const image = getImage(value.value);
    if (image) return image.fileName;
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
    else if (getImage(stored) || !stored) urlText.value = '';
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
    width: var(--image-size);
}
</style>
