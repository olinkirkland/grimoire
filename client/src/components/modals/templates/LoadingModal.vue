<template>
    <ModalFrame>
        <template v-slot:content>
            <div class="loader flex w-full h-full justify-center! items-center! gap-0!">
                <i class="fas fa-spinner fa-spin"></i>
            </div>
        </template>
    </ModalFrame>
</template>

<script setup lang="ts">
import ModalFrame from '@/components/modals/ModalFrame.vue';
</script>

<style scoped lang="scss">
.loader > i {
    font-size: 1.6rem;
}
</style>
