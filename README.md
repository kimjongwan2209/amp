# the amp 0918 0.2 · 기타 앰프

Vite 7, React 19, TypeScript로 만든 브라우저 기타 앰프입니다. 기본 데모, 파일 재생, 실시간 모니터링, WAV 저장을 지원합니다. 브라우저에서 추론과 파일 처리가 끝나며 서버로 연주를 보내지 않습니다.

[앰프 실행](https://kimjongwan2209.github.io/amp/) · [라이선스 검토 기록](LICENSE-REVIEW.md) · [배포 고지](public/credits.txt)

## Windows 및 VS Code에서 시작하기

1. ZIP을 새 폴더에 풀고 VS Code에서 **package.json**이 보이는 폴더를 엽니다.
2. Node.js 20.19.x 또는 22.12 이상의 LTS 환경에서 터미널에 아래 명령을 입력합니다. PowerShell에서 npm.ps1 실행이 제한되면 npm 대신 npm.cmd를 사용하세요.

~~~powershell
node --version
npm ci
npm run dev
~~~

3. 터미널을 유지하고 Vite가 표시한 Local 주소를 Chrome이나 Edge로 엽니다. 기본 주소는 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)입니다. 이미 사용 중인 포트는 다음 번호로 넘어갑니다. Windows에서 EACCES가 나오면 `npm run dev -- --port 3000`으로 다른 포트를 시도하세요.
4. 평소에는 `npm run dev`만 실행합니다. 의존성 잠금 파일이 바뀌면 `npm ci`를 다시 실행합니다. 화면 코드는 저장하면 갱신됩니다. AudioWorklet이나 모델이 바뀌면 새로고침해 오디오 세션을 새로 만드세요.

개발과 배포에는 Python이 필요 없습니다. 기존 build.py, start.cjs 단계는 Vite로 통합했습니다. 브라우저 모듈과 오디오 워커가 HTTP를 사용하므로 index.html을 직접 더블클릭하면 동작하지 않습니다.

## 사용법

- **재생**으로 16초 데모를 듣고 앰프 메뉴에서 Princeton Clean, Mesa Crunch, Soldano Lead를 비교하세요. 원음은 앰프와 마스터를 우회합니다.
- **노브**는 왼쪽 버튼을 누른 채 휠을 위·아래로 돌리면 1씩 조절됩니다. 드래그와 방향키도 지원합니다. 우클릭 또는 Enter로 0~100 정수를 입력하고 Enter, 적용, 바깥 클릭으로 확정하세요. Esc로 취소하고 더블클릭으로 50으로 되돌립니다.
- **파일 열기**는 브라우저가 지원하는 5분, 100MB 이하 녹음의 첫 두 채널까지 사용합니다. WAV 저장은 저장을 누른 시점의 설정을 전체 트랙에 적용합니다. 출력은 선택한 모노 또는 스테레오 44.1 kHz, PCM 16비트입니다.
- **기타 연결** 전에는 헤드폰 볼륨을 낮추고 인터페이스의 직접 모니터링을 끄세요. 기타를 Hi-Z에 연결하고 마이크 접근을 허용한 뒤 장치와 채널을 선택합니다. 피드백을 막기 위해 스피커와 내장 마이크 조합을 피하세요. 브라우저와 실제 하드웨어에 따라 지연이 달라집니다.

## 기타 입력 점검

