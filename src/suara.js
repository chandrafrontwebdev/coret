let ctx = null
let bisu = localStorage.getItem('gambaryuk-bisu') === '1'

export function lagiBisu() {
  return bisu
}

export function aturBisu(nilai) {
  bisu = nilai
  localStorage.setItem('gambaryuk-bisu', nilai ? '1' : '0')
}

function konteks() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function nada(frekuensi, mulai, durasi, volume = 0.1, jenis = 'sine') {
  const c = konteks()
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = jenis
  osc.frequency.setValueAtTime(frekuensi, c.currentTime + mulai)
  gain.gain.setValueAtTime(volume, c.currentTime + mulai)
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + mulai + durasi)
  osc.connect(gain).connect(c.destination)
  osc.start(c.currentTime + mulai)
  osc.stop(c.currentTime + mulai + durasi + 0.05)
}

export function bunyiPop(tinggi = 520) {
  if (bisu) return
  try {
    const c = konteks()
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(tinggi, c.currentTime)
    osc.frequency.exponentialRampToValueAtTime(tinggi * 1.9, c.currentTime + 0.09)
    gain.gain.setValueAtTime(0.14, c.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.13)
    osc.connect(gain).connect(c.destination)
    osc.start()
    osc.stop(c.currentTime + 0.16)
  } catch {
    return
  }
}

export function bunyiKlik() {
  bunyiPop(380)
}

export function bunyiBenar() {
  if (bisu) return
  try {
    ;[659, 880, 1175].forEach((f, i) => nada(f, i * 0.09, 0.28, 0.11, 'triangle'))
  } catch {
    return
  }
}

export function bunyiFanfare() {
  if (bisu) return
  try {
    ;[523, 659, 784, 1047, 784, 1047].forEach((f, i) => nada(f, i * 0.13, 0.34, 0.1, 'triangle'))
  } catch {
    return
  }
}
