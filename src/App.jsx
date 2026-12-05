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
  const [stage, setStage] = useState(0) // 0..3 (3 = aprovada)
  const timers = useRef([])
  // ?etapa=0..3 congela o card num estado (usado para documentar a interação)
  const frozen = params.get('etapa')

  const play = () => {
    if (frozen !== null) {
      setStage(Math.max(0, Math.min(3, Number(frozen) || 0)))
      return
    }
    timers.current.forEach(clearTimeout)
    setStage(0)
    timers.current = [900, 1900, 2900].map((ms, i) => setTimeout(() => setStage(i + 1), ms + 400))
  }
  useEffect(() => {
    play()
    return () => timers.current.forEach(clearTimeout)
  }, [])

  return (
    <div className="flow-card" onMouseEnter={stage === 3 ? play : undefined} onClick={play} role="img"
      aria-label="Fluxo de compra: Pedido, Cotação e Aprovação concluídos">
      <div className="flow-card__head">
        <span className="flow-card__title">Requisição de compra</span>
        <span className={`pill ${stage === 3 ? 'pill--ok' : ''}`}>{STATUS[stage]}</span>
      </div>
      <div className="flow-steps">
        {STEPS.map((label, i) => {
          const done = stage > i
          const last = i === STEPS.length - 1
          return (
            <div key={label} className="flow-step">
              {i > 0 && <span className="flow-line"><span className={`flow-line__fill ${stage >= i ? 'is-on' : ''}`} /></span>}
              <span className={`node ${done ? 'is-done' : ''} ${done && last ? 'is-final' : ''} ${stage === i ? 'is-active' : ''}`}>
                <Icon name={STEP_ICONS[i]} />
              </span>
              <span className={`flow-step__label ${last ? 'is-strong' : ''}`}>{label}</span>
            </div>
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
