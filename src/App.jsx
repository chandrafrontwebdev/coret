import { useEffect, useMemo, useRef, useState } from 'react'
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth'
import {
  get,
  onChildAdded,
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  set,
  update,
} from 'firebase/database'
import { auth, configSiap, db } from './firebase.js'
import { ambilPilihanKata } from './words.js'
import {
  buatKodeRoom,
  giliranBerikutnya,
  petunjukKata,
  poinPenebak,
  rapikanTebakan,
  tebakanBenar,
  urutkanSkor,
  POIN_PENGGAMBAR,
} from './game.js'
import { AKSESORI, BENTUK, WARNA_KARAKTER, bacaAvatar, kodeAvatar, namaBentuk } from './avatar.js'
import { IkonBintang, IkonMahkota, IkonPensil, Karakter, Maskot } from './karakter.jsx'
import { aturBisu, bunyiBenar, bunyiFanfare, bunyiKlik, bunyiPop, lagiBisu } from './suara.js'

const WARNA = [
  '#2b2340', '#e63946', '#ff8fab', '#f4845f', '#ffd60a', '#69db7c',
  '#2a9d8f', '#4dabf7', '#4361ee', '#9775fa', '#8d6e63', '#ffffff',
]
const UKURAN_KANVAS = { lebar: 1000, tinggi: 750 }
const HURUF_LOGO = [...'gambarYUK!']
const WARNA_LOGO = ['#ff5964', '#ff9f1c', '#ffd60a', '#69db7c', '#4dabf7', '#9775fa', '#ff8fab', '#2a9d8f', '#e63946', '#4361ee']

function Logo({ kecil = false }) {
  return (
    <div className={kecil ? 'logo kecil' : 'logo'} aria-label="GambarYuk">
      {HURUF_LOGO.map((huruf, i) => (
        <span
          key={i}
          style={{ color: WARNA_LOGO[i], '--miring': `${[-5, 3, -3, 4, -2, 3, -4, 2, -3, 6][i]}deg`, '--jeda': `${i * 0.07}s` }}
          onMouseEnter={() => bunyiPop(420 + i * 55)}
        >
          {huruf}
        </span>
      ))}
    </div>
  )
}

function StikerGeser({ className, anak, nada }) {
  const refStiker = useRef(null)
  const [geser, setGeser] = useState({ x: 0, y: 0 })
  const awalRef = useRef(null)

  function mulai(e) {
    awalRef.current = { x: e.clientX - geser.x, y: e.clientY - geser.y, pindah: false }
    refStiker.current.setPointerCapture(e.pointerId)
  }
  function jalan(e) {
    if (!awalRef.current) return
    const x = e.clientX - awalRef.current.x
    const y = e.clientY - awalRef.current.y
    if (Math.abs(x - geser.x) + Math.abs(y - geser.y) > 4) awalRef.current.pindah = true
    setGeser({ x, y })
  }
  function selesai() {
    if (awalRef.current && !awalRef.current.pindah) bunyiPop(nada)
    awalRef.current = null
  }

  return (
    <div
      ref={refStiker}
      className={`stiker-geser ${className}`}
      style={{ transform: `translate(${geser.x}px, ${geser.y}px)` }}
      onPointerDown={mulai}
      onPointerMove={jalan}
      onPointerUp={selesai}
      onPointerCancel={selesai}
      title="geser gw dong"
    >
      {anak}
    </div>
  )
}

function Ledakan({ pemicu }) {
  const keping = useMemo(() => {
    if (!pemicu) return []
    return Array.from({ length: 34 }, (_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 560,
      y: -(80 + Math.random() * 300),
      putar: Math.random() * 540 - 270,
      jeda: Math.random() * 0.15,
      warna: WARNA_LOGO[i % WARNA_LOGO.length],
      bintang: i % 3 === 0,
    }))
  }, [pemicu])
  if (!pemicu) return null
  return (
    <div className="ledakan" key={pemicu} aria-hidden="true">
      {keping.map((k) => (
        <span
          key={k.id}
          className={k.bintang ? 'keping bintang-kecil' : 'keping'}
          style={{
            background: k.bintang ? 'transparent' : k.warna,
            color: k.warna,
            '--x': `${k.x}px`,
            '--y': `${k.y}px`,
            '--putar': `${k.putar}deg`,
            animationDelay: `${k.jeda}s`,
          }}
        >
          {k.bintang ? '★' : ''}
        </span>
      ))}
    </div>
  )
}

