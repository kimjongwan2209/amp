// These are fixed captures. Scale input drive, then shape peaks above the
// midpoint to extend breakup without pushing the network far beyond full scale.
const curves = {
  princeton: { cut: 24, boost: 24, trimLow: 13, trimHigh: -14, saturation: 4.5 },
  mesa: { cut: 25, boost: 21, trimLow: 10, trimHigh: -2, saturation: 0 },
  soldano: { cut: 43, boost: 10, trimLow: -2, trimHigh: 4, saturation: 14 },
  custom: { cut: 22, boost: 19, trimLow: 6, trimHigh: -4, saturation: 0 },
}

export function gainTargets(id: string, gain: number) {
  const curve = curves[profile(id)]
  const x = (gain - 50) / 50
  const driveDb = x * (x < 0 ? curve.cut : curve.boost)
  const trimDb =
    x < 0 ? -x * curve.trimLow : x * curve.trimHigh + (id === 'princeton' ? 5 * x ** 5 : 0)
  const saturation = Math.max(0, x) * curve.saturation
  return {
    drive: 10 ** (driveDb / 20),
    saturation,
    trim: 10 ** (trimDb / 20) * Math.hypot(1, saturation * (id === 'soldano' ? 0.31 : 0.1)),
  }
}

// Interpolate along each preset's curve, keeping boost and compensation paired
// even if a user types a value at the opposite end of the dial.
type Profile = keyof typeof curves
const profile = (id: string): Profile =>
  id === 'princeton' || id === 'mesa' || id === 'soldano' ? id : 'custom'
const tables = new Map(
  Object.keys(curves).map((id) => [id, Array.from({ length: 101 }, (_, i) => gainTargets(id, i))]),
)
export function gainTable(id: string) {
  return tables.get(profile(id))!
}
