import * as migration_20261219_053704_initial from './20261219_053704_initial';
import * as migration_20261220_162525_pages from './20261220_162525_pages';

export const migrations = [
  {
    up: migration_20261219_053704_initial.up,
    down: migration_20261219_053704_initial.down,
    name: '20261219_053704_initial',
  },
  {
    up: migration_20261220_162525_pages.up,
    down: migration_20261220_162525_pages.down,
    name: '20261220_162525_pages'
  },
];
