import { useEffect, useRef, useState } from 'react'
import FluidKangaroo from './FluidKangaroo.jsx'

const STEPS = ['Pedido', 'Cotação', 'Aprovação']
const STATUS = ['Novo pedido', 'Em cotação', 'Em aprovação', 'Aprovada']

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FlowCard() {
  const [stage, setStage] = useState(0) // 0..3 (3 = aprovada)
  const timers = useRef([])

  // ?etapa=0..3 congela o card num estado (usado para documentar a interação)
  const frozen = new URLSearchParams(window.location.search).get('etapa')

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
                <Check />
              </span>
              <span className={`flow-step__label ${last ? 'is-strong' : ''}`}>{label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function App() {
  const heroRef = useRef(null)

  // profundidade: o visual se desloca levemente com o ponteiro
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
    const tick = () => {
      cur.x += (tgt.x - cur.x) * 0.06
      cur.y += (tgt.y - cur.y) * 0.06
      el.style.setProperty('--px', cur.x.toFixed(4))
      el.style.setProperty('--py', cur.y.toFixed(4))
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <main className="hero" ref={heroRef}>
      <FluidKangaroo />

      <header className="topbar">
        <img src="/assets/logo-zeev-white.svg" alt="Zeev" className="logo" width="112" height="28" />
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
            <img src="/assets/decisor.webp" alt="Executivo analisando um fluxo de aprovação em dois monitores" width="680" height="844" />
          </figure>
          <FlowCard />
        </div>
      </section>

      <p className="proto-note">Protótipo de apresentação · campanha Compras · não é o site oficial da Zeev</p>
    </main>
  )
}