1. 데스크톱 Chrome 또는 Edge에서 사이트를 직접 열고 마이크 접근을 허용합니다. 입력 목록에서 운영체제의 기본 마이크 대신 실제 인터페이스를 선택합니다. 연결 후 목록이 바뀌었다면 **장치 다시 찾기**를 누릅니다.
2. 헤드폰 볼륨을 낮추고 **모니터링 시작**을 누릅니다. 기타를 연주할 때 움직이는 CH 1 또는 CH 2를 누르면 해당 단자가 양쪽 귀에 들립니다. 1 + 2는 서로 다른 두 입력을 좌우로 분리합니다.
3. 두 막대가 모두 움직이지 않으면 운영체제의 녹음 장치 미터부터 확인합니다. 브라우저에 모노만 표시되면 운영체제나 장치 드라이버에서 두 채널이 제공되는지 확인합니다. 이 앱은 브라우저에 전달된 첫 두 입력 채널에 접근합니다.
4. 신호가 감지되지만 들리지 않으면 MASTER와 운영체제의 기본 출력 장치를 확인합니다. 헤드폰이 인터페이스에 연결되어 있다면 출력 장치도 그 인터페이스로 지정합니다.

## 저지연 모니터링

기타 연결 화면에서 오디오 출력 목록이 보이면 입력과 같은 인터페이스를 선택하고 유선 헤드폰을 연결하세요. 출력 목록이 없는 브라우저는 운영체제의 기본 출력을 사용합니다. 블루투스 출력이나 별도의 소프트웨어 믹서는 지연을 추가할 수 있습니다.

앱은 마이크와 오디오 출력에 최소 지연을 요청합니다. 브라우저가 이를 지원하지 않으면 기본 상호작용 설정으로 동작합니다. AI 모델과 캐비닛은 44.1 kHz에서 동작합니다. 모니터링 화면의 입력, 버퍼, 출력 수치는 브라우저가 제공하는 개별 추정치입니다. 실제 왕복 지연은 루프백 측정이 필요합니다.

노브 입력은 리액트 렌더링 전에 오디오 워크릿으로 보냅니다. 각 처리 블록의 첫 샘플부터 최신 값을 반영하고, 128샘플 동안 부드럽게 전환합니다. 이 전환은 오디오를 모아 두는 대기 시간을 추가하지 않습니다.

## 기능별 코드 위치

| 수정할 대상 | 위치 | 역할 |
|---|---|---|
| 앱 조립과 화면 전환 | src/app | App, 도움말, 출력 미터, 기본 레이아웃 |
| 공통 UI | src/shared/ui | Knob, KnobEditor, Dialog, Icon |
| 공통 동작 | src/shared/hooks | 프레임 갱신, 바깥 클릭 감지 |
| 공용 함수 | src/shared/lib | 숫자 검증, 범위 제한, 파일 다운로드 |
| 앰프 | src/features/amp | 모델 선택, 노브와 바이패스 상태, 앰프 외관 |
| 플레이어 | src/features/player | 파일 읽기, 재생 위치, 반복, 파형 |
| 실시간 입력 | src/features/input | 권한, 장치와 채널 선택, 스트림 해제 |
| 오디오 저장 | src/features/export | WAV 변환, Worker와 진행률 |
| 음향 처리 | src/audio/dsp | LSTM, EQ, 신호 순서와 파라미터 스무딩 |
| 브라우저 오디오 | src/audio/web | AudioContext, AudioWorklet 및 연결 수명 |
| 모델 규격 | src/audio/models | preset 검증과 내장·추가 모델 등록 |
| 추가 앰프 | models/custom | 버전이 명시된 모델 JSON |
| 향후 학습 연동 | training | [Python 내보내기 도구와 규격](training/README.md) |
| 검증 | tests | Vitest 단위 테스트, Playwright 브라우저 테스트 |

### 설계와 확장 순서

React 커스텀 훅이 기능별 상태와 동작을 묶습니다. 예를 들어 노브 동작은 useKnobGesture, 앰프 값은 useAmp, 녹음 파일의 재생 상태는 usePlayer가 담당합니다. 공유할 상태는 App에서 조합하고 필요한 데이터와 콜백만 전달합니다. 브라우저 오디오 객체는 React 렌더링과 별도로 유지합니다.

~~~text
AmpPanel → useAmp → AudioEngine.configure → AudioWorklet → Amp.process → 출력
Player / 기타 입력 → AudioEngine.open → 같은 AudioWorklet
WAV 저장 → RenderWorker → Amp.process → PCM 16비트 파일
Python 결과 → models/custom → parsePreset → 프리셋 목록
~~~

