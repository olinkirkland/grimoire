import type { BlockTypeName } from '@/blocks/registry';
import type { Component } from 'vue';
import FrameView from './FrameView.vue';
import { leafViews } from './leaf-views';

/** The player view of every block type: the input the player uses during creation. */
export const playerViews: Record<BlockTypeName, Component> = {
    ...leafViews,
    frame: FrameView
};
