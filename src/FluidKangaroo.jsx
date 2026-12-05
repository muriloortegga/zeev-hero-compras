import { useEffect, useRef } from 'react'
import { Renderer, Program, Texture, Mesh, Triangle, Vec2, Flowmap } from 'ogl'

/*
  Fundo reativo: o Canguru 3D oficial, deformado como líquido pelo cursor (flowmap).
  - Nenhuma cor nova: o shader só desloca os pixels do próprio asset sobre Full Dark.
  - Sem cursor (touch parado / mobile), um "cursor fantasma" passa devagar sobre o canguru.
  - prefers-reduced-motion: renderiza a imagem estática (sem WebGL).
*/

const vertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D tImage;
  uniform sampler2D tFlow;
  uniform vec4 uRect;      // x, y, w, h do canguru em uv de tela (origem embaixo-esquerda)
  uniform vec2 uParallax;  // deslocamento suave pelo mouse
  uniform vec3 uBg;
  uniform float uStrength;
  varying vec2 vUv;

  void main() {
    vec3 flow = texture2D(tFlow, vUv).rgb;
    vec2 uv = vUv - flow.xy * uStrength;
    vec2 iuv = (uv - uRect.xy - uParallax) / uRect.zw;
    vec4 img = vec4(0.0);
    if (iuv.x >= 0.0 && iuv.x <= 1.0 && iuv.y >= 0.0 && iuv.y <= 1.0) {
      img = texture2D(tImage, vec2(iuv.x, 1.0 - iuv.y));
    }
    gl_FragColor = vec4(mix(uBg, img.rgb, img.a), 1.0);
  }
`

const BG = [16 / 255, 29 / 255, 21 / 255]

// Onde o canguru fica, por breakpoint (uv de tela, origem embaixo-esquerda).
function layoutRect(w, h, imgAspect) {
  const mobile = w < 900
  if (mobile) {
    const iw = 2.3 // largura relativa à tela
    const ih = (iw * w) / imgAspect / h
    return [-0.62, -ih * 0.42, iw, ih]
  }
  const ih = 1.12 // altura relativa à tela
  const iw = (ih * h * imgAspect) / w
  return [1 - iw * 0.66, -ih * 0.3, iw, ih]
}

export default function FluidKangaroo() {
  const hostRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      host.classList.add('is-static')
      return
    }

    let renderer
    try {
      renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio, 2), alpha: false })
    } catch {
      host.classList.add('is-static')
      return
    }
    const gl = renderer.gl
    gl.clearColor(...BG, 1)
    host.appendChild(gl.canvas)

    let aspect = 1
    const mouse = new Vec2(-1)
    const velocity = new Vec2()
    velocity.needsUpdate = false
    const flowmap = new Flowmap(gl, { falloff: 0.28, dissipation: 0.94, alpha: 0.55 })

    const texture = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR })
    let imgAspect = 1800 / 1362
    const img = new Image()
    img.onload = () => {
      texture.image = img
      imgAspect = img.naturalWidth / img.naturalHeight
      resize()
      host.classList.add('is-ready')
    }
    img.src = '/assets/canguru.webp'

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        tImage: { value: texture },
        tFlow: flowmap.uniform,
        uRect: { value: [0, 0, 1, 1] },
        uParallax: { value: [0, 0] },
        uBg: { value: BG },
        uStrength: { value: 0.16 },
      },
    })
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program })

    function resize() {
      const w = host.clientWidth
      const h = host.clientHeight
      renderer.setSize(w, h)
      aspect = w / h
      program.uniforms.uRect.value = layoutRect(w, h, imgAspect)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    // ----- ponteiro -----
    let lastTime = 0
    const last = new Vec2()
    let lastReal = -1e9
    const target = [0, 0]
    const par = [0, 0]

    function feed(x, y, now) {
      const rect = host.getBoundingClientRect()
      const px = x - rect.left
      const py = y - rect.top
      mouse.set(px / rect.width, 1 - py / rect.height)
      if (!lastTime) {
        lastTime = now
        last.set(px, py)
      }
      const dt = Math.max(14, now - lastTime)
      lastTime = now
      velocity.x = (px - last.x) / dt
      velocity.y = (py - last.y) / dt
      last.set(px, py)
      velocity.needsUpdate = true
      target[0] = (px / rect.width - 0.5) * -0.012
      target[1] = (py / rect.height - 0.5) * 0.012
    }
    const onMove = (e) => {
      lastReal = performance.now()
      feed(e.clientX, e.clientY, lastReal)
    }
    const onTouch = (e) => {
      const t = e.touches[0]
      if (!t) return
      lastReal = performance.now()
      feed(t.clientX, t.clientY, lastReal)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    window.addEventListener('touchstart', onTouch, { passive: true })

    // ----- loop -----
    let raf
    let running = true
    function frame(t) {
      raf = requestAnimationFrame(frame)
      if (!running) return

      // cursor fantasma quando ninguém mexe há 2,5 s
      if (t - lastReal > 2500) {
        const r = program.uniforms.uRect.value
        const cx = r[0] + r[2] * (0.5 + 0.3 * Math.sin(t * 0.00031))
        const cy = r[1] + r[3] * (0.55 + 0.22 * Math.sin(t * 0.00047 + 1.3))
        const rect = host.getBoundingClientRect()
        feed(rect.left + cx * rect.width, rect.top + (1 - cy) * rect.height, t)
        velocity.x *= 0.55
        velocity.y *= 0.55
      }

      if (!velocity.needsUpdate) {
        mouse.set(-1)
        velocity.set(0)
      }
      velocity.needsUpdate = false

      flowmap.aspect = aspect
      flowmap.mouse.copy(mouse)
      flowmap.velocity.lerp(velocity, velocity.len() ? 0.5 : 0.1)
      flowmap.update()

      par[0] += (target[0] - par[0]) * 0.05
      par[1] += (target[1] - par[1]) * 0.05
      program.uniforms.uParallax.value = par

      renderer.render({ scene: mesh })
    }
    raf = requestAnimationFrame(frame)

    const onVis = () => {
      running = !document.hidden
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('touchstart', onTouch)
      document.removeEventListener('visibilitychange', onVis)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      gl.canvas.remove()
    }
  }, [])

  return <div ref={hostRef} className="fluid" aria-hidden="true" />
}
