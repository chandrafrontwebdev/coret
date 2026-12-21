export const kataPerKategori = {
  'makanan warteg': [
    'nasi padang', 'ayam geprek', 'rendang', 'sate ayam', 'bakso', 'mie goreng',
    'nasi goreng', 'soto ayam', 'gado gado', 'tempe goreng', 'tahu isi',
    'telur balado', 'ikan lele', 'ayam bakar', 'sayur lodeh', 'kerupuk',
    'sambal terasi', 'es teh', 'kopi tubruk', 'pisang goreng', 'martabak',
    'bubur ayam', 'ketoprak', 'pecel lele', 'rawon', 'opor ayam',
    'perkedel', 'bakwan', 'risoles', 'lontong sayur',
  ],
  hewan: [
    'kucing', 'anjing', 'gajah', 'jerapah', 'singa', 'harimau', 'kuda',
    'sapi', 'kambing', 'ayam', 'bebek', 'ikan hiu', 'paus', 'lumba lumba',
    'kupu kupu', 'lebah', 'semut', 'laba laba', 'ular', 'buaya', 'kura kura',
    'monyet', 'panda', 'koala', 'penguin', 'burung hantu', 'elang',
    'kelinci', 'tikus', 'beruang',
  ],
  'benda kosan': [
    'kasur', 'bantal', 'kipas angin', 'rice cooker', 'kompor', 'wajan',
    'piring', 'gelas', 'sendok', 'garpu', 'sapu', 'ember', 'gayung',
    'handuk', 'sikat gigi', 'sabun', 'cermin', 'lemari', 'meja belajar',
    'kursi plastik', 'lampu tidur', 'colokan', 'kabel charger', 'setrika',
    'jemuran', 'baskom', 'termos', 'payung', 'tas ransel', 'sepatu',
  ],
  profesi: [
    'dokter', 'guru', 'polisi', 'pemadam kebakaran', 'koki', 'petani',
    'nelayan', 'tukang ojek', 'supir bus', 'pilot', 'astronot', 'pelukis',
    'penyanyi', 'pemain bola', 'tukang cukur', 'montir', 'satpam',
    'pedagang kaki lima', 'penjahit', 'tukang kayu', 'perawat', 'hakim',
    'wartawan', 'fotografer', 'badut', 'pesulap', 'penari', 'petinju',
    'nelayan udang', 'tukang parkir',
  ],
  tempat: [
    'pasar', 'sekolah', 'rumah sakit', 'pantai', 'gunung', 'sawah',
    'stasiun', 'bandara', 'perpustakaan', 'bioskop', 'taman', 'kebun binatang',
    'masjid', 'gereja', 'kantor pos', 'warung kopi', 'terminal bus',
    'pelabuhan', 'jembatan', 'air terjun', 'danau', 'hutan', 'pulau',
    'mercusuar', 'kastil', 'tenda kemah', 'kolam renang', 'stadion',
    'museum', 'apotek',
  ],
  'sehari-hari': [
    'sepeda', 'motor', 'mobil', 'kereta api', 'pesawat', 'kapal layar',
    'balon udara', 'layang layang', 'gitar', 'piano', 'drum', 'bola basket',
    'raket', 'pancing', 'kamera', 'televisi', 'kulkas', 'mesin cuci',
    'jam dinding', 'kacamata', 'topi', 'sarung tangan', 'kaos kaki',
    'sikat rambut', 'gunting', 'lem kertas', 'penggaris', 'pensil warna',
    'buku tulis', 'papan tulis',
  ],
}

export const semuaKata = Object.entries(kataPerKategori).flatMap(
  ([kategori, daftar]) => daftar.map((kata) => ({ kata, kategori })),
)

export function ambilPilihanKata(jumlah = 3, acak = Math.random) {
  const sisa = [...semuaKata]
  const pilihan = []
  while (pilihan.length < jumlah && sisa.length) {
    const i = Math.floor(acak() * sisa.length)
    pilihan.push(sisa.splice(i, 1)[0])
  }
  return pilihan
}
