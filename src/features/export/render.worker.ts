import { renderWav, type RenderRequest } from './wav'
self.onmessage = ({ data }: MessageEvent<RenderRequest>) => {
  const wav = renderWav(data, (progress) => self.postMessage(progress))
  self.postMessage(wav, { transfer: [wav] })
}
