import { bindPathSchema, dataIdSchema } from '@/schema/primitives';
import { PORTRAIT_IDS, isHttpsUrl } from '@/utils/portraits';
import { z } from 'zod';
import type { BlockType } from './block-type';

/**
 * A grid of built-in portraits to pick one from, and with `allowUrl` a field for an image URL of the player's own.
 * `portraits` names the portraits offered by their dotted ids (`high-fantasy.tiefling-bard`) (empty or missing: all of them). The value is a portrait id or an
 * `https://` URL.
 */
export const imagePickerConfig = z.strictObject({
    type: z.literal('image-picker'),
    portraits: z.array(dataIdSchema).optional(),
    allowUrl: z.boolean().optional(),
    bind: bindPathSchema
});

export type ImagePickerBlock = z.infer<typeof imagePickerConfig>;

/** The portrait ids a block offers, in catalog order: those its `portraits` name, or all when it names none we know. */
export function offeredPortraits(config: Pick<ImagePickerBlock, 'portraits'>): string[] {
    const named = config.portraits ?? [];
    const known = PORTRAIT_IDS.filter((id) => named.includes(id));
    return known.length ? known : [...PORTRAIT_IDS];
}

/** The ids of `portraits` that name no built-in portrait, with their index. */
export function unknownPortraits(portraits: readonly string[] | undefined): { index: number; id: string }[] {
    return (portraits ?? []).flatMap((id, index) => (PORTRAIT_IDS.includes(id) ? [] : [{ index, id }]));
}

/** The value of an image picker: an offered portrait id, or an `https://` URL when the block allows one. */
export function imagePickerValue(config: Pick<ImagePickerBlock, 'portraits' | 'allowUrl'>): z.ZodType<string> {
    const offered = offeredPortraits(config);
    return z.string().refine((value) => offered.includes(value) || (config.allowUrl === true && isHttpsUrl(value)), {
        error: config.allowUrl
            ? 'Expected an offered portrait or an https:// image URL'
            : 'Expected an offered portrait'
    });
}

export const imagePickerBlock = {
    type: 'image-picker',
    config: imagePickerConfig,
    refs: (config) => ({ bind: config.bind }),
    value: (config) => imagePickerValue(config),
    // A portrait id from an older catalog, or a URL the block no longer allows, costs the character only its portrait.
    dropInvalid: true
} satisfies BlockType<ImagePickerBlock>;
