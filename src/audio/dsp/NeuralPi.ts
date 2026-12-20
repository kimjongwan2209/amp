import type { Network } from '../models'
export class NeuralPi {
  private readonly inputs: Float32Array
  private readonly matrix: Float32Array
  private readonly bias: Float32Array
  private readonly out: Float32Array
  private readonly offset: number
  private readonly gates: Float32Array
  private readonly h: Float32Array
  private readonly c: Float32Array
  constructor({ state_dict: s, model_data: m }: Network) {
    if (m.hidden_size !== 20 || m.input_size !== 1 || m.skip !== 1 || m.unit_type !== 'LSTM') {
      throw Error('Unsupported network')
    }
    this.inputs = Float32Array.from(s['rec.weight_ih_l0'].flat())
    this.matrix = Float32Array.from(s['rec.weight_hh_l0'].flat())
    this.bias = Float32Array.from(s['rec.bias_ih_l0'].map((b, i) => b + s['rec.bias_hh_l0'][i]))
    this.out = Float32Array.from(s['lin.weight'][0])
    this.offset = s['lin.bias'][0]
    this.gates = new Float32Array(80)
    this.h = new Float32Array(20)
    this.c = new Float32Array(20)
    this.reset()
  }
  reset() {
    this.h.fill(0)
    this.c.fill(0)
    // Let the network settle at silence before opening the output.
    for (let i = 0; i < 1024; i++) this.tick(0)
  }
  tick(x: number) {
    const { h, c, matrix: w, gates: g, bias, inputs, out } = this
    for (let j = 0, k = 0; j < 80; j++, k += 20) {
      // Fixed width: avoid 1600 inner loop branches per sample.
      g[j] =
        bias[j] +
        inputs[j] * x +
        w[k] * h[0] +
        w[k + 1] * h[1] +
        w[k + 2] * h[2] +
        w[k + 3] * h[3] +
        w[k + 4] * h[4] +
        w[k + 5] * h[5] +
        w[k + 6] * h[6] +
        w[k + 7] * h[7] +
        w[k + 8] * h[8] +
        w[k + 9] * h[9] +
        w[k + 10] * h[10] +
        w[k + 11] * h[11] +
        w[k + 12] * h[12] +
        w[k + 13] * h[13] +
        w[k + 14] * h[14] +
        w[k + 15] * h[15] +
        w[k + 16] * h[16] +
        w[k + 17] * h[17] +
        w[k + 18] * h[18] +
        w[k + 19] * h[19]
    }
    let y = x + this.offset
    for (let i = 0; i < 20; i++) {
      c[i] = c[i] / (1 + Math.exp(-g[i + 20])) + Math.tanh(g[i + 40]) / (1 + Math.exp(-g[i]))
      h[i] = Math.tanh(c[i]) / (1 + Math.exp(-g[i + 60]))
      y += out[i] * h[i]
    }
    return y
  }
}
