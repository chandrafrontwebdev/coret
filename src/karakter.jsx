import { useEffect, useRef } from 'react'
import { bacaAvatar, warnaDari } from './avatar.js'

const TINTA = '#2b2340'

function Telinga({ bentuk, warna }) {
  if (bentuk === 'kucing') {
    return (
      <g fill={warna.badan} stroke={TINTA} strokeWidth="4" strokeLinejoin="round">
        <path d="M28 42 L24 14 L52 28 Z" />
        <path d="M92 42 L96 14 L68 28 Z" />
        <path d="M32 34 L30 22 L44 29 Z" fill={warna.gelap} stroke="none" />
        <path d="M88 34 L90 22 L76 29 Z" fill={warna.gelap} stroke="none" />
      </g>
    )
  }
  if (bentuk === 'kelinci') {
    return (
      <g fill={warna.badan} stroke={TINTA} strokeWidth="4">
        <ellipse cx="40" cy="20" rx="11" ry="24" transform="rotate(-12 40 20)" />
        <ellipse cx="80" cy="20" rx="11" ry="24" transform="rotate(12 80 20)" />
        <ellipse cx="40" cy="22" rx="5" ry="15" fill="#ff9ebb" stroke="none" transform="rotate(-12 40 22)" />
        <ellipse cx="80" cy="22" rx="5" ry="15" fill="#ff9ebb" stroke="none" transform="rotate(12 80 22)" />
      </g>
    )
  }
  if (bentuk === 'beruang') {
    return (
      <g fill={warna.badan} stroke={TINTA} strokeWidth="4">
        <circle cx="30" cy="34" r="15" />
        <circle cx="90" cy="34" r="15" />
        <circle cx="30" cy="34" r="7" fill={warna.perut} stroke="none" />
        <circle cx="90" cy="34" r="7" fill={warna.perut} stroke="none" />
      </g>
    )
  }
  if (bentuk === 'kodok') {
    return (
      <g fill={warna.badan} stroke={TINTA} strokeWidth="4">
        <circle cx="36" cy="30" r="15" />
        <circle cx="84" cy="30" r="15" />
      </g>
    )
  }
  if (bentuk === 'ayam') {
    return (
      <g fill="#ff6b6b" stroke={TINTA} strokeWidth="3.5" strokeLinejoin="round">
        <path d="M48 26 q-4 -16 8 -18 q2 8 6 10 q8 -8 12 0 q-10 4 -10 12 q-8 -6 -16 -4 Z" />
      </g>
    )
  }
  if (bentuk === 'puding') {
    return (
      <g>
        <path d="M60 8 q4 10 -4 14" fill="none" stroke="#3da873" strokeWidth="4" strokeLinecap="round" />
        <circle cx="62" cy="12" r="8" fill="#ff5964" stroke={TINTA} strokeWidth="3.5" />
        <circle cx="59" cy="9" r="2.6" fill="#fff" opacity="0.8" />
      </g>
    )
  }
  return null
}

