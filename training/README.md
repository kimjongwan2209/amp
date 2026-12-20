# Python 학습 결과 연결

학습 코드는 나중에 이 폴더에 추가할 수 있습니다. 현재 구현한 범위는 학습이 끝난 가중치의 검증과 내보내기, 브라우저 연동입니다. 브라우저 개발에는 Python이나 GPU가 필요 없습니다.

## 기존 모델로 연동 시험하기

프로젝트 루트에서 Python 3.10 이상으로 다음 명령을 실행합니다. 별도 패키지가 필요 없습니다. Windows에서 Python 명령이 Microsoft Store로 연결된다면 설치한 인터프리터 경로를 쓰거나 Python 런처를 사용하세요.

~~~powershell
py -3 training/export_model.py models/FenderPrinceton_clean.json --id studio-clean --name "Studio Clean" --sample-rate 44100 --level 1.65
npm run dev
~~~

내보낸 models/custom/studio-clean.json이 모델 메뉴에 추가됩니다. 이 예제는 내장 가중치를 다시 포장하므로 Princeton Clean과 같은 소리가 납니다. 기존 파일은 덮어쓰지 않으며 새 ID가 필요합니다. 예제 파일을 models/custom 밖으로 옮기면 목록에서 빠집니다. 공개 빌드는 이 폴더를 제외합니다.

## 학습 엔진이 맞춰야 할 형식

- 현재 규격은 `riffroom.neuralpi.v1`입니다. 44,100 Hz 모노, 입력 1, 은닉 20, 단방향 한 층 LSTM, 선형 출력 1, 입력 잔차 연결을 사용합니다. 다른 구조나 .nam 파일은 변환 없이 읽을 수 없습니다.
- 입력 파일은 model_data와 state_dict를 가진 JSON입니다. 필드명과 배열 차원은 export_model.py의 ARCHITECTURE 및 SHAPES, 브라우저는 src/audio/models/contract.ts에서 확인할 수 있습니다.
- PyTorch를 도입하면 `rec`과 `lin`이라는 이름의 모듈을 사용하거나 키를 매핑하세요. 가중치를 JSON으로 바꿀 때는 `{k: v.detach().cpu().tolist() for k, v in model.state_dict().items()}`로 변환할 수 있습니다. 게이트 순서는 입력·망각·후보·출력입니다. y는 입력 x에 lin(h)를 더한 값입니다.
- 출력 파일에는 format, id, name, detail, sampleRate, level, network가 들어갑니다. level은 모델 출력에 적용하는 선형 배율이며 0보다 크고 4 이하입니다. 새 장비는 작은 값으로 시작하고 검증용 DI에서 출력 레벨을 점검하세요.
- 새 아키텍처나 샘플레이트를 지원하려면 형식 버전을 분리하고 Python 내보내기, TypeScript 검증, 실제 추론 코드와 테스트를 함께 확장해야 합니다.
- 추가 모델은 개발 서버에서만 읽습니다. 학습 녹음과 체크포인트는 브라우저가 접근하는 폴더 밖에서 관리하세요.

## 선택적 통합 테스트

~~~powershell
$env:RIFFROOM_PYTHON = py -3 -c "import sys; print(sys.executable)"
npm test
~~~

온전한 가중치가 왕복하는지, 잘못된 샘플레이트와 파일 덮어쓰기를 차단하는지 확인합니다. 이 환경변수를 지정하지 않으면 Python 연동 테스트만 건너뜁니다.
