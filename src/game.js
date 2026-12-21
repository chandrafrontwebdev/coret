export function rapikanTebakan(teks) {
  return String(teks || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function tebakanBenar(tebakan, kata) {
  const a = rapikanTebakan(tebakan)
  const b = rapikanTebakan(kata)
  return a.length > 0 && a === b
}

export function poinPenebak(sisaDetik, totalDetik) {
  const rasio = Math.max(0, Math.min(1, sisaDetik / Math.max(1, totalDetik)))
  return 100 + Math.round(400 * rasio)
}

export const POIN_PENGGAMBAR = 50

export function petunjukKata(kata, persenBerlalu) {
  const huruf = [...kata]
  const posisiHuruf = huruf
    .map((h, i) => (h === ' ' ? -1 : i))
    .filter((i) => i >= 0)
  let jumlahBuka = 0
  if (persenBerlalu >= 0.75) jumlahBuka = Math.floor(posisiHuruf.length / 2)
  else if (persenBerlalu >= 0.45) jumlahBuka = Math.ceil(posisiHuruf.length / 4)
  const urutanBuka = posisiHuruf
    .map((pos, i) => ({ pos, kunci: (i * 7 + 3) % Math.max(1, posisiHuruf.length) }))
    .sort((a, b) => a.kunci - b.kunci)
    .slice(0, jumlahBuka)
    .map((x) => x.pos)
  return huruf
    .map((h, i) => {
      if (h === ' ') return ' '
      return urutanBuka.includes(i) ? h : '_'
    })
    .join('')
}

export function giliranBerikutnya(urutan, indeksSekarang) {
  if (!urutan.length) return { indeks: 0, rondeBaru: false }
  const indeks = indeksSekarang + 1
  if (indeks >= urutan.length) return { indeks: 0, rondeBaru: true }
  return { indeks, rondeBaru: false }
}

export function buatKodeRoom(acak = Math.random) {
  const huruf = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let kode = ''
  for (let i = 0; i < 5; i++) kode += huruf[Math.floor(acak() * huruf.length)]
  return kode
}

export function urutkanSkor(pemain) {
  return [...pemain].sort((a, b) => b.skor - a.skor || a.nama.localeCompare(b.nama))
}
