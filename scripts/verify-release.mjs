// Only the audited third-party media may ship. Check the emitted files,
// not just the source tree, to catch missing notices or transformed assets.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'

const allowed = new Map([
  [
    'FenderPrinceton_clean.json',
    '7f08be25de3a9cd83ae9bc74bc42d61f200728334bd3866caa80ca89ace333e0',
  ],
  [
    'MesaBoogieMk2b_Crunch.json',
    'd1c7dad3dbdde3730e1a2e944d6f8bbdbda78bbb6fae46b03311cdcf573cdeeb',
  ],
  ['Soldano_highGain.json', '3aee97be3300e8e8d05177388e7ebe2bdcf006f85140950d8551e1215ba41fbc'],
  ['riff.wav', '51cc51b5bdff9e6c0c888f257732ae6533e814f800783a4630b7406f4825503f'],
  ['MrDafoe.ttf', 'a42a3c66a709927f358243fdfcbc437bd8eb188e2ee6a680c52f5be12c670fd2'],
  ['GPL-3.0.txt', '3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986'],
  ['MrDafoe.txt', '0da6a3e5b24a9fa04085c20a2a1d3101eeb1e0bff56a2291f407187e1b2adcf2'],
  ['React-MIT.txt', 'da6d3703ed11cbe42bd212c725957c98da23cbff1998c05fa4b3d976d1a58e93'],
])
const credits = readFileSync('dist/credits.txt', 'utf8')
for (const text of [
  'GuitarML',
  'Karoryfer',
  'nbrosowsky',
  'creativecommons.org/licenses/by/3.0/',
  'GPL-3.0.txt',
  'MrDafoe.txt',
  'React-MIT.txt',
]) {
  assert.ok(credits.includes(text), 'Missing attribution: ' + text)
}
for (const file of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue
  const name = file.name
  if (['credits.txt', 'index.html', '.nojekyll'].includes(name) || /\.(js|css|svg)$/.test(name))
    continue
  const key = name.replace(/-[\w-]{8}(?=\.(json|wav|ttf)$)/, '')
  const hash = createHash('sha256')
    .update(readFileSync(file.parentPath + '/' + name))
    .digest('hex')
  assert.equal(hash, allowed.get(key), 'Unreviewed or modified release asset: ' + name)
  allowed.delete(key)
}
assert.deepEqual([...allowed.keys()], [], 'Missing distribution files')
console.log('Release media and license texts verified')
