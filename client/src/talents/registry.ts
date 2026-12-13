import { CORE_TALENTS } from './core-talents';
import { PATH_TALENTS } from './path-talents';
import type { TalentSpec } from './types';

/** The single list of talents: every core and path talent, keyed by talent id. */
export const TALENTS = { ...CORE_TALENTS, ...PATH_TALENTS };

type Registry = typeof TALENTS;

export type TalentId = keyof Registry;
export type CoreTalentId = keyof typeof CORE_TALENTS;

/** Talents that keep an entry in `Adventurer.talentsData`. */
export type DataTalentId = {
    [K in TalentId]: Registry[K] extends { defaults: () => unknown } ? K : never;
}[TalentId];

/** Data shape of each talent that stores data, derived from its registry defaults. */
export type TalentDataMap = {
    [K in DataTalentId]: Registry[K] extends { defaults: () => infer D } ? D : never;
};

/** Any one talent's data. */
export type TalentData = TalentDataMap[DataTalentId];

/**
 * `Adventurer.talentsData`: each chosen talent's data under its id.
 * Saves may also hold keys this version does not know, which stay `unknown`.
 */
export type TalentsData = { [K in DataTalentId]?: TalentDataMap[K] } & { [key: string]: unknown };

/** All talent ids, core talents first. */
// Object.keys widens to string[]; the keys are exactly the registry's.
export const TALENT_IDS = Object.keys(TALENTS) as TalentId[];

export function isTalentId(id: string): id is TalentId {
    return Object.prototype.hasOwnProperty.call(TALENTS, id);
}

/** The registry entry for a talent id, or undefined for unknown ids. */
export function getTalentSpec(id: string): TalentSpec | undefined {
    return isTalentId(id) ? TALENTS[id] : undefined;
}

/** Each path's core talent id, keyed by path id. */
export const CORE_TALENT_BY_PATH: Record<string, CoreTalentId> = Object.fromEntries(
    (Object.keys(CORE_TALENTS) as CoreTalentId[]).map((id) => [CORE_TALENTS[id].path, id])
);

type ConstantName<S extends string> = S extends `${infer Head}-${infer Tail}`
    ? `${Uppercase<Head>}_${ConstantName<Tail>}`
    : Uppercase<S>;

/** 'channel-divinity' -> 'CHANNEL_DIVINITY' */
export function toConstantName<S extends string>(id: S): ConstantName<S> {
    // The string ops below compute exactly ConstantName<S>, which TypeScript cannot follow
    return id.toUpperCase().replace(/-/g, '_') as ConstantName<S>;
}

/** Talent id constants, e.g. `Talent.CHANNEL_DIVINITY === 'channel-divinity'`. */
export type TalentConstants = { [K in TalentId as ConstantName<K>]: K };
// Object.fromEntries loses the key/value pairing; toConstantName builds exactly TalentConstants
export const Talent = Object.fromEntries(TALENT_IDS.map((id) => [toConstantName(id), id])) as TalentConstants;
