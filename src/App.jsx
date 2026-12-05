import { useEffect, useRef, useState } from 'react'
import Logo from './Logo.jsx'
import { ICONS } from './icons.js'

const STEPS = ['Pedido', 'Cotação', 'Aprovação']
const STEP_ICONS = ['FileText', 'MagnifyingGlass', 'CheckCircle']
const STATUS = ['Novo pedido', 'Em cotação', 'Em aprovação', 'Aprovada']
const params = new URLSearchParams(window.location.search)

function Icon({ name, size = 24 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      {ICONS[name].map((d, i) => <path key={i} d={d} fill="currentColor" />)}
    </svg>
  )
}

function FlowCard() {
  // ?etapa=0..3 congela o card num estado (usado para documentar a interação)
  const frozen = params.get('etapa')
  const [stage, setStage] = useState(frozen !== null ? Math.max(0, Math.min(3, Number(frozen) || 0)) : 0)

  const timers = useRef([])
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  useEffect(() => clearTimers, [])

  // cada etapa se revela ao passar o mouse, tocar ou focar nela
  // ao sair (ou 2,5 s após o último toque), espera e desfaz etapa por etapa até o início
  const rewind = (delay) => {
    if (frozen !== null) return
    clearTimers()
    timers.current = [0, 1, 2].map((k) =>
      setTimeout(() => setStage((s) => Math.max(0, s - 1)), delay + k * 260),
    )
  }

  const pointer = useRef('mouse')
  const reveal = (i) => {
    if (frozen !== null) return
    clearTimers()
    setStage((s) => Math.max(s, i + 1))
    if (pointer.current !== 'mouse') rewind(2500) // toque: não existe "tirar o mouse"
  }

  return (
    <div
      className="flow-card"
      role="group"
      aria-label="Fluxo de compra: passe o mouse em cada etapa"
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') rewind(1500) }}
      onPointerDown={(e) => { pointer.current = e.pointerType }}
      onPointerMove={(e) => { if (e.pointerType === 'mouse') pointer.current = 'mouse' }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) rewind(1500) }}
    >
      <div className="flow-card__head">
        <span className="flow-card__title">Requisição de compra</span>
        <span className={`pill ${stage === 3 ? 'pill--ok' : ''}`} aria-live="polite">{STATUS[stage]}</span>
      </div>
      <div className="flow-steps">
        {STEPS.map((label, i) => {
          const done = stage > i
          const last = i === STEPS.length - 1
          const next = stage === i
          return (
            <button
              type="button"
              key={label}
              className="flow-step"
              onMouseEnter={() => reveal(i)}
              onFocus={() => reveal(i)}
              onClick={() => reveal(i)}
              aria-pressed={done}
              aria-label={`${label}${done ? ', concluída' : ''}`}
            >
              {i > 0 && <span className="flow-line" aria-hidden="true"><span className={`flow-line__fill ${stage >= i ? 'is-on' : ''}`} /></span>}
              <span className={`node ${done ? 'is-done' : ''} ${done && last ? 'is-final' : ''} ${next ? 'is-next' : ''}`}>
                <Icon name={STEP_ICONS[i]} />
              </span>
              <span className={`flow-step__label ${last ? 'is-strong' : ''}`}>{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function readTheme() {
  const q = params.get('tema')
  if (q === 'claro' || q === 'escuro') return q
  try {
    const s = localStorage.getItem('zeev-hero-tema')
    if (s === 'claro' || s === 'escuro') return s
  } catch { /* sem storage */ }
  return 'escuro'
}

export default function App() {
  const heroRef = useRef(null)
  const [theme, setTheme] = useState(readTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'claro' ? '#EDEEE5' : '#101D15')
    try { localStorage.setItem('zeev-hero-tema', theme) } catch { /* sem storage */ }
    const url = new URL(window.location.href)
    url.searchParams.set('tema', theme)
    window.history.replaceState(null, '', url)
  }, [theme])

  // profundidade: canguru, foto e card se deslocam com o ponteiro, cada um num ritmo
  useEffect(() => {
    const el = heroRef.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf
    const cur = { x: 0, y: 0 }
    const tgt = { x: 0, y: 0 }
    const onMove = (e) => {
      tgt.x = e.clientX / window.innerWidth - 0.5
      tgt.y = e.clientY / window.innerHeight - 0.5
    }
    const onLeave = () => { tgt.x = 0; tgt.y = 0 }
    const tick = () => {
      cur.x += (tgt.x - cur.x) * 0.06
      cur.y += (tgt.y - cur.y) * 0.06
      el.style.setProperty('--px', cur.x.toFixed(4))
      el.style.setProperty('--py', cur.y.toFixed(4))
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <main className="hero" ref={heroRef}>
      <div className="kangaroo" aria-hidden="true">
        <div className="kangaroo__float">
          <img
            src="/assets/canguru.webp"
            srcSet="/assets/canguru-sm.webp 1100w, /assets/canguru.webp 1951w"
            sizes="(max-width: 899px) 230vw, 130vh"
            alt=""
            width="1951"
            height="1469"
            decoding="async"
            fetchPriority="high"
          />
        </div>
      </div>

      <header className="topbar">
        <Logo className="logo" />
        <div className="theme-switch" role="group" aria-label="Tema da página">
          <button type="button" aria-pressed={theme === 'escuro'} onClick={() => setTheme('escuro')}>Escuro</button>
          <button type="button" aria-pressed={theme === 'claro'} onClick={() => setTheme('claro')}>Claro</button>
        </div>
      </header>

      <section className="hero__grid">
        <div className="hero__copy">
          <h1 className="h1">
            Seu processo de compras pode avançar <span className="accent">com&nbsp;IA.</span>
          </h1>
          <p className="sub">
            Com agentes atuando no fluxo, requisições, cotações e aprovações seguem com mais controle, menos espera e
            mais agilidade do pedido à decisão.
          </p>
          <a className="cta" href="https://zeev.it" target="_blank" rel="noopener noreferrer">
            Quero ver o Zeev na prática
            <span aria-hidden="true" className="cta__arrow">→</span>
          </a>
        </div>

        <div className="hero__visual">
          <figure className="photo">
            <img src="/assets/decisor.webp" alt="Executivo analisando um fluxo de aprovação em dois monitores" width="1200" height="1490" />
          </figure>
          <FlowCard />
        </div>
      </section>

      <p className="proto-note">Protótipo de apresentação · campanha Compras · não é o site oficial da Zeev</p>
    </main>
  )
}
