import * as migration_20261219_053704_initial from './20261219_053704_initial';

export const migrations = [
  {
    up: migration_20261219_053704_initial.up,
    down: migration_20261219_053704_initial.down,
    name: '20261219_053704_initial'
  },
];
