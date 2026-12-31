import { bindPathSchema, dataIdSchema, requiredSchema } from '@/schema/primitives';
import { IMAGE_IDS, isHttpsUrl } from '@/utils/ui/images';
import { z } from 'zod';
import type { BlockType } from './block-type';
import { freshBind } from './default-refs';

/**
 * A grid of built-in images to pick one from, and with `allowUrl` a field for an image URL of the player's own.
 * `images` names the images offered by their dotted ids (`high-fantasy.tiefling-bard`) (empty or missing: all of
 * them). The value is an image id or an `https://` URL.
 */
export const imagePickerConfig = z.strictObject({
    type: z.literal('image-picker'),
    images: z.array(dataIdSchema).optional(),
    allowUrl: z.boolean().optional(),
    required: requiredSchema,
    bind: bindPathSchema
});

export type ImagePickerBlock = z.infer<typeof imagePickerConfig>;

/** The image ids a block offers, in catalog order: those its `images` name, or all when it names none we know. */
export function offeredImages(config: Pick<ImagePickerBlock, 'images'>): string[] {
    const named = config.images ?? [];
    const known = IMAGE_IDS.filter((id) => named.includes(id));
    return known.length ? known : [...IMAGE_IDS];
}

/** The ids of `images` that name no built-in image, with their index. */
export function unknownImages(images: readonly string[] | undefined): { index: number; id: string }[] {
    return (images ?? []).flatMap((id, index) => (IMAGE_IDS.includes(id) ? [] : [{ index, id }]));
}

/** The value of an image picker: an offered image id, or an `https://` URL when the block allows one. */
export function imagePickerValue(config: Pick<ImagePickerBlock, 'images' | 'allowUrl'>): z.ZodType<string> {
    const offered = offeredImages(config);
    return z.string().refine((value) => offered.includes(value) || (config.allowUrl === true && isHttpsUrl(value)), {
        error: config.allowUrl ? 'Expected an offered image or an https:// image URL' : 'Expected an offered image'
    });
}

export const imagePickerBlock = {
    type: 'image-picker',
    config: imagePickerConfig,
    defaultBlock: (refs) => ({ type: 'image-picker', allowUrl: true, bind: freshBind('image', refs.binds) }),
    refs: (config) => ({ bind: config.bind }),
    value: (config) => imagePickerValue(config),
    // An image id from an older catalog, or a URL the block no longer allows, costs the character only its image.
    dropInvalid: true
} satisfies BlockType<ImagePickerBlock>;
