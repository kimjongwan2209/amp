import { SAMPLE_RATE } from '../../audio/types'
import type { Reading } from '../../audio/dsp/InputMeter'

export const db = (amplitude: number) => 20 * Math.log10(amplitude)
export const targetDb = -12
export const clipped = (peak: number) => peak >= 0.999

export class Calibration {
  private peak = 0
  private frames = 0
  private signal = 0
  add(reading: Reading) {
    this.frames += reading.frames
    this.peak = Math.max(this.peak, reading.peak)
    if (db(reading.rms) > -55) this.signal += reading.frames
    return Math.max(0, 4 - this.frames / SAMPLE_RATE)
  }
  result() {
    if (clipped(this.peak))
      return { message: '입력이 클리핑됩니다. 인터페이스 게인을 낮추고 다시 측정하세요.' }
    if (this.signal < SAMPLE_RATE * 0.2 || db(this.peak) < -45)
      return { message: '신호가 약해 기존 값을 유지했습니다. 기타를 더 세게 연주하세요.' }
    const change = Math.round((targetDb - db(this.peak)) * 10) / 10
    const trim = Math.min(24, change)
    return {
      trim,
      message:
        '보정 완료 · 예상 피크 ' +
        (db(this.peak) + trim).toFixed(1) +
        ' dBFS' +
        (change > 24 ? ' · 최대 보정량 적용' : ''),
    }
  }
}
