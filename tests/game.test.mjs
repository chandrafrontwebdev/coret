import assert from 'node:assert'
import {
  buatKodeRoom,
  giliranBerikutnya,
  petunjukKata,
  poinPenebak,
  rapikanTebakan,
  tebakanBenar,
} from '../src/game.js'
import { ambilPilihanKata, semuaKata } from '../src/words.js'
import { bacaAvatar, kodeAvatar } from '../src/avatar.js'

assert.equal(rapikanTebakan('  Nasi   PADANG!! '), 'nasi padang')
assert.ok(tebakanBenar('KUCING', 'kucing'))
assert.ok(tebakanBenar(' nasi  goreng ', 'nasi goreng'))
assert.ok(!tebakanBenar('kucng', 'kucing'))
assert.ok(!tebakanBenar('', 'kucing'))

assert.equal(poinPenebak(80, 80), 500)
assert.equal(poinPenebak(0, 80), 100)
assert.ok(poinPenebak(60, 80) > poinPenebak(20, 80))

assert.equal(petunjukKata('kucing', 0), '______')
assert.equal(petunjukKata('nasi padang', 0), '____ ______')
const petunjukAkhir = petunjukKata('kucing', 0.9)
assert.equal(petunjukAkhir.length, 6)
assert.ok([...petunjukAkhir].filter((h) => h !== '_').length >= 2)

assert.deepEqual(giliranBerikutnya(['a', 'b', 'c'], 0), { indeks: 1, rondeBaru: false })
assert.deepEqual(giliranBerikutnya(['a', 'b', 'c'], 2), { indeks: 0, rondeBaru: true })

assert.equal(buatKodeRoom(() => 0).length, 5)
assert.ok(semuaKata.length >= 120, `bank kata cuma ${semuaKata.length}`)
const pilihan = ambilPilihanKata(3)
assert.equal(new Set(pilihan.map((p) => p.kata)).size, 3)

const pilihanSaya = { bentuk: 'kodok', warna: 'mint', aksesoris: 'pita' }
assert.deepEqual(bacaAvatar(kodeAvatar(pilihanSaya)), pilihanSaya)
for (const lama of ['🦊', '🐸', '', null, undefined, 'ngawur:aja:nih']) {
  const hasil = bacaAvatar(lama)
  assert.ok(hasil.bentuk && hasil.warna && hasil.aksesoris, `avatar lama ${lama} gagal dibaca`)
  assert.deepEqual(bacaAvatar(kodeAvatar(hasil)), hasil)
}

console.log(`semua test lolos, bank kata ${semuaKata.length} kata`)
