import Dexie, { type Table } from 'dexie';
import type { Bean, Entry, MaintTask, Settings, Syrup } from '../domain/types';

export class MogeumDB extends Dexie {
  entries!: Table<Entry, number>;
  beans!: Table<Bean, number>;
  syrups!: Table<Syrup, number>;
  tasks!: Table<MaintTask, number>;
  settings!: Table<Settings, string>;
  kv!: Table<{ key: string; value: unknown }, string>;

  constructor(name = 'mogeum') {
    super(name);
    this.version(1).stores({
      entries: '++id, at, cat, where',
      beans: '++id, family',
      syrups: '++id',
      tasks: '++id, &key',
      settings: '&key'
    });
    this.version(2).stores({ entries: '++id, at, cat, where', beans: '++id, family', syrups: '++id', tasks: '++id, &key', settings: '&key', kv: '&key' });
  }
}

export const defaultSettings: Settings = {
  key: 'main', theme: 'auto', solid: false, reduceMotion: false, level: 'guide', presence: 'normal', defaultMilk: 'Entier',
  ramadanOffset: 0, eidOffset: 0, birthdays: [{ d: 21, m: 2 }, { d: 28, m: 2 }, { d: 6, m: 8 }], weather: false, firstRun: true
};
