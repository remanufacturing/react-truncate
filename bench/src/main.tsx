import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

const benchWindow = window as typeof window & {
  __CANVAS_MEASURE_CALLS__: number
}
benchWindow.__CANVAS_MEASURE_CALLS__ = 0

const originalMeasureText = CanvasRenderingContext2D.prototype.measureText
CanvasRenderingContext2D.prototype.measureText = function measureText(...args) {
  benchWindow.__CANVAS_MEASURE_CALLS__ += 1
  return originalMeasureText.apply(this, args)
}

createRoot(document.getElementById('root')!).render(<App />)
