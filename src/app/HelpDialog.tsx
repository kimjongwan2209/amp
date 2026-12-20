import { Dialog } from '../shared/ui/Dialog'
export function HelpDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog id="info" title="the amp 0918 사용 방법" onClose={onClose}>
      <p>
        <b>먼저 데모를 재생하세요.</b> 스페이스바로 재생과 일시 정지를 전환합니다. 상단에서 앰프를
        선택하고 원음과 비교해 보세요.
      </p>
      <p>
        노브에서 <b>왼쪽 버튼을 누른 채 휠</b>을 위아래로 돌리면 1씩 바뀝니다. <b>우클릭</b>하면
        0~100 사이의 정수를 직접 입력할 수 있습니다. Enter 또는 적용으로 저장하고 Esc로 취소하세요.
      </p>
      <p>
        드래그와 방향키도 사용할 수 있습니다. 더블클릭하면 기본값 50으로 돌아갑니다. GAIN은 앰프별
        입력 증폭과 포화감, BASS·MIDDLE·TREBLE은 모델 뒤의 EQ, MASTER는 앰프 출력입니다.
      </p>
      <p>
        파일 열기로 5분 이내의 기타 녹음을 불러오세요. 아래의 MONO는 좌우 출력을 평균하고 STEREO는
        두 채널을 독립적으로 처리합니다. 모노 데모나 단일 입력은 양쪽에서 같은 소리가 납니다. WAV
        저장에도 선택한 채널 수와 설정이 적용됩니다. 모든 처리는 이 기기 안에서 이루어집니다.
      </p>
      <p>
        기타 연결은 오디오 인터페이스가 필요합니다. Chrome 또는 Edge를 권장합니다. 실시간 모니터링
        지연은 기기마다 다릅니다.
      </p>
      <details>
        <summary>모델 · 데모 출처 및 라이선스</summary>
        <p>
          GuitarML ToneLibrary의 NeuralPi 모델 3종을 원본 그대로 사용합니다. 장비명은 캡처 대상을
          나타냅니다. 보증 없이 제공됩니다.
        </p>
        <p>
          <a href="./licenses/GPL-3.0.txt" target="_blank" rel="noopener">
            GNU GPL v3
          </a>{' '}
          ·
          <a
            href="https://github.com/kimjongwan2209/amp/tree/main/models"
            target="_blank"
            rel="noopener"
          >
            모델 원본
          </a>{' '}
          ·
          <a href="https://github.com/kimjongwan2209/amp" target="_blank" rel="noopener">
            앱 소스 코드
          </a>
        </p>
        <p>
          Midnight Riff는 Karoryfer의 일렉기타 샘플을
          <a
            href="https://github.com/nbrosowsky/tonejs-instruments/tree/622c2f1c32c8cfce4158ddc3eb26e518ddef37e5/samples/guitar-electric"
            target="_blank"
            rel="noopener"
          >
            {' '}
            nbrosowsky / tonejs-instruments
          </a>
          에서 받아 길이와 음높이를 조절하고 편곡·믹싱한 데모입니다. 공유할 때 원작자, 출처,{' '}
          <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">
            CC BY 3.0
          </a>{' '}
          링크와 변경 내용을 함께 표시하세요. 직접 불러온 녹음에는 데모의 표기가 붙지 않습니다.
        </p>
        <p>
          <a href="./credits.txt" target="_blank" rel="noopener">
            전체 출처
          </a>{' '}
          ·
          <a href="./licenses/MrDafoe.txt" target="_blank" rel="noopener">
            Mr Dafoe (OFL 1.1)
          </a>{' '}
          ·
          <a href="./licenses/React-MIT.txt" target="_blank" rel="noopener">
            React (MIT)
          </a>
        </p>
      </details>
    </Dialog>
  )
}