드라이브 입력과 마스터 출력은 모델 전후 레벨, EQ는 모델 뒤의 필터입니다. 실물 앰프 노브 전체를 학습한 모델은 아닙니다. 화면 값 50은 기존 엔진 값 5에 해당합니다. 파형과 미터는 Canvas로 갱신하고 오디오 샘플마다 React 상태를 갱신하지 않습니다.

새 이펙터를 추가할 때 UI와 상태 훅은 src/features/기능명 아래에, 순수 연산은 src/audio/dsp 아래에 둡니다. 파라미터 타입은 src/audio/types.ts에서 정의하고 실시간과 WAV 변환 양쪽에서 호출하는 Amp.process에 적용합니다. 오디오 처리 루프 안에서 객체를 만들거나 파일을 읽지 않도록 합니다. 여러 기능에서 실제로 함께 쓰는 UI와 유틸리티만 shared에 둡니다.

## 빌드와 검증

~~~powershell
npm run typecheck
npm test
npm run build
npm run preview
~~~

빌드 결과는 dist에 생성됩니다. 미리보기 주소는 터미널에 표시됩니다. 원격 배포 시 브라우저 마이크와 AudioWorklet 사용을 위해 HTTPS로 제공합니다.

브라우저 검증은 최초 한 번 `npx playwright install chromium`을 실행하고 `npm run test:e2e`를 실행합니다. 테스트 서버는 별도 포트를 쓰며 가상의 입력 장치로 동작합니다. `$env:TEST_PREVIEW="1"`로 설정한 뒤 다시 실행하면 방금 빌드한 dist를 검사합니다. 기존 데모의 원음과 앰프 세 가지를 저장해 기준 WAV의 해시와 비교합니다. 엔진, 브라우저의 수학 연산 또는 샘플이 달라지면 결과가 달라질 수 있으므로 원인을 먼저 확인하세요.

## 배포

GitHub Pages는 이 공개 저장소의 `gh-pages` 브랜치 루트를 HTTPS로 제공합니다. `main`은 소스 브랜치이며 소스 변경을 푸시해도 운영 사이트가 자동으로 갱신되지 않습니다. 검토와 테스트를 마친 빌드만 게시하세요.

Windows PowerShell에서 첫 갱신 시 프로젝트 루트에서 다음과 같이 별도 작업 폴더를 준비합니다.

~~~powershell
git clone --branch gh-pages --single-branch https://github.com/kimjongwan2209/amp.git ../amp-pages
~~~

갱신할 때마다 `npm ci`, `npm test`, `npm run build`가 모두 통과했는지 확인합니다. 이미 사용 중인 배포 폴더에 미커밋 변경이 있다면 먼저 정리하세요. Git으로 추적하는 자산 중 이전 빌드에만 존재하는 파일도 확인해서 배포 브랜치에서 제외하세요.

~~~powershell
git -C ../amp-pages pull --ff-only
Copy-Item -Path ./dist/* -Destination ../amp-pages -Recurse -Force
git -C ../amp-pages add --all
git -C ../amp-pages diff --cached --stat
git -C ../amp-pages commit -m "Update published build"
git -C ../amp-pages push origin gh-pages
~~~

공개 서버에는 npm run build로 생성한 dist의 내용만 게시합니다. HTTPS가 있어야 브라우저에서 기타 입력을 사용할 수 있습니다. 데모와 개인 녹음은 기기 안에서 재생하고 처리합니다.

내장 앰프 3종은 GuitarML ToneLibrary의 GPL v3 모델입니다. 데모 Midnight Riff는 Karoryfer의 기타 음원을 nbrosowsky의 tonejs-instruments에서 받아 편곡했습니다. 샘플에는 CC BY 3.0이 적용됩니다. 출처와 변경 설명은 [배포 고지](public/credits.txt)를 참고하세요.
