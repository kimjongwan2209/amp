// 128 direct taps cover the latency of the partitioned tail. Each tail
// partition is convolved by 256-point FFT with 50% overlap-add.
const block = 128
const size = 2 * block
const reverse = new Uint8Array(size)
const cos = new Float64Array(block)
const sin = new Float64Array(block)
for (let i = 0; i < size; i++) {
  reverse[i] = (reverse[i >> 1] >> 1) | ((i & 1) << 7)
  if (i < block) {
    cos[i] = Math.cos((2 * Math.PI * i) / size)
    sin[i] = Math.sin((2 * Math.PI * i) / size)
  }
}

class Spectrum {
  re = new Float32Array(size)
  im = new Float32Array(size)
  transform(inverse = false) {
    const { re, im } = this
    for (let i = 0; i < size; i++) {
      const j = reverse[i]
      if (j <= i) continue
      const r = re[i],
        v = im[i]
      re[i] = re[j]
      im[i] = im[j]
      re[j] = r
      im[j] = v
    }
    for (let half = 1; half < size; half *= 2) {
      const step = block / half
      for (let start = 0; start < size; start += 2 * half) {
        for (let k = 0; k < half; k++) {
          const i = start + k,
            j = i + half,
            c = cos[k * step],
            s = inverse ? sin[k * step] : -sin[k * step]
          const r = c * re[j] - s * im[j],
            v = s * re[j] + c * im[j]
          re[j] = re[i] - r
          im[j] = im[i] - v
          re[i] += r
          im[i] += v
        }
      }
    }
  }
}

export class Convolver {
  private head: Float32Array
  private history = new Float32Array(size)
  private kernel: Spectrum[] = []
  private ring: Spectrum[] = []
  private sum = new Spectrum()
  private tail = new Float32Array(block)
  private overlap = new Float32Array(block)
  private slot = 0
  private position = 0
  constructor(ir: Float32Array) {
    this.head = ir.subarray(0, block)
    for (let i = block; i < ir.length; i += block) {
      const h = new Spectrum()
      h.re.set(ir.subarray(i, i + block))
      h.transform()
      this.kernel.push(h)
      this.ring.push(new Spectrum())
    }
  }
  tick(x: number) {
    const i = this.position
    this.history[i] = this.history[i + block] = x
    let y = this.tail[i]
    for (let j = 0; j < this.head.length; j++) y += this.head[j] * this.history[i + block - j]
    if (++this.position === block) {
      this.position = 0
      if (this.kernel.length) this.renderTail()
    }
    return y
  }
  private renderTail() {
    const { kernel, ring, sum, slot } = this
    const input = ring[slot]
    input.re.set(this.history)
    input.re.fill(0, block)
    input.im.fill(0)
    input.transform()
    sum.re.fill(0)
    sum.im.fill(0)
    for (let p = 0; p < kernel.length; p++) {
      const h = kernel[p],
        x = ring[(slot + ring.length - p) % ring.length]
      for (let j = 0; j < size; j++) {
        sum.re[j] += h.re[j] * x.re[j] - h.im[j] * x.im[j]
        sum.im[j] += h.re[j] * x.im[j] + h.im[j] * x.re[j]
      }
    }
    sum.transform(true)
    for (let j = 0; j < block; j++) {
      this.tail[j] = this.overlap[j] + sum.re[j] / size
      this.overlap[j] = sum.re[j + block] / size
    }
    this.slot = (slot + 1) % ring.length
  }
}