export default function App() {
  const [uid, setUid] = useState(null)
  const [nama, setNama] = useState(
    localStorage.getItem('gambaryuk-nama') || localStorage.getItem('coret-nama') || '',
  )
  const [pilihan, setPilihan] = useState(() =>
    bacaAvatar(localStorage.getItem('gambaryuk-avatar') || localStorage.getItem('coret-avatar')),
  )
  const [kodeInput, setKodeInput] = useState(
    (new URLSearchParams(location.search).get('room') || '').toUpperCase(),
  )
  const [layar, setLayar] = useState('depan')
  const [room, setRoom] = useState(null)
  const [rahasia, setRahasia] = useState(null)
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [tebakan, setTebakan] = useState('')
  const [warna, setWarna] = useState(WARNA[0])
  const [tebal, setTebal] = useState(7)
  const [penghapus, setpenghapus] = useState(false)
  const [sekarang, setSekarang] = useState(Date.now())
  const [versiGoresan, setVersiGoresan] = useState(0)
  const [bisu, setBisu] = useState(lagiBisu())
  const [semangat, setSemangat] = useState(false)
  const [malu, setMalu] = useState(false)
  const [ledakan, setLedakan] = useState(0)
  const [tersalin, setTersalin] = useState(false)
  const [acakPutar, setAcakPutar] = useState(0)

  const kodeRef = useRef(null)
  const roomRef = useRef(null)
  const rahasiaRef = useRef(null)
  const goresanRef = useRef([])
  const kanvasRef = useRef(null)
  const chatRef = useRef(null)
  const goresanAktifRef = useRef(null)
  const lepasRef = useRef([])
  const tebakanDiprosesRef = useRef(new Set())
  const migrasiRef = useRef(false)
  const transisiRef = useRef('')
  const giliranJalanRef = useRef(false)
  const maluTimerRef = useRef(null)
  const chatTerakhirRef = useRef(0)

  const pid = uid
  const saya = room?.pemain.find((p) => p.id === pid)
  const sayaHost = room?.hostId === pid
  const sayaPenggambar = room?.penggambarId === pid
  const penggambar = room?.pemain.find((p) => p.id === room.penggambarId)
  const avatarSaya = kodeAvatar(pilihan)

  useEffect(() => {
    if (!configSiap) return
    let cobaLagi = null
    const masuk = () => {
      signInAnonymously(auth).catch(() => {
        setGalat('sabar coy, lagi nyambung...')
        cobaLagi = setTimeout(masuk, 3000)
      })
    }
    const lepas = onAuthStateChanged(auth, (pengguna) => {
      if (pengguna) {
        setUid(pengguna.uid)
        setGalat('')
      } else {
        masuk()
      }
    })
    return () => {
      lepas()
      if (cobaLagi) clearTimeout(cobaLagi)
    }
  }, [])

  useEffect(() => {
    const t = setInterval(() => setSekarang(Date.now()), 250)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [room?.chat.length])

  useEffect(() => {
    gambarUlang()
  }, [versiGoresan, layar, room?.fase])

  useEffect(() => {
    const onResize = () => gambarUlang()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const gerak = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2
      const y = (e.clientY / window.innerHeight - 0.5) * 2
      document.documentElement.style.setProperty('--px', x.toFixed(3))
      document.documentElement.style.setProperty('--py', y.toFixed(3))
    }
    window.addEventListener('pointermove', gerak)
    return () => window.removeEventListener('pointermove', gerak)
  }, [])

  useEffect(() => {
    const chat = room?.chat || []
    if (chat.length <= chatTerakhirRef.current) {
      chatTerakhirRef.current = chat.length
      return
    }
    const baru = chat.slice(chatTerakhirRef.current)
    chatTerakhirRef.current = chat.length
    if (baru.some((c) => c.sistem && c.teks.includes('nebak bener'))) {
      setLedakan((n) => n + 1)
    }
  }, [room?.chat.length])

  useEffect(() => {
    if (room?.fase === 'podium') {
      bunyiFanfare()
      setLedakan((n) => n + 1)
      const t = setTimeout(() => setLedakan((n) => n + 1), 900)
      return () => clearTimeout(t)
    }
  }, [room?.fase])

  function gambarUlang() {
    const kanvas = kanvasRef.current
    if (!kanvas) return
    const ctx = kanvas.getContext('2d')
    ctx.fillStyle = '#fffdf5'
    ctx.fillRect(0, 0, UKURAN_KANVAS.lebar, UKURAN_KANVAS.tinggi)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const g of goresanRef.current) {
      if (!g.titik || g.titik.length < 2) continue
      ctx.strokeStyle = g.warna
      ctx.lineWidth = g.tebal
      ctx.globalAlpha = g.warna === '#ffffff' ? 1 : 0.94
      ctx.beginPath()
      ctx.moveTo(g.titik[0][0], g.titik[0][1])
      for (const [x, y] of g.titik.slice(1)) ctx.lineTo(x, y)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  const jalur = (bagian) => ref(db, `rooms/${kodeRef.current}/${bagian}`)

  function tambahChat(teks, sistem = false, dari = null) {
    push(jalur('chat'), { teks, sistem, dari, pada: Date.now() })
  }

  function dengarkanRoom(kode) {
    kodeRef.current = kode
    let meta = null
    let pemain = []
    let chat = []
    const susun = () => {
      if (!meta) return
      const gabungan = { ...meta, kode, pemain, chat }
      const sayaLama = roomRef.current?.pemain.find((p) => p.id === pid)
      const sayaBaru = pemain.find((p) => p.id === pid)
      if (sayaBaru?.sudahTebak && !sayaLama?.sudahTebak) bunyiBenar()
      roomRef.current = gabungan
      setRoom(gabungan)
    }
    lepasRef.current.push(
      onValue(jalur('meta'), (snap) => {
        meta = snap.val()
        susun()
      }),
      onValue(jalur('pemain'), (snap) => {
        const isi = snap.val() || {}
        pemain = Object.entries(isi)
          .map(([id, p]) => ({ id, ...p }))
          .sort((a, b) => a.gabungPada - b.gabungPada)
        susun()
      }),
      onValue(jalur('chat'), (snap) => {
        const isi = snap.val() || {}
        chat = Object.values(isi)
          .sort((a, b) => a.pada - b.pada)
          .slice(-60)
        susun()
      }),
      onValue(jalur('goresan'), (snap) => {
        const isi = snap.val() || {}
        goresanRef.current = Object.values(isi).sort((a, b) => a.pada - b.pada)
        setVersiGoresan((v) => v + 1)
      }),
    )
  }

  useEffect(() => {
    if (!room?.kode || !pid) return
    if (room.hostId !== pid && room.penggambarId !== pid) {
      rahasiaRef.current = null
      setRahasia(null)
      return
    }
    const lepas = onValue(
      jalur('rahasia'),
      (snap) => {
        rahasiaRef.current = snap.val()
        setRahasia(snap.val())
      },
      () => {
        rahasiaRef.current = null
        setRahasia(null)
      },
    )
    return lepas
  }, [room?.kode, room?.hostId, room?.penggambarId, pid])

  async function masukRoom(kode, sebagaiHost) {
    kodeRef.current = kode
    const sayaRef = jalur(`pemain/${pid}`)
    const lama = (await get(sayaRef)).val()
    await set(sayaRef, {
      nama: nama.trim(),
      avatar: avatarSaya,
      skor: lama?.skor || 0,
      skorGiliran: lama?.skorGiliran || 0,
      sudahTebak: lama?.sudahTebak || false,
      terhubung: true,
      gabungPada: lama?.gabungPada || Date.now(),
    })
    onDisconnect(sayaRef).update({ terhubung: false })
    dengarkanRoom(kode)
    if (!sebagaiHost && !lama) {
      tambahChat(`woi ${nama.trim()} masuk room nih`, true)
    }
    history.replaceState(null, '', `?room=${kode}`)
    setLayar('room')
  }

  function simpanProfil() {
    localStorage.setItem('gambaryuk-nama', nama.trim())
    localStorage.setItem('gambaryuk-avatar', avatarSaya)
  }

  async function buatRoom() {
    if (!nama.trim()) return setGalat('woi nama lu isi dulu dong, masa dipanggil "eh lu" doang')
    if (!uid) return setGalat('sabar coy, lagi nyambung...')
    setSibuk(true)
    setGalat('')
    simpanProfil()
    try {
      for (let coba = 0; coba < 6; coba++) {
        const kode = buatKodeRoom()
        kodeRef.current = kode
        const ada = (await get(jalur('meta'))).exists()
        if (ada) continue
        await set(jalur('meta'), {
          hostId: pid,
          fase: 'lobi',
          ronde: 1,
          totalRonde: 3,
          waktuGambar: 80,
          urutan: [],
          indeksUrutan: 0,
          penggambarId: null,
          kategori: null,
          petunjuk: null,
          kataAkhir: null,
          mulaiPada: null,
          tenggat: null,
          dibuatPada: Date.now(),
        })
        await masukRoom(kode, true)
        tambahChat('roomnya jadi nih! lempar kodenya ke grup lu, jangan disimpen sendiri', true)
        setSibuk(false)
        return
      }
      setGalat('aduh gagal bikin room, coba lagi bentar dah')
    } catch {
      setGalat('aduh gagal bikin room, coba lagi bentar dah')
    }
    setSibuk(false)
  }

  async function gabungRoom() {
    const kode = kodeInput.trim().toUpperCase()
    if (!nama.trim()) return setGalat('woi nama lu isi dulu dong, masa dipanggil "eh lu" doang')
    if (kode.length < 4) return setGalat('woi kodenya kurang lengkap tuh, cek lagi')
    if (!uid) return setGalat('sabar coy, lagi nyambung...')
    setSibuk(true)
    setGalat('')
    simpanProfil()
    try {
      kodeRef.current = kode
      const ada = (await get(jalur('meta'))).exists()
      if (!ada) {
        setGalat('roomnya ga ketemu coy, salah ketik kah?')
      } else {
        await masukRoom(kode, false)
      }
    } catch {
      setGalat('aduh gagal masuk room, coba lagi bentar dah')
    }
    setSibuk(false)
  }

  function keluarRoom() {
    if (kodeRef.current && pid) {
      const sayaRef = jalur(`pemain/${pid}`)
      onDisconnect(sayaRef).cancel()
      update(sayaRef, { terhubung: false }).catch(() => {})
    }
    lepasRef.current.forEach((lepas) => lepas())
    lepasRef.current = []
    kodeRef.current = null
    roomRef.current = null
    rahasiaRef.current = null
    goresanRef.current = []
    chatTerakhirRef.current = 0
    setRoom(null)
    setRahasia(null)
    setLayar('depan')
    history.replaceState(null, '', location.pathname)
  }

  function pemainTerhubung() {
    return (roomRef.current?.pemain || []).filter((p) => p.terhubung)
  }

  async function mulaiGiliran(indeksUrutan, urutanAwal) {
    if (giliranJalanRef.current) return
    giliranJalanRef.current = true
    try {
      await jalankanGiliran(indeksUrutan, urutanAwal)
    } finally {
      giliranJalanRef.current = false
    }
  }

  async function jalankanGiliran(indeksUrutan, urutanAwal) {
    const r = roomRef.current
    const urutan = (urutanAwal || r.urutan || []).filter((id) =>
      r.pemain.some((p) => p.id === id && p.terhubung),
    )
    if (urutan.length < 2) {
      await update(jalur('meta'), { fase: 'lobi', tenggat: null })
      tambahChat('pemainnya kurang coy, balik nongkrong di lobi dulu dah', true)
      return
    }
    const indeks = Math.min(indeksUrutan, urutan.length - 1)
    const penggambarId = urutan[indeks]
    const reset = {}
    for (const p of r.pemain) {
      reset[`pemain/${p.id}/sudahTebak`] = false
      reset[`pemain/${p.id}/skorGiliran`] = 0
    }
    await update(ref(db, `rooms/${kodeRef.current}`), reset)
    await remove(jalur('goresan'))
    await set(jalur('rahasia'), { kata: null, pilihan: ambilPilihanKata(3) })
    await update(jalur('meta'), {
      fase: 'pilih-kata',
      urutan,
      indeksUrutan: indeks,
      penggambarId,
      kategori: null,
      petunjuk: null,
      kataAkhir: null,
      mulaiPada: Date.now(),
      tenggat: Date.now() + 15000,
    })
    const namaPenggambar = r.pemain.find((p) => p.id === penggambarId)?.nama
    tambahChat(`giliran ${namaPenggambar} yang gambar nih, lu pada siap-siap nebak`, true)
  }

  async function akhiriGiliran(alasan) {
    const r = roomRef.current
    if (!r || (r.fase !== 'gambar' && r.fase !== 'pilih-kata')) return
    await update(jalur('meta'), {
      fase: 'akhir-giliran',
      kataAkhir: rahasiaRef.current?.kata || null,
      mulaiPada: Date.now(),
      tenggat: Date.now() + 6000,
    })
    if (alasan) tambahChat(alasan, true)
  }

  async function lanjutSetelahGiliran() {
    const r = roomRef.current
    const { indeks, rondeBaru } = giliranBerikutnya(r.urutan || [], r.indeksUrutan)
    if (rondeBaru) {
      if (r.ronde >= r.totalRonde) {
        await update(jalur('meta'), { fase: 'podium', tenggat: null })
        tambahChat('dah kelar! liat tuh siapa yang paling jago nebak', true)
        return
      }
      await update(jalur('meta'), { ronde: r.ronde + 1 })
      roomRef.current = { ...r, ronde: r.ronde + 1 }
    }
    mulaiGiliran(indeks)
  }

  function cekSemuaSudahTebak() {
    const r = roomRef.current
    if (!r || r.fase !== 'gambar') return
    const penebak = pemainTerhubung().filter((p) => p.id !== r.penggambarId)
    if (penebak.length && penebak.every((p) => p.sudahTebak)) {
      akhiriGiliran('semua nebak bener woi, gambarnya jelas banget berarti')
    }
  }

  async function prosesTebakan(dariId, teksMentah) {
    const r = roomRef.current
    const pengirim = r?.pemain.find((p) => p.id === dariId)
    const teks = String(teksMentah || '').slice(0, 80).trim()
    if (!r || !pengirim || !teks) return
    const kata = rahasiaRef.current?.kata
    if (
      r.fase === 'gambar' &&
      kata &&
      dariId !== r.penggambarId &&
      !pengirim.sudahTebak &&
      tebakanBenar(teks, kata)
    ) {
      const sisa = Math.max(0, (r.tenggat - Date.now()) / 1000)
      const poin = poinPenebak(sisa, r.waktuGambar)
      const penggambarP = r.pemain.find((p) => p.id === r.penggambarId)
      const ubahan = {
        [`pemain/${dariId}/skor`]: pengirim.skor + poin,
        [`pemain/${dariId}/skorGiliran`]: (pengirim.skorGiliran || 0) + poin,
        [`pemain/${dariId}/sudahTebak`]: true,
      }
      if (penggambarP) {
        ubahan[`pemain/${penggambarP.id}/skor`] = penggambarP.skor + POIN_PENGGAMBAR
        ubahan[`pemain/${penggambarP.id}/skorGiliran`] =
          (penggambarP.skorGiliran || 0) + POIN_PENGGAMBAR
      }
      await update(ref(db, `rooms/${kodeRef.current}`), ubahan)
      tambahChat(`${pengirim.nama} nebak bener coy! +${poin} poin`, true)
      setTimeout(cekSemuaSudahTebak, 400)
      return
    }
    const bocor =
      r.fase === 'gambar' && kata && rapikanTebakan(teks).includes(rapikanTebakan(kata))
    tambahChat(bocor ? '(disensor coy, jangan bocorin jawaban dong)' : teks, false, pengirim.nama)
  }

  useEffect(() => {
    if (!sayaHost || !kodeRef.current) return
    const lepas = onChildAdded(jalur('tebakan'), (snap) => {
      if (tebakanDiprosesRef.current.has(snap.key)) return
      tebakanDiprosesRef.current.add(snap.key)
      const t = snap.val()
      remove(snap.ref).catch(() => {})
      if (t && Date.now() - t.pada < 30000) prosesTebakan(t.oleh, t.teks)
    })
    return lepas
  }, [sayaHost, room?.kode])

  useEffect(() => {
    if (!sayaHost) return
    let petunjukTerakhir = null
    const t = setInterval(() => {
      const r = roomRef.current
      if (!r?.tenggat) return
      if (r.fase === 'gambar' && rahasiaRef.current?.kata) {
        const persen = 1 - (r.tenggat - Date.now()) / (r.waktuGambar * 1000)
        const petunjuk = petunjukKata(rahasiaRef.current.kata, persen)
        if (petunjuk !== petunjukTerakhir) {
          petunjukTerakhir = petunjuk
          update(jalur('meta'), { petunjuk }).catch(() => {})
        }
      }
      if (Date.now() < r.tenggat) return
      const kunciTransisi = `${r.fase}:${r.tenggat}`
      if (transisiRef.current === kunciTransisi) return
      transisiRef.current = kunciTransisi
      if (r.fase === 'pilih-kata' && rahasiaRef.current?.pilihan?.length) {
        const p = rahasiaRef.current.pilihan[0]
        pilihKata(p.kata, p.kategori)
      } else if (r.fase === 'gambar') {
        akhiriGiliran('waktunya habis coy! yang belum nebak yaudah sabar dah')
      } else if (r.fase === 'akhir-giliran') {
        lanjutSetelahGiliran()
      }
    }, 300)
    return () => clearInterval(t)
  }, [sayaHost])

  useEffect(() => {
    if (!room) return
    const host = room.pemain.find((p) => p.id === room.hostId)
    if (!host || host.terhubung || migrasiRef.current) return
    const kandidat = room.pemain
      .filter((p) => p.id !== room.hostId && p.terhubung)
      .sort((a, b) => a.gabungPada - b.gabungPada)[0]
    if (kandidat?.id !== pid) return
    migrasiRef.current = true
    const t = setTimeout(async () => {
      try {
        const metaTerbaru = (await get(jalur('meta'))).val()
        const pemainTerbaru = (await get(jalur('pemain'))).val() || {}
        if (metaTerbaru?.hostId === room.hostId && !pemainTerbaru[room.hostId]?.terhubung) {
          await update(jalur('meta'), { hostId: pid })
          tambahChat('hostnya cabut woi, room pindah tangan. gas lanjut aja', true)
        }
      } catch {
        return
      } finally {
        migrasiRef.current = false
      }
    }, 2000)
    return () => {
      clearTimeout(t)
      migrasiRef.current = false
    }
  }, [room?.hostId, room?.pemain])

  useEffect(() => {
    if (!sayaHost || !room) return
    if (
      (room.fase === 'gambar' || room.fase === 'pilih-kata') &&
      penggambar &&
      !penggambar.terhubung
    ) {
      akhiriGiliran('yang gambar cabut coy, gilirannya gw lewatin dah')
    } else {
      cekSemuaSudahTebak()
    }
  }, [sayaHost, room?.fase, room?.pemain])

  async function pilihKata(kata, kategori) {
    const r = roomRef.current
    await set(jalur('rahasia'), { kata, pilihan: null })
    await update(jalur('meta'), {
      fase: 'gambar',
      kategori,
      petunjuk: petunjukKata(kata, 0),
      mulaiPada: Date.now(),
      tenggat: Date.now() + (r?.waktuGambar || 80) * 1000,
    })
  }

  function kirim(pesan) {
    const r = roomRef.current
    if (pesan.jenis === 'mulai' && sayaHost) {
      const urutan = pemainTerhubung().map((p) => p.id)
      const reset = {}
      for (const p of r.pemain) reset[`pemain/${p.id}/skor`] = 0
      update(ref(db, `rooms/${kodeRef.current}`), reset).then(async () => {
        await update(jalur('meta'), {
          totalRonde: pesan.totalRonde,
          waktuGambar: pesan.waktuGambar,
          ronde: 1,
        })
        roomRef.current = {
          ...roomRef.current,
          totalRonde: pesan.totalRonde,
          waktuGambar: pesan.waktuGambar,
          ronde: 1,
        }
        mulaiGiliran(0, urutan)
      })
    } else if (pesan.jenis === 'main-lagi' && sayaHost) {
      const reset = {}
      for (const p of r.pemain) reset[`pemain/${p.id}/skor`] = 0
      update(ref(db, `rooms/${kodeRef.current}`), reset)
      update(jalur('meta'), { fase: 'lobi', ronde: 1, penggambarId: null, tenggat: null })
    } else if (pesan.jenis === 'pilih-kata' && sayaPenggambar) {
      pilihKata(pesan.kata, pesan.kategori)
    } else if (pesan.jenis === 'goresan' && sayaPenggambar) {
      push(jalur('goresan'), { ...pesan.goresan, oleh: pid, pada: Date.now() })
    } else if (pesan.jenis === 'urungkan' && sayaPenggambar) {
      get(jalur('goresan')).then((snap) => {
        const isi = snap.val() || {}
        const ubahan = {}
        for (const [kunci, g] of Object.entries(isi)) {
          if (g.id === pesan.idGoresan) ubahan[kunci] = null
        }
        if (Object.keys(ubahan).length) update(jalur('goresan'), ubahan)
      })
    } else if (pesan.jenis === 'bersihkan' && sayaPenggambar) {
      remove(jalur('goresan'))
    } else if (pesan.jenis === 'tebak') {
      push(jalur('tebakan'), { oleh: pid, teks: pesan.teks, pada: Date.now() })
    }
  }

  function posisiKanvas(e) {
    const kotak = kanvasRef.current.getBoundingClientRect()
    return [
      Math.round(((e.clientX - kotak.left) / kotak.width) * UKURAN_KANVAS.lebar),
      Math.round(((e.clientY - kotak.top) / kotak.height) * UKURAN_KANVAS.tinggi),
    ]
  }

  function mulaiGores(e) {
    if (!sayaPenggambar || room.fase !== 'gambar') return
    e.preventDefault()
    kanvasRef.current.setPointerCapture(e.pointerId)
    goresanAktifRef.current = {
      id: `${pid}-${Date.now()}`,
      warna: penghapus ? '#ffffff' : warna,
      tebal: penghapus ? tebal * 3 : tebal,
      titik: [posisiKanvas(e)],
      terkirim: 0,
    }
  }

  function lanjutGores(e) {
    const aktif = goresanAktifRef.current
    if (!aktif) return
    e.preventDefault()
    aktif.titik.push(posisiKanvas(e))
    const potongan = {
      id: aktif.id,
      warna: aktif.warna,
      tebal: aktif.tebal,
      titik: aktif.titik.slice(Math.max(0, aktif.terkirim - 1)),
    }
    aktif.terkirim = aktif.titik.length
    kirim({ jenis: 'goresan', goresan: potongan })
  }

  function selesaiGores() {
    goresanAktifRef.current = null
  }

  function urungkan() {
    const terakhir = [...goresanRef.current].reverse().find((g) => g.oleh === pid)
    if (terakhir) kirim({ jenis: 'urungkan', idGoresan: terakhir.id })
  }

  function kirimTebakan(e) {
    e.preventDefault()
    if (!tebakan.trim()) return
    bunyiKlik()
    kirim({ jenis: 'tebak', teks: tebakan })
    setTebakan('')
  }

  async function salinUndangan() {
    const tautan = `${location.origin}${location.pathname}?room=${room.kode}`
    try {
      await navigator.clipboard.writeText(tautan)
      setTersalin(true)
      setTimeout(() => setTersalin(false), 2000)
      bunyiPop(720)
    } catch {
      tambahChat(`nih linknya, kirimin ke temen lu: ${tautan}`, true)
    }
  }

  function gantiBisu() {
    const baru = !bisu
    setBisu(baru)
    aturBisu(baru)
    if (!baru) setTimeout(() => bunyiPop(660), 30)
  }

  function ketikNama(nilai) {
    setNama(nilai.slice(0, 16))
    setMalu(true)
    clearTimeout(maluTimerRef.current)
    maluTimerRef.current = setTimeout(() => setMalu(false), 900)
  }

  function acakKarakter() {
    const acakDari = (daftar) => daftar[Math.floor(Math.random() * daftar.length)].id
    setPilihan({
      bentuk: acakDari(BENTUK),
      warna: acakDari(WARNA_KARAKTER),
      aksesoris: acakDari(AKSESORI),
    })
    setAcakPutar((n) => n + 1)
    bunyiPop(880)
  }

  const sisaDetik = room?.tenggat
    ? Math.max(0, Math.ceil((room.tenggat - sekarang) / 1000))
    : null

  const tombolBisu = (
    <button type="button" className="tombol-bisu" onClick={gantiBisu} aria-label={bisu ? 'nyalain suaranya dong' : 'matiin suaranya dah'}>
      {bisu ? (
        <svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" /><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      ) : (
        <svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      )}
    </button>
  )

  if (layar === 'depan') {
    return (
      <div className="halaman depan">
        <div className="latar" aria-hidden="true">
          <div className="matahari" />
          <div className="awan awan-1" />
          <div className="awan awan-2" />
          <div className="awan awan-3" />
          <div className="lantai-catur" />
        </div>
        {tombolBisu}
        <StikerGeser className="stiker-bintang" nada={760} anak={<IkonBintang />} />
        <StikerGeser className="stiker-pensil" nada={540} anak={<IkonPensil />} />
        <StikerGeser
          className="stiker-ucapan"
          nada={640}
          anak={<span>woi jangan ngintip jawaban!</span>}
        />

        <main className="panggung">
          <section className="sisi-scene">
            <Logo />
            <p className="tagline">
              satu orang gambar, sisanya nebak.
              <br />
              gambar lu jelek? biarin aja, yang penting pede.
            </p>
            <div className="tempat-maskot">
              <Maskot semangat={semangat} malu={malu} />
              <div className="teman-nongkrong" aria-hidden="true">
                <Karakter kode="kucing:pink:pita" className="teman teman-1" />
                <Karakter kode="kodok:mint:polos" senang className="teman teman-2" />
                <Karakter kode="gurita:ungu:bintang" className="teman teman-3" />
              </div>
            </div>
            <div className="cara-main">
              <div className="kartu-cara cara-1">
                <span className="nomor-cara">1</span>
                <Karakter kode="ayam:kuning:topi" className="mini-cara" />
                <p>satu orang gambar kata rahasia. nulis huruf? curang itu namanya coy.</p>
              </div>
              <div className="kartu-cara cara-2">
                <span className="nomor-cara">2</span>
                <Karakter kode="kelinci:biru:kacamata" className="mini-cara" />
                <p>yang lain nebak di chat. makin cepet lu nebak, makin gede poinnya.</p>
              </div>
              <div className="kartu-cara cara-3">
                <span className="nomor-cara">3</span>
                <Karakter kode="beruang:peach:daun" senang className="mini-cara" />
                <p>giliran gambarnya muter terus. skor paling tinggi naik podium, gas.</p>
              </div>
            </div>
            <p className="petunjuk-stiker">psst... stiker bintang sama pensilnya bisa lu geser-geser, pencet juga bunyi tuh</p>
          </section>

          <section className="mesin-masuk">
            <div className="selotip selotip-kiri" aria-hidden="true" />
            <div className="selotip selotip-kanan" aria-hidden="true" />
            <h1 className="judul-masuk">woi, nama lu siapa</h1>

            <label className="label" htmlFor="isian-nama">nama lu</label>
            <input
              id="isian-nama"
              className="isian"
              value={nama}
              onChange={(e) => ketikNama(e.target.value)}
              placeholder="tulis nama lu di sini coy"
              maxLength={16}
            />

            <div className="label baris-label">
              <span>karakter lu: <strong>{namaBentuk(pilihan.bentuk)}</strong></span>
              <button type="button" className="tombol-acak" onClick={acakKarakter}>
                <svg key={acakPutar} className="dadu" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="#fff" stroke="#2b2340" strokeWidth="2.4" /><circle cx="8" cy="8" r="2.1" fill="#2b2340" /><circle cx="16" cy="8" r="2.1" fill="#2b2340" /><circle cx="12" cy="12" r="2.1" fill="#e63946" /><circle cx="8" cy="16" r="2.1" fill="#2b2340" /><circle cx="16" cy="16" r="2.1" fill="#2b2340" /></svg> acak aja
              </button>
            </div>
            <div className="panggung-karakter">
              <Karakter pilihan={pilihan} senang={semangat} className="karakter-besar" />
              <div className="pilihan-bentuk">
                {BENTUK.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={b.nama}
                    title={b.nama}
                    className={pilihan.bentuk === b.id ? 'kotak-bentuk terpilih' : 'kotak-bentuk'}
                    onClick={() => {
                      setPilihan({ ...pilihan, bentuk: b.id })
                      bunyiPop(500)
                    }}
                  >
                    <Karakter pilihan={{ ...pilihan, bentuk: b.id }} />
                  </button>
                ))}
              </div>
            </div>
            <div className="baris-atur">
              <div className="pilihan-warna-karakter">
                {WARNA_KARAKTER.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    aria-label={`warna karakter lu ${w.id}`}
                    className={pilihan.warna === w.id ? 'bulat-warna terpilih' : 'bulat-warna'}
                    style={{ background: w.badan }}
                    onClick={() => {
                      setPilihan({ ...pilihan, warna: w.id })
                      bunyiPop(600)
                    }}
                  />
                ))}
              </div>
              <div className="pilihan-aksesoris">
                {AKSESORI.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className={pilihan.aksesoris === a.id ? 'chip terpilih' : 'chip'}
                    onClick={() => {
                      setPilihan({ ...pilihan, aksesoris: a.id })
                      bunyiPop(700)
                    }}
                  >
                    {a.nama}
                  </button>
                ))}
              </div>
            </div>

            <button
              className="tombol-3d utama"
              onClick={buatRoom}
              disabled={sibuk || !uid}
              onMouseEnter={() => setSemangat(true)}
              onMouseLeave={() => setSemangat(false)}
            >
              {!uid ? 'sabar coy lagi nyambung...' : sibuk ? 'bentar bentar...' : 'gas buat room'}
            </button>

            <div className="pemisah"><span>udah dikasih kode sama temen lu?</span></div>
            <div className="baris-gabung">
              <input
                className="isian kode"
                value={kodeInput}
                onChange={(e) => setKodeInput(e.target.value.toUpperCase().slice(0, 5))}
                placeholder="KODE LU"
                maxLength={5}
                aria-label="kode roomnya"
              />
              <button className="tombol-3d kedua" onClick={gabungRoom} disabled={sibuk || !uid}>
                {!uid ? 'nyambung...' : 'gas masuk'}
              </button>
            </div>
            {!configSiap && <p className="galat">gamenya lagi gw siapin coy, bentar lagi bisa main dah.</p>}
            {galat && <p className="galat">{galat}</p>}
          </section>
        </main>
        <p className="kaki">dibikin buat main bareng temen kos lu, temen kelas lu, atau grup yang isinya itu-itu aja</p>
      </div>
    )
  }

  if (!room) {
    return (
      <div className="halaman tengah">
        <div className="latar" aria-hidden="true"><div className="lantai-catur" /></div>
        <Maskot semangat className="maskot-tunggu" />
        <p>lagi nyambung ke room coy... jangan lu tutup dulu tabnya.</p>
      </div>
    )
  }

  const pemainUrut = urutkanSkor(room.pemain)
  const jumlahTerhubung = room.pemain.filter((p) => p.terhubung).length

  return (
    <div className="halaman ruang">
      <div className="latar" aria-hidden="true">
        <div className="matahari kecil" />
        <div className="awan awan-1" />
        <div className="lantai-catur" />
      </div>
      <Ledakan pemicu={ledakan} />
      <header className="kepala-ruang">
        <Logo kecil />
        <div className="info-room">
          <span className="chip-room">room lu <strong>{room.kode}</strong></span>
          <button className="tombol-3d mini biru" onClick={salinUndangan}>
            {tersalin ? 'dah kesalin coy!' : 'salin linknya'}
          </button>
          {tombolBisu}
          <button className="tombol-3d mini merah" onClick={keluarRoom}>cabut</button>
        </div>
      </header>

      <main className="arena">
        <section className="papan">
          <div className="bilah-status">
            <div className="status-teks">
              {room.fase === 'lobi' && <span>lagi nongkrong di lobi nih, nunggu yang lain masuk...</span>}
              {room.fase === 'pilih-kata' && (
                <span>
                  {sayaPenggambar
                    ? 'pilih kata yang paling bisa lu gambar coy!'
                    : `${penggambar?.nama} lagi mikir mau gambar apa tuh...`}
                </span>
              )}
              {room.fase === 'gambar' && (
                sayaPenggambar ? (
                  <span className="kata-gambar">gambar ini coy: <strong>{rahasia?.kata || '…'}</strong></span>
                ) : (
                  <span className="petunjuk-huruf">
                    {(room.petunjuk || '').split('').map((h, i) => (
                      <span key={i} className={h === ' ' ? 'kotak-huruf spasi' : h === '_' ? 'kotak-huruf' : 'kotak-huruf terbuka'}>
                        {h === '_' || h === ' ' ? '' : h}
                      </span>
                    ))}
                    {room.kategori && <small className="kategori-kata">{room.kategori}</small>}
                  </span>
                )
              )}
              {room.fase === 'akhir-giliran' && <span>katanya tadi tuh: <strong>{room.kataAkhir || '—'}</strong></span>}
              {room.fase === 'podium' && <span>dah kelar! ini dia jagoannya:</span>}
            </div>
            {sisaDetik !== null && room.fase !== 'lobi' && room.fase !== 'podium' && (
              <span className={sisaDetik <= 10 ? 'timer mepet' : 'timer'}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2.6" /><path d="M12 9v4l3 2M9 2.5h6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
                {sisaDetik}
              </span>
            )}
          </div>
          <div className="info-ronde">
            <span className="chip-ronde">ronde {room.ronde} / {room.totalRonde}</span>
            {penggambar && room.fase !== 'lobi' && room.fase !== 'podium' && (
              <span className="chip-ronde chip-gambar">
                <Karakter kode={penggambar.avatar} className="mini-chip" />
                yang gambar: {penggambar.nama} coy
              </span>
            )}
          </div>

          {room.fase === 'lobi' && (
            <div className="panel-lobi">
              <p className="ajakan-lobi">kasih kode ini ke temen lu coy:</p>
              <div className="kode-ubin" aria-label={`kode room lu ${room.kode}`}>
                {[...room.kode].map((h, i) => (
                  <span key={i} style={{ '--miring': `${[-4, 3, -2, 4, -3][i]}deg`, background: ['#ffd6e0', '#fff3bf', '#d3f9d8', '#d0ebff', '#e5dbff'][i] }}>
                    {h}
                  </span>
                ))}
              </div>
              <div className="barisan-pemain-lobi">
                {room.pemain.filter((p) => p.terhubung).map((p) => (
                  <figure key={p.id} className="pemain-nongkrong">
                    <Karakter kode={p.avatar} senang={p.id === pid} />
                    <figcaption>{p.nama}{p.id === room.hostId ? ' · hostnya' : ''}</figcaption>
                  </figure>
                ))}
                {jumlahTerhubung < 2 && (
                  <figure className="pemain-nongkrong kosong">
                    <div className="siluet-tanya">?</div>
                    <figcaption>temen lu di sini</figcaption>
                  </figure>
                )}
              </div>
              {sayaHost ? (
                <>
                  <div className="pengaturan">
                    <div className="grup-atur">
                      <span>mau berapa ronde?</span>
                      <div className="segmen">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={room.totalRonde === n ? 'terpilih' : ''}
                            onClick={() => {
                              update(jalur('meta'), { totalRonde: n })
                              bunyiPop(520 + n * 40)
                            }}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grup-atur">
                      <span>waktu gambarnya</span>
                      <div className="segmen">
                        {[45, 60, 80, 100, 120].map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={room.waktuGambar === n ? 'terpilih' : ''}
                            onClick={() => {
                              update(jalur('meta'), { waktuGambar: n })
                              bunyiPop(520 + n)
                            }}
                          >
                            {n}s
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button
                    className="tombol-3d utama tombol-mulai"
                    disabled={jumlahTerhubung < 2}
                    onClick={() => {
                      bunyiPop(880)
                      kirim({ jenis: 'mulai', totalRonde: room.totalRonde, waktuGambar: room.waktuGambar })
                    }}
                  >
                    {jumlahTerhubung < 2 ? 'nunggu minimal 2 pemain coy...' : 'gas mulai main!'}
                  </button>
                </>
              ) : (
                <p className="nunggu-host">nunggu {room.pemain.find((p) => p.id === room.hostId)?.nama || 'hostnya'} pencet tombol mulai coy...</p>
              )}
            </div>
          )}

          {room.fase === 'pilih-kata' && sayaPenggambar && rahasia?.pilihan && (
            <div className="panel-pilih">
              {rahasia.pilihan.map((p, i) => (
                <button
                  key={p.kata}
                  className={`kartu-kata kata-${i + 1}`}
                  onClick={() => {
                    bunyiPop(660 + i * 110)
                    kirim({ jenis: 'pilih-kata', kata: p.kata, kategori: p.kategori })
                  }}
                >
                  <strong>{p.kata}</strong>
                  <small>{p.kategori}</small>
                </button>
              ))}
            </div>
          )}
          {room.fase === 'pilih-kata' && !sayaPenggambar && (
            <div className="panel-nunggu-kata">
              <Karakter kode={penggambar?.avatar} className="karakter-nunggu" />
              <p>{penggambar?.nama} lagi milih kata coy...<br />siapin tebakan paling ngawur lu dah.</p>
            </div>
          )}

          {room.fase === 'podium' ? (
            <div className="panel-podium">
              <div className="podium">
                {[pemainUrut[1], pemainUrut[0], pemainUrut[2]].map((p, urut) => {
                  if (!p) return <div key={urut} className="tempat-podium kosong" />
                  const peringkat = urut === 1 ? 1 : urut === 0 ? 2 : 3
                  return (
                    <div key={p.id} className={`tempat-podium peringkat-${peringkat}`}>
                      {peringkat === 1 && <IkonMahkota className="mahkota-juara" />}
                      <Karakter kode={p.avatar} senang={peringkat === 1} className="karakter-podium" />
                      <div className="nama-juara">{p.nama}</div>
                      <div className="skor-juara">{p.skor} poin coy</div>
                      <div className="balok-podium">{peringkat}</div>
                    </div>
                  )
                })}
              </div>
              {pemainUrut.length > 3 && (
                <ol className="sisa-peringkat">
                  {pemainUrut.slice(3).map((p, i) => (
                    <li key={p.id}>
                      <span>{i + 4}. {p.nama}</span>
                      <strong>{p.skor} poin coy</strong>
                    </li>
                  ))}
                </ol>
              )}
              {sayaHost ? (
                <button className="tombol-3d utama tombol-mulai" onClick={() => kirim({ jenis: 'main-lagi' })}>
                  main lagi dong, belum puas gw
                </button>
              ) : (
                <p className="nunggu-host">nunggu hostnya ngajak main lagi coy...</p>
              )}
            </div>
          ) : room.fase !== 'lobi' && (
            <>
              <div className="bingkai-tv">
                <div className="antena" aria-hidden="true"><span /><span /></div>
                <div className="lembar">
                  <canvas
                    ref={kanvasRef}
                    width={UKURAN_KANVAS.lebar}
                    height={UKURAN_KANVAS.tinggi}
                    className={sayaPenggambar && room.fase === 'gambar' ? 'kanvas aktif' : 'kanvas'}
                    onPointerDown={mulaiGores}
                    onPointerMove={lanjutGores}
                    onPointerUp={selesaiGores}
                    onPointerCancel={selesaiGores}
                  />
                  {room.fase === 'akhir-giliran' && (
                    <div className="lapisan-akhir">
                      <p>katanya tadi tuh:</p>
                      <h2>{room.kataAkhir || '—'}</h2>
                      <ul>
                        {pemainUrut.map((p) => (
                          <li key={p.id}>
                            <Karakter kode={p.avatar} className="mini-chip" />
                            {p.nama} — {p.skor} poin coy
                            {p.skorGiliran > 0 && <em> (+{p.skorGiliran})</em>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
              {sayaPenggambar && room.fase === 'gambar' && (
                <div className="alat-gambar">
                  <div className="palet">
                    {WARNA.map((w) => (
                      <button
                        key={w}
                        type="button"
                        aria-label={`warna buat gambar lu ${w}`}
                        className={!penghapus && warna === w ? 'crayon terpilih' : 'crayon'}
                        style={{ background: w }}
                        onClick={() => {
                          setWarna(w)
                          setpenghapus(false)
                          bunyiPop(480)
                        }}
                      />
                    ))}
                  </div>
                  <div className="alat-lain">
                    {[4, 7, 12, 20].map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-label={`tebal garis lu ${t}`}
                        className={tebal === t ? 'tombol-3d mini terpilih' : 'tombol-3d mini'}
                        onClick={() => setTebal(t)}
                      >
                        <span className="contoh-tebal" style={{ height: Math.max(3, t / 2) }} />
                      </button>
                    ))}
                    <button
                      type="button"
                      className={penghapus ? 'tombol-3d mini terpilih' : 'tombol-3d mini'}
                      onClick={() => setpenghapus(!penghapus)}
                    >
                      penghapus
                    </button>
                    <button type="button" className="tombol-3d mini" onClick={urungkan}>
                      urungkan dah
                    </button>
                    <button
                      type="button"
                      className="tombol-3d mini merah"
                      onClick={() => kirim({ jenis: 'bersihkan' })}
                    >
                      bersihin aja
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <aside className="samping">
          <div className="daftar-pemain">
            <h3>yang main nih</h3>
            {pemainUrut.map((p) => (
              <div
                key={p.id}
                className={`baris-pemain ${p.id === room.penggambarId && room.fase !== 'lobi' ? 'menggambar' : ''} ${!p.terhubung ? 'putus' : ''}`}
              >
                <Karakter kode={p.avatar} senang={p.sudahTebak && room.fase === 'gambar'} className="wajah-kecil" />
                <span className="nama-pemain">
                  {p.nama}
                  {p.id === pid && ' (lu)'}
                  {p.id === room.hostId && <span className="lencana host">HOST</span>}
                  {p.sudahTebak && room.fase === 'gambar' && <span className="lencana benar">BENER!</span>}
                  {!p.terhubung && ' (cabut)'}
                </span>
                <strong className="skor-pemain">{p.skor}</strong>
              </div>
            ))}
          </div>
          <div className="kotak-chat">
            <h3>tebakan &amp; obrolan lu pada</h3>
            <div className="isi-chat" ref={chatRef}>
              {room.chat.map((c, i) => (
                <p key={`${c.pada}-${i}`} className={c.sistem ? 'chat sistem' : 'chat'}>
                  {c.dari && <strong>{c.dari}: </strong>}
                  {c.teks}
                </p>
              ))}
            </div>
            <form className="baris-tebak" onSubmit={kirimTebakan}>
              <input
                className="isian"
                value={tebakan}
                onChange={(e) => setTebakan(e.target.value.slice(0, 80))}
                placeholder={
                  sayaPenggambar && room.fase === 'gambar'
                    ? 'lu yang gambar coy, jangan bocorin dah'
                    : saya?.sudahTebak && room.fase === 'gambar'
                      ? 'dah bener lu! ngobrol santai aja dah'
                      : 'tebak di sini coy...'
                }
                maxLength={80}
              />
              <button className="tombol-3d kedua tombol-kirim" type="submit">kirim</button>
            </form>
          </div>
          {galat && <p className="galat">{galat}</p>}
        </aside>
      </main>
    </div>
  )
}
