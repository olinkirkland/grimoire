<template>
    <Popover :label="t('Designer.Markdown.bind')" width="26rem">
        <template #anchor="{ attrs }">
            <MiniButton ref="anchor" :label="t('Designer.Markdown.bind')" data-markdown="variable" v-bind="attrs">
                <i class="fas fa-link"></i>
            </MiniButton>
        </template>
        <!-- Escape closes only the popover: kept from the page, where it lets go of the selected block -->
        <form ref="form" data-variable-form @submit.prevent="submit" @keydown.escape.stop="cancel">
            <section>
                <TextInput
                    :label="t('Designer.Field.bind')"
                    name="variable-path"
                    placeholder="heritage.name"
                    :value="path"
                    :error="error"
                    @update="onUpdate"
                />
                <Button full-width data-action="insert-variable">{{ t('Designer.Markdown.insert') }}</Button>
            </section>
        </form>
    </Popover>
</template>

<script setup lang="ts">
import { isVariablePath } from '@/utils/markdown-edit';
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';
import MiniButton from './MiniButton.vue';
import Popover from './Popover.vue';
import TextInput from './TextInput.vue';

// The toolbar's Variable button: asks for one bind and emits it, if it can be a variable. `cancel` is Escape.
const emit = defineEmits<{ insert: [path: string]; cancel: [] }>();
const { t } = useI18n();

const anchor = ref<InstanceType<typeof MiniButton> | null>(null);
const form = ref<HTMLFormElement | null>(null);
const path = ref('');
const error = ref('');

// The form exists only while the popover is open: each time it starts empty, ready to type in.
watch(form, async (element) => {
    if (!element) return;
    path.value = '';
    error.value = '';
    await nextTick();
    element.querySelector('input')?.focus();
});

function onUpdate(value: string | undefined) {
    path.value = value ?? '';
    error.value = '';
}

/** A second click on the anchor closes the popover. */
function close() {
    (anchor.value?.$el as HTMLElement | undefined)?.click();
}

function submit() {
    const value = path.value.trim();
    if (!isVariablePath(value)) {
        error.value = t('Designer.Markdown.bind-invalid');
        return;
    }
    close();
    emit('insert', value);
}

function cancel() {
    close();
    emit('cancel');
}
</script>
