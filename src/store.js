import { loadDataset } from './dataset.js';

export function createStore({ dataDir } = {}) {
  let data = loadDataset(dataDir);

  return {
    get data() {
      return data;
    },
    reset() {
      data = loadDataset(dataDir);
    },
  };
}
