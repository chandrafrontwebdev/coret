import { useEffect, useRef, useState } from 'react'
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

const AVATAR = ['🦊', '🐸', '🐼', '🦁', '🐙', '🦄', '🐯', '🐨', '🦉', '🐷', '🤖', '👽']
const WARNA = [
  '#22223b', '#e63946', '#f4845f', '#f2cc8f', '#e9c46a', '#7fb069',
  '#2a9d8f', '#4361ee', '#7209b7', '#ef476f', '#8d6e63', '#ffffff',
]
const UKURAN_KANVAS = { lebar: 1000, tinggi: 750 }

function bunyiBenar() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[660, 880].forEach((nada, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = nada
      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.12)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.25)
      osc.connect(gain).connect(ctx.destination)
      osc.start(ctx.currentTime + i * 0.12)
      osc.stop(ctx.currentTime + i * 0.12 + 0.3)
    })
  } catch {
    return
  }
}

export default function App() {
  const [uid, setUid] = useState(null)
  const [nama, setNama] = useState(localStorage.getItem('coret-nama') || '')
  const [avatar, setAvatar] = useState(localStorage.getItem('coret-avatar') || AVATAR[0])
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
  const [penghapus, setPenghapus] = useState(false)
  const [sekarang, setSekarang] = useState(Date.now())
  const [versiGoresan, setVersiGoresan] = useState(0)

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

  const pid = uid
  const saya = room?.pemain.find((p) => p.id === pid)
  const sayaHost = room?.hostId === pid
  const sayaPenggambar = room?.penggambarId === pid
  const penggambar = room?.pemain.find((p) => p.id === room.penggambarId)

  useEffect(() => {
    if (!configSiap) return
    const lepas = onAuthStateChanged(auth, (pengguna) => {
      if (pengguna) setUid(pengguna.uid)
      else signInAnonymously(auth).catch(() => setGalat('Gagal masuk, coba muat ulang.'))
    })
    return lepas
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
      ctx.globalAlpha = g.warna === '#ffffff' ? 1 : 0.92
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
      onValue(
        jalur('rahasia'),
        (snap) => {
          rahasiaRef.current = snap.val()
          setRahasia(snap.val())
        },
        () => {
          rahasiaRef.current = null
          setRahasia(null)
        },
      ),
    )
  }

  async function masukRoom(kode, sebagaiHost) {
    kodeRef.current = kode
    const sayaRef = jalur(`pemain/${pid}`)
    const lama = (await get(sayaRef)).val()
    await set(sayaRef, {
      nama: nama.trim(),
      avatar,
      skor: lama?.skor || 0,
      skorGiliran: lama?.skorGiliran || 0,
      sudahTebak: lama?.sudahTebak || false,
      terhubung: true,
      gabungPada: lama?.gabungPada || Date.now(),
    })
    onDisconnect(sayaRef).update({ terhubung: false })
    dengarkanRoom(kode)
    if (!sebagaiHost && !lama) {
      tambahChat(`${avatar} ${nama.trim()} masuk room.`, true)
    }
    history.replaceState(null, '', `?room=${kode}`)
    setLayar('room')
  }

  async function buatRoom() {
    if (!nama.trim()) return setGalat('Isi nama dulu ya.')
    if (!uid) return setGalat('Sebentar, lagi nyambung…')
    setSibuk(true)
    setGalat('')
    localStorage.setItem('coret-nama', nama.trim())
    localStorage.setItem('coret-avatar', avatar)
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
        tambahChat('Room dibuat. Ajak temanmu pakai kodenya!', true)
        setSibuk(false)
        return
      }
      setGalat('Gagal bikin room, coba lagi sebentar.')
    } catch {
      setGalat('Gagal bikin room, coba lagi sebentar.')
    }
    setSibuk(false)
  }

  async function gabungRoom() {
    const kode = kodeInput.trim().toUpperCase()
    if (!nama.trim()) return setGalat('Isi nama dulu ya.')
    if (kode.length < 4) return setGalat('Kode room-nya belum lengkap.')
    if (!uid) return setGalat('Sebentar, lagi nyambung…')
    setSibuk(true)
    setGalat('')
    localStorage.setItem('coret-nama', nama.trim())
    localStorage.setItem('coret-avatar', avatar)
    try {
      kodeRef.current = kode
      const ada = (await get(jalur('meta'))).exists()
      if (!ada) {
        setGalat('Room nggak ketemu. Cek lagi kodenya ya.')
      } else {
        await masukRoom(kode, false)
      }
    } catch {
      setGalat('Gagal gabung room, coba lagi sebentar.')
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
    setRoom(null)
    setRahasia(null)
    setLayar('depan')
    history.replaceState(null, '', location.pathname)
  }

  function pemainTerhubung() {
    return (roomRef.current?.pemain || []).filter((p) => p.terhubung)
  }

  async function mulaiGiliran(indeksUrutan, urutanAwal) {
    const r = roomRef.current
    const urutan = (urutanAwal || r.urutan || []).filter((id) =>
      r.pemain.some((p) => p.id === id && p.terhubung),
    )
    if (urutan.length < 2) {
      await update(jalur('meta'), { fase: 'lobi', tenggat: null })
      tambahChat('Pemainnya kurang, balik ke lobi dulu ya.', true)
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
    tambahChat(`Giliran ${namaPenggambar} menggambar!`, true)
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
        tambahChat('Permainan selesai!', true)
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
      akhiriGiliran('Semua berhasil nebak. Mantap!')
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
      tambahChat(`${pengirim.nama} nebak bener! +${poin} poin 🎉`, true)
      setTimeout(cekSemuaSudahTebak, 400)
      return
    }
    const bocor =
      r.fase === 'gambar' && kata && rapikanTebakan(teks).includes(rapikanTebakan(kata))
    tambahChat(bocor ? '🤫 (disensor, jangan bocorin jawaban)' : teks, false, pengirim.nama)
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
      if (r.fase === 'pilih-kata' && rahasiaRef.current?.pilihan?.length) {
        const p = rahasiaRef.current.pilihan[0]
        pilihKata(p.kata, p.kategori)
      } else if (r.fase === 'gambar') {
        akhiriGiliran('Waktunya habis!')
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
          tambahChat('Host keluar, room pindah ke host baru. Lanjut!', true)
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
      akhiriGiliran('Penggambarnya keluar, giliran dilewati.')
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
    kirim({ jenis: 'tebak', teks: tebakan })
    setTebakan('')
  }

  async function salinUndangan() {
    const tautan = `${location.origin}${location.pathname}?room=${room.kode}`
    try {
      await navigator.clipboard.writeText(tautan)
      tambahChat('Link undangan disalin. Kirim ke temanmu!', true)
    } catch {
      tambahChat(`Link undangan: ${tautan}`, true)
    }
  }

  const sisaDetik = room?.tenggat
    ? Math.max(0, Math.ceil((room.tenggat - sekarang) / 1000))
    : null
  const kataTampil =
    room?.fase === 'gambar'
      ? sayaPenggambar
        ? rahasia?.kata
        : room.petunjuk
      : null

  if (layar === 'depan') {
    return (
      <div className="halaman">
        <header className="kepala">
          <div className="logo">CORET!</div>
          <p className="tagline">Gambar, tebak, ketawa bareng teman.</p>
        </header>
        <main className="kartu-depan">
          <label className="label">Namamu siapa?</label>
          <input
            className="isian"
            value={nama}
            onChange={(e) => setNama(e.target.value.slice(0, 16))}
            placeholder="misal: Chano"
            maxLength={16}
          />
          <label className="label">Pilih avatar</label>
          <div className="pilihan-avatar">
            {AVATAR.map((a) => (
              <button
                key={a}
                type="button"
                className={a === avatar ? 'avatar terpilih' : 'avatar'}
                onClick={() => setAvatar(a)}
              >
                {a}
              </button>
            ))}
          </div>
          <button className="tombol utama" onClick={buatRoom} disabled={sibuk}>
            {sibuk ? 'Sebentar…' : '✏️ Buat Room'}
          </button>
          <div className="pemisah">atau gabung room teman</div>
          <div className="baris-gabung">
            <input
              className="isian kode"
              value={kodeInput}
              onChange={(e) => setKodeInput(e.target.value.toUpperCase().slice(0, 5))}
              placeholder="KODE"
              maxLength={5}
            />
            <button className="tombol kedua" onClick={gabungRoom} disabled={sibuk}>
              Gabung
            </button>
          </div>
          {!configSiap && <p className="galat">Gamenya lagi disiapkan, sebentar lagi bisa main.</p>}
          {galat && <p className="galat">{galat}</p>}
          <div className="cara-main">
            <h2>Cara main</h2>
            <ol>
              <li>Satu orang menggambar kata rahasia, tanpa tulisan huruf ya.</li>
              <li>Yang lain nebak lewat chat. Makin cepat, makin gede poinnya.</li>
              <li>Giliran menggambar muter sampai ronde selesai. Skor tertinggi jadi juara!</li>
            </ol>
          </div>
        </main>
      </div>
    )
  }

  if (!room) return <div className="halaman tengah">Nyambung ke room…</div>

  const pemainUrut = urutkanSkor(room.pemain)

  return (
    <div className="halaman">
      <header className="kepala ringkas">
        <div className="logo kecil">CORET!</div>
        <div className="info-room">
          Room <strong>{room.kode}</strong>
          <button className="tombol mini" onClick={salinUndangan}>Salin link</button>
          <button className="tombol mini merah" onClick={keluarRoom}>Keluar</button>
        </div>
      </header>

      <main className="arena">
        <section className="papan">
          <div className="bilah-status">
            {room.fase === 'lobi' && <span>Di lobi, nunggu pemain…</span>}
            {room.fase === 'pilih-kata' && (
              <span>
                {sayaPenggambar
                  ? 'Pilih kata yang mau kamu gambar!'
                  : `${penggambar?.nama} lagi milih kata…`}
              </span>
            )}
            {room.fase === 'gambar' && (
              <span className="kata-rahasia">
                {sayaPenggambar ? `Gambar: ${rahasia?.kata || ""}` : kataTampil}
                {!sayaPenggambar && room.kategori && <small> ({room.kategori})</small>}
              </span>
            )}
            {room.fase === 'akhir-giliran' && <span>Katanya: {room.kataAkhir || '—'}</span>}
            {room.fase === 'podium' && <span>Permainan selesai!</span>}
            {sisaDetik !== null && room.fase !== 'lobi' && (
              <span className={sisaDetik <= 10 ? 'timer mepet' : 'timer'}>⏱ {sisaDetik}</span>
            )}
          </div>
          <div className="info-ronde">
            Ronde {room.ronde} dari {room.totalRonde}
            {penggambar && room.fase !== 'lobi' && room.fase !== 'podium' && (
              <> · yang gambar: {penggambar.avatar} {penggambar.nama}</>
            )}
          </div>

          {room.fase === 'lobi' && (
            <div className="panel-lobi">
              <p className="kode-besar">{room.kode}</p>
              <p>Kasih kode ini ke temanmu, atau salin link undangannya.</p>
              {sayaHost ? (
                <>
                  <div className="pengaturan">
                    <label>
                      Ronde
                      <select
                        value={room.totalRonde}
                        onChange={(e) =>
                          update(jalur('meta'), { totalRonde: Number(e.target.value) })
                        }
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Waktu gambar
                      <select
                        value={room.waktuGambar}
                        onChange={(e) =>
                          update(jalur('meta'), { waktuGambar: Number(e.target.value) })
                        }
                      >
                        {[45, 60, 80, 100, 120].map((n) => (
                          <option key={n} value={n}>{n} detik</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <button
                    className="tombol utama"
                    disabled={room.pemain.filter((p) => p.terhubung).length < 2}
                    onClick={() =>
                      kirim({
                        jenis: 'mulai',
                        totalRonde: room.totalRonde,
                        waktuGambar: room.waktuGambar,
                      })
                    }
                  >
                    {room.pemain.filter((p) => p.terhubung).length < 2
                      ? 'Nunggu minimal 2 pemain…'
                      : '▶ Mulai main!'}
                  </button>
                </>
              ) : (
                <p>Nunggu host mulaiin permainan…</p>
              )}
            </div>
          )}

          {room.fase === 'pilih-kata' && sayaPenggambar && rahasia?.pilihan && (
            <div className="panel-pilih">
              {rahasia.pilihan.map((p) => (
                <button
                  key={p.kata}
                  className="kartu-kata"
                  onClick={() => kirim({ jenis: 'pilih-kata', kata: p.kata, kategori: p.kategori })}
                >
                  <strong>{p.kata}</strong>
                  <small>{p.kategori}</small>
                </button>
              ))}
            </div>
          )}

          {room.fase === 'podium' ? (
            <div className="panel-podium">
              <div className="podium">
                {pemainUrut.slice(0, 3).map((p, i) => (
                  <div key={p.id} className={`juara juara-${i + 1}`}>
                    <div className="medali">{['🥇', '🥈', '🥉'][i]}</div>
                    <div className="wajah">{p.avatar}</div>
                    <div>{p.nama}</div>
                    <strong>{p.skor} poin</strong>
                  </div>
                ))}
              </div>
              {sayaHost && (
                <button className="tombol utama" onClick={() => kirim({ jenis: 'main-lagi' })}>
                  Main lagi
                </button>
              )}
            </div>
          ) : (
            <>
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
                    <p>Katanya tadi:</p>
                    <h2>{room.kataAkhir || '—'}</h2>
                    <ul>
                      {pemainUrut.map((p) => (
                        <li key={p.id}>
                          {p.avatar} {p.nama} — {p.skor} poin
                          {p.skorGiliran > 0 && <em> (+{p.skorGiliran})</em>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              {sayaPenggambar && room.fase === 'gambar' && (
                <div className="alat-gambar">
                  <div className="palet">
                    {WARNA.map((w) => (
                      <button
                        key={w}
                        type="button"
                        aria-label={`warna ${w}`}
                        className={!penghapus && warna === w ? 'crayon terpilih' : 'crayon'}
                        style={{ background: w }}
                        onClick={() => {
                          setWarna(w)
                          setPenghapus(false)
                        }}
                      />
                    ))}
                  </div>
                  <div className="alat-lain">
                    {[4, 7, 12, 20].map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={tebal === t ? 'tombol mini terpilih' : 'tombol mini'}
                        onClick={() => setTebal(t)}
                      >
                        <span className="contoh-tebal" style={{ height: t / 2 }} />
                      </button>
                    ))}
                    <button
                      type="button"
                      className={penghapus ? 'tombol mini terpilih' : 'tombol mini'}
                      onClick={() => setPenghapus(!penghapus)}
                    >
                      Penghapus
                    </button>
                    <button type="button" className="tombol mini" onClick={urungkan}>
                      Urungkan
                    </button>
                    <button
                      type="button"
                      className="tombol mini merah"
                      onClick={() => kirim({ jenis: 'bersihkan' })}
                    >
                      Bersihkan
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <aside className="samping">
          <div className="daftar-pemain">
            <h3>Pemain</h3>
            {pemainUrut.map((p) => (
              <div
                key={p.id}
                className={`baris-pemain ${p.id === room.penggambarId ? 'menggambar' : ''} ${!p.terhubung ? 'putus' : ''}`}
              >
                <span className="wajah-kecil">{p.avatar}</span>
                <span className="nama-pemain">
                  {p.nama}
                  {p.id === pid && ' (kamu)'}
                  {p.id === room.hostId && ' 👑'}
                  {p.sudahTebak && room.fase === 'gambar' && ' ✅'}
                  {!p.terhubung && ' (keluar)'}
                </span>
                <strong>{p.skor}</strong>
              </div>
            ))}
          </div>
          <div className="kotak-chat">
            <div className="isi-chat" ref={chatRef}>
              {room.chat.map((c, i) => (
                <p key={i} className={c.sistem ? 'chat sistem' : 'chat'}>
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
                  sayaPenggambar
                    ? 'Kamu yang gambar, jangan bocorin ya'
                    : saya?.sudahTebak
                      ? 'Udah bener! Ngobrol aja di sini'
                      : 'Tebak di sini…'
                }
                maxLength={80}
              />
              <button className="tombol kedua" type="submit">Kirim</button>
            </form>
          </div>
          {galat && <p className="galat">{galat}</p>}
        </aside>
      </main>
    </div>
  )
}
