import type { ArmyPack } from './types';

export function defineArmy<Id extends string>(data: ArmyPack & { id: Id }) {
  return data;
}

type Edition<Id extends string> = Pick<ArmyPack, 'name' | 'shortName'> & Partial<Omit<ArmyPack, 'id' | 'factions'>> & {
  id: Id;
  factions?: Partial<ArmyPack['factions']>;
};

/** Only replace the requested slots. A missing Black override follows the
 * default model, while inherited asymmetric Black slots remain independent. */
export function armyEdition<Id extends string>(base: ArmyPack, patch: Edition<Id>) {
  return defineArmy<Id>({
    ...base, ...patch,
    factions: { ...base.factions, ...patch.factions },
    assets: { ...base.assets, ...patch.assets },
    blackAssets: { ...base.blackAssets, ...patch.blackAssets },
  });
}
