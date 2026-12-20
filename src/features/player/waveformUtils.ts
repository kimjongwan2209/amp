export function measurePeaks(
  pcm: Float32Array,
  width: number,
  height: number,
  right?: Float32Array,
) {
  const bars = Math.max(1, Math.floor(width / 4))
  const peaks = new Float32Array(bars)
  for (let i = 0; i < bars; i++) {
    const end = Math.floor(((i + 1) * pcm.length) / bars)
    for (let j = Math.floor((i * pcm.length) / bars); j < end; j++)
      peaks[i] = Math.max(peaks[i], Math.abs(pcm[j]), right ? Math.abs(right[j]) : 0)
  }
  const max = Math.max(0.0001, ...peaks)
  return peaks.map((n) => Math.max(3, (n / max) ** 0.64 * (height - 7)))
}
export function paintWaveform(canvas: HTMLCanvasElement, peaks: Float32Array, progress: number) {
  const c = canvas.getContext('2d')!
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    pos = progress * w
  c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
  c.clearRect(0, 0, w, h)
  peaks.forEach((p, i) => {
    const x = ((i + 0.5) * w) / peaks.length
    c.fillStyle = x <= pos ? '#ff8045' : '#88898e'
    c.fillRect(x - 1.15, (h - p) / 2, 2.3, p)
  })
  c.fillStyle = '#ff8045'
  c.fillRect(Math.min(w - 2, pos), 0, 2, h)
}
export function clock(t: number) {
  return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
}