function Aksesoris({ jenis }) {
  if (jenis === 'pita') {
    return (
      <g transform="translate(88 30) rotate(18)" stroke={TINTA} strokeWidth="3.5" strokeLinejoin="round">
        <path d="M0 0 L-18 -11 L-18 11 Z" fill="#ff6b9d" />
        <path d="M0 0 L18 -11 L18 11 Z" fill="#ff8fab" />
        <circle r="6" fill="#ffd166" />
      </g>
    )
  }
  if (jenis === 'topi') {
    return (
      <g transform="translate(60 26) rotate(-7)" stroke={TINTA} strokeWidth="3.5" strokeLinejoin="round">
        <path d="M-26 4 a26 20 0 0 1 52 0 Z" fill="#4dabf7" />
        <rect x="-34" y="2" width="68" height="9" rx="4.5" fill="#ffd166" />
        <circle cy="-15" r="6" fill="#ff6b9d" />
      </g>
    )
  }
  if (jenis === 'kacamata') {
    return (
      <g fill="rgba(255,255,255,0.25)" stroke={TINTA} strokeWidth="4">
        <circle cx="42" cy="62" r="15" />
        <circle cx="78" cy="62" r="15" />
        <path d="M57 60 q3 -4 6 0" fill="none" />
        <path d="M27 58 L16 52 M93 58 L104 52" fill="none" strokeLinecap="round" />
      </g>
    )
  }
  if (jenis === 'bintang') {
    return (
      <path
        transform="translate(92 44) rotate(14)"
        d="M0 -13 L3.8 -4.6 L13 -4 L5.8 2.4 L8.2 11.4 L0 6.4 L-8.2 11.4 L-5.8 2.4 L-13 -4 L-3.8 -4.6 Z"
        fill="#ffd60a"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    )
  }
  if (jenis === 'daun') {
    return (
      <g transform="translate(82 22) rotate(24)">
        <path d="M0 14 Q-14 -8 12 -14 Q16 8 0 14 Z" fill="#69db7c" stroke={TINTA} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M0 12 Q4 0 10 -10" fill="none" stroke={TINTA} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    )
  }
  return null
}

export function Karakter({ kode, pilihan, senang = false, className = '' }) {
  const p = pilihan || bacaAvatar(kode)
  const warna = warnaDari(p.warna)
  const mataKodok = p.bentuk === 'kodok'
  const mataY = mataKodok ? 30 : 62
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="karakter pemain">
      <ellipse cx="38" cy="108" rx="13" ry="6" fill={warna.gelap} stroke={TINTA} strokeWidth="3.5" />
      <ellipse cx="82" cy="108" rx="13" ry="6" fill={warna.gelap} stroke={TINTA} strokeWidth="3.5" />
      <Telinga bentuk={p.bentuk} warna={warna} />
      {p.bentuk === 'gurita' ? (
        <path
          d="M22 98 q-6 -52 38 -56 q44 4 38 56 q-8 8 -14 -2 q-6 10 -13 1 q-6 10 -13 0 q-7 9 -13 -1 q-6 10 -14 2 q-5 6 -9 0 Z"
          fill={warna.badan}
          stroke={TINTA}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ) : p.bentuk === 'puding' ? (
        <path
          d="M24 102 q-4 -58 36 -62 q40 4 36 62 q-36 8 -72 0 Z"
          fill={warna.badan}
          stroke={TINTA}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ) : (
        <ellipse cx="60" cy="72" rx="42" ry="38" fill={warna.badan} stroke={TINTA} strokeWidth="4" />
      )}
      <ellipse cx="60" cy="90" rx="22" ry="15" fill={warna.perut} opacity="0.9" />
      <ellipse cx="40" cy="48" rx="11" ry="6" fill="#fff" opacity="0.45" transform="rotate(-24 40 48)" />
      {p.bentuk === 'ayam' ? (
        <path d="M50 72 L70 72 L60 84 Z" fill="#ffa94d" stroke={TINTA} strokeWidth="3.5" strokeLinejoin="round" />
      ) : p.bentuk === 'beruang' ? (
        <g>
          <ellipse cx="60" cy="76" rx="14" ry="10" fill={warna.perut} stroke={TINTA} strokeWidth="3" />
          <ellipse cx="60" cy="72" rx="5" ry="3.6" fill={TINTA} />
          <path d="M60 76 q0 5 -6 5 M60 76 q0 5 6 5" fill="none" stroke={TINTA} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ) : (
        <path
          d={senang ? 'M50 76 q10 10 20 0 q-3 10 -10 10 q-7 0 -10 -10 Z' : 'M52 77 q8 7 16 0'}
          fill={senang ? '#a4133c' : 'none'}
          stroke={TINTA}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {senang ? (
        <g fill="none" stroke={TINTA} strokeWidth="4" strokeLinecap="round">
          <path d={`M32 ${mataY + 2} q8 -10 16 0`} />
          <path d={`M72 ${mataY + 2} q8 -10 16 0`} />
        </g>
      ) : (
        <g>
          <circle cx="42" cy={mataY} r="6.4" fill={TINTA} />
          <circle cx="78" cy={mataY} r="6.4" fill={TINTA} />
          <circle cx="44.4" cy={mataY - 2.4} r="2.2" fill="#fff" />
          <circle cx="80.4" cy={mataY - 2.4} r="2.2" fill="#fff" />
        </g>
      )}
      <ellipse cx="30" cy="76" rx="8" ry="5" fill="#ff8fab" opacity="0.75" />
      <ellipse cx="90" cy="76" rx="8" ry="5" fill="#ff8fab" opacity="0.75" />
      {p.bentuk === 'kucing' && (
        <g stroke={TINTA} strokeWidth="2.4" strokeLinecap="round" opacity="0.7">
          <path d="M14 70 L30 73 M15 80 L30 78 M106 70 L90 73 M105 80 L90 78" />
        </g>
      )}
      <Aksesoris jenis={p.aksesoris} />
    </svg>
  )
}

export function Maskot({ semangat = false, malu = false, className = '' }) {
  const pupilKiri = useRef(null)
  const pupilKanan = useRef(null)
  const badanRef = useRef(null)

  useEffect(() => {
    const gerak = (e) => {
      const kotak = badanRef.current?.getBoundingClientRect()
      if (!kotak) return
      const dx = (e.clientX - (kotak.left + kotak.width / 2)) / window.innerWidth
      const dy = (e.clientY - (kotak.top + kotak.height / 2)) / window.innerHeight
      const geser = `translate(${Math.max(-1, Math.min(1, dx * 2.4)) * 5}px, ${Math.max(-1, Math.min(1, dy * 2.4)) * 4}px)`
      if (pupilKiri.current) pupilKiri.current.style.transform = geser
      if (pupilKanan.current) pupilKanan.current.style.transform = geser
    }
    window.addEventListener('pointermove', gerak)
    return () => window.removeEventListener('pointermove', gerak)
  }, [])

  return (
    <svg
      ref={badanRef}
      viewBox="0 0 220 220"
      className={`maskot ${semangat ? 'semangat' : ''} ${malu ? 'malu' : ''} ${className}`}
      role="img"
      aria-label="maskot GambarYuk"
    >
      <ellipse cx="110" cy="204" rx="62" ry="11" fill="#2b2340" opacity="0.16" />
      <g className="tangan-kiri">
        <path d="M48 132 q-30 6 -34 -22" fill="none" stroke={TINTA} strokeWidth="15" strokeLinecap="round" />
        <path d="M48 132 q-30 6 -34 -22" fill="none" stroke="#9fe3c0" strokeWidth="8" strokeLinecap="round" />
      </g>
      <g className="tangan-kanan">
        <path d="M172 126 q34 -14 30 -48" fill="none" stroke={TINTA} strokeWidth="15" strokeLinecap="round" />
        <path d="M172 126 q34 -14 30 -48" fill="none" stroke="#9fe3c0" strokeWidth="8" strokeLinecap="round" />
        <g transform="translate(198 80) rotate(28)">
          <rect x="-8" y="-46" width="16" height="58" rx="4" fill="#ffd166" stroke={TINTA} strokeWidth="3.5" />
          <path d="M-8 12 L0 32 L8 12 Z" fill="#ffe8d6" stroke={TINTA} strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M-3 24 L0 32 L3 24 Z" fill={TINTA} />
          <rect x="-8" y="-54" width="16" height="10" rx="4" fill="#ff8fab" stroke={TINTA} strokeWidth="3.5" />
        </g>
      </g>
      <path
        d="M42 196 q-10 -104 68 -110 q78 6 68 110 q-68 14 -136 0 Z"
        fill="#9fe3c0"
        stroke={TINTA}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <ellipse cx="110" cy="168" rx="42" ry="28" fill="#dcf7e8" />
      <ellipse cx="74" cy="112" rx="20" ry="10" fill="#fff" opacity="0.5" transform="rotate(-24 74 112)" />
      <path d="M86 84 q6 -26 26 -30 q-4 12 4 18 q14 -10 20 4 q-18 2 -24 14 q-12 -10 -26 -6 Z" fill="#3da873" stroke={TINTA} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="82" cy="128" r="17" fill="#fff" stroke={TINTA} strokeWidth="4" />
      <circle cx="138" cy="128" r="17" fill="#fff" stroke={TINTA} strokeWidth="4" />
      <g ref={pupilKiri}>
        <circle cx="82" cy="130" r="8" fill={TINTA} />
        <circle cx="85" cy="126" r="2.8" fill="#fff" />
      </g>
      <g ref={pupilKanan}>
        <circle cx="138" cy="130" r="8" fill={TINTA} />
        <circle cx="141" cy="126" r="2.8" fill="#fff" />
      </g>
      <path
        d={semangat ? 'M92 152 q18 18 36 0 q-5 18 -18 18 q-13 0 -18 -18 Z' : 'M96 154 q14 12 28 0'}
        fill={semangat ? '#a4133c' : 'none'}
        stroke={TINTA}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse className="pipi" cx="58" cy="150" rx="13" ry="8" fill="#ff8fab" />
      <ellipse className="pipi" cx="162" cy="150" rx="13" ry="8" fill="#ff8fab" />
      <ellipse cx="76" cy="202" rx="20" ry="8" fill="#3da873" stroke={TINTA} strokeWidth="4" />
      <ellipse cx="144" cy="202" rx="20" ry="8" fill="#3da873" stroke={TINTA} strokeWidth="4" />
    </svg>
  )
}

export function IkonBintang({ className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path
        d="M50 6 L61 36 L93 38 L68 58 L77 90 L50 71 L23 90 L32 58 L7 38 L39 36 Z"
        fill="#ffd60a"
        stroke={TINTA}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="42" cy="50" r="3.6" fill={TINTA} />
      <circle cx="58" cy="50" r="3.6" fill={TINTA} />
      <path d="M43 60 q7 6 14 0" fill="none" stroke={TINTA} strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  )
}

export function IkonPensil({ className = '' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g transform="rotate(38 50 50)">
        <rect x="38" y="8" width="24" height="56" rx="6" fill="#ff8fab" stroke={TINTA} strokeWidth="5" />
        <path d="M38 64 L50 92 L62 64 Z" fill="#ffe8d6" stroke={TINTA} strokeWidth="5" strokeLinejoin="round" />
        <path d="M45 80 L50 92 L55 80 Z" fill={TINTA} />
        <rect x="38" y="8" width="24" height="12" rx="6" fill="#a5d8ff" stroke={TINTA} strokeWidth="5" />
      </g>
    </svg>
  )
}

export function IkonMahkota({ className = '' }) {
  return (
    <svg viewBox="0 0 100 80" className={className} aria-hidden="true">
      <path
        d="M8 66 L14 22 L36 44 L50 12 L64 44 L86 22 L92 66 Z"
        fill="#ffd60a"
        stroke={TINTA}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="52" r="7" fill="#ff5964" stroke={TINTA} strokeWidth="3.5" />
      <circle cx="28" cy="56" r="5" fill="#4dabf7" stroke={TINTA} strokeWidth="3" />
      <circle cx="72" cy="56" r="5" fill="#69db7c" stroke={TINTA} strokeWidth="3" />
    </svg>
  )
}
