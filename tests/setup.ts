import { readFile } from 'node:fs/promises'
import { loadCatalog } from '../src/audio/models/catalog'
await loadCatalog(async (url) =>
  JSON.parse(await readFile('models/' + url.split('/').pop(), 'utf8')),
)
