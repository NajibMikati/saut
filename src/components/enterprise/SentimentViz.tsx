'use client'

import { useEffect, useRef } from 'react'

export function SentimentViz({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef<number>(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.scale(dpr, dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    const lines = [
      { phase: 0, speed: 0.008, amplitude: 40, frequency: 0.012, opacity: 0.35 },
      { phase: 2, speed: 0.006, amplitude: 55, frequency: 0.009, opacity: 0.2 },
      { phase: 4, speed: 0.01, amplitude: 30, frequency: 0.015, opacity: 0.5 },
      { phase: 1, speed: 0.004, amplitude: 65, frequency: 0.007, opacity: 0.12 },
      { phase: 3, speed: 0.012, amplitude: 25, frequency: 0.02, opacity: 0.4 },
    ]

    let t = 0

    const draw = () => {
      const rect = canvas.getBoundingClientRect()
      const w = rect.width
      const h = rect.height
      ctx.clearRect(0, 0, w, h)

      for (const line of lines) {
        ctx.beginPath()
        ctx.strokeStyle = `rgba(255, 255, 255, ${line.opacity})`
        ctx.lineWidth = 1.2
        for (let x = 0; x <= w; x += 2) {
          const y = h / 2 +
            Math.sin(x * line.frequency + t * line.speed + line.phase) * line.amplitude +
            Math.sin(x * line.frequency * 2.3 + t * line.speed * 1.7 + line.phase * 0.5) * (line.amplitude * 0.3)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }

      t++
      animRef.current = requestAnimationFrame(draw)
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!mq.matches) {
      animRef.current = requestAnimationFrame(draw)
    } else {
      t = 100
      draw()
    }

    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full ${className}`}
      style={{ display: 'block' }}
    />
  )
}
