export const BENTUK = [
  { id: 'kucing', nama: 'Mochi' },
  { id: 'kodok', nama: 'Piko' },
  { id: 'kelinci', nama: 'Lala' },
  { id: 'beruang', nama: 'Bimo' },
  { id: 'ayam', nama: 'Cici' },
  { id: 'gurita', nama: 'Tako' },
  { id: 'puding', nama: 'Puding' },
]

export const WARNA_KARAKTER = [
  { id: 'pink', badan: '#ffb7c9', perut: '#ffe3ec', gelap: '#e56b8c' },
  { id: 'mint', badan: '#9fe3c0', perut: '#dcf7e8', gelap: '#3da873' },
  { id: 'kuning', badan: '#ffe066', perut: '#fff3bf', gelap: '#e0a800' },
  { id: 'biru', badan: '#a5d8ff', perut: '#e3f2ff', gelap: '#4dabf7' },
  { id: 'ungu', badan: '#d0bfff', perut: '#ece5ff', gelap: '#9775fa' },
  { id: 'peach', badan: '#ffc9a3', perut: '#ffe8d6', gelap: '#f08c4a' },
  { id: 'krim', badan: '#f7ead7', perut: '#fffaf0', gelap: '#c9a876' },
]

export const AKSESORI = [
  { id: 'polos', nama: 'polos aja dah' },
  { id: 'pita', nama: 'pita' },
  { id: 'topi', nama: 'topi' },
  { id: 'kacamata', nama: 'kacamata' },
  { id: 'bintang', nama: 'bintang' },
  { id: 'daun', nama: 'daun' },
]

export function kodeAvatar(pilihan) {
  return `${pilihan.bentuk}:${pilihan.warna}:${pilihan.aksesoris}`
}

export function bacaAvatar(kode) {
  const [bentuk, warna, aksesoris] = String(kode || '').split(':')
  if (
    BENTUK.some((b) => b.id === bentuk) &&
    WARNA_KARAKTER.some((w) => w.id === warna) &&
    AKSESORI.some((a) => a.id === aksesoris)
  ) {
    return { bentuk, warna, aksesoris }
  }
  if (!kode) return { bentuk: 'kucing', warna: 'pink', aksesoris: 'pita' }
  let sidik = 0
  for (const huruf of String(kode || 'gambaryuk')) sidik = (sidik * 31 + huruf.codePointAt(0)) >>> 0
  return {
    bentuk: BENTUK[sidik % BENTUK.length].id,
    warna: WARNA_KARAKTER[sidik % WARNA_KARAKTER.length].id,
    aksesoris: 'polos',
  }
}

export function warnaDari(id) {
  return WARNA_KARAKTER.find((w) => w.id === id) || WARNA_KARAKTER[0]
}

export function namaBentuk(id) {
  return BENTUK.find((b) => b.id === id)?.nama || 'Mochi'
}
