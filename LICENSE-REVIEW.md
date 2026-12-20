# the amp 0918 배포 자료 검토

공개 브랜치에 포함하는 앰프 캡처와 데모를 아래의 고정된 원본 리비전과 대조했습니다. [배포 고지](public/credits.txt)와 [라이선스 원문](public/licenses)은 정적 사이트에도 포함합니다. 여기 기록한 조건은 각 외부 자료에 관한 것입니다. 앱 전체에 별도의 라이선스를 부여하지 않습니다.

## 앰프 캡처 3종

GuitarML [ToneLibrary의 NeuralPi 폴더](https://github.com/GuitarML/ToneLibrary/tree/d32a73f59501713923a6e28cca3343db3470a9b8/NeuralPi)와 [저장소의 GPL v3 원문](https://github.com/GuitarML/ToneLibrary/blob/d32a73f59501713923a6e28cca3343db3470a9b8/LICENSE)을 확인했습니다. 세 파일의 Git blob ID가 모두 원본과 일치합니다.

| 파일 | 원본 Git blob ID |
| --- | --- |
| FenderPrinceton_clean.json | 0e7dd3ed7aa81db95b3e6cf7052332425ebc696c |
| MesaBoogieMk2b_Crunch.json | aba985de2be8798188f35875eb2a92df0017acc0 |
| Soldano_highGain.json | 1e3f011ac7b19e53e73434df41fbfcdd70c142dd |

원본 JSON과 GPL 전문을 함께 재배포합니다. 브라우저는 원본 형식의 데이터를 개별 URL에서 읽습니다. 게인, 톤 스택과 출력 보정은 재생 단계에서 적용합니다. 모델 자체는 수정하지 않았습니다. 앱의 소스, 빌드 설정과 원본 모델을 공개 저장소에서 제공합니다. 향후 가중치를 수정하거나 프로그램에 직접 결합하는 경우 변경 고지, 소스 제공과 결합물의 GPL 적용 범위를 다시 검토하세요.

## 데모 Midnight Riff

[샘플 라이선스](https://github.com/nbrosowsky/tonejs-instruments/blob/622c2f1c32c8cfce4158ddc3eb26e518ddef37e5/README.md#license)는 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/legalcode)입니다. [음원 출처표](https://github.com/nbrosowsky/tonejs-instruments/blob/622c2f1c32c8cfce4158ddc3eb26e518ddef37e5/sample-source-info.txt)는 일렉기타 원작자를 Karoryfer로 명시합니다.

- [원본 폴더](https://github.com/nbrosowsky/tonejs-instruments/tree/622c2f1c32c8cfce4158ddc3eb26e518ddef37e5/samples/guitar-electric)의 E2, Fs2, A2, C3, Ds3, Fs3, A3, C4, Ds4, Fs4 MP3 열 개의 Git blob ID를 편곡에 쓰인 입력 파일과 대조했습니다.
- 원본을 디코딩하고 길이와 음정, 강약을 조절한 뒤 필터링하고 편곡 및 믹싱한 16초 모노 데모입니다. 재생성한 메타데이터 추가 전 WAV의 SHA-256은 73cdddbf23e221f35e2cc0bc18e2c3ed4b97e40463e0b5bb6275e633cc110dee입니다.
- 기존 고지에서 빠진 Karoryfer를 추가했습니다. 데모 파일과 데모의 내보내기 결과에 RIFF LIST/INFO 형식으로 저작자, 출처, 변경 설명 및 라이선스 URL을 넣었습니다. 사용자가 불러온 파일에는 적용하지 않습니다.
- 편집 과정에서 메타데이터가 사라질 수 있습니다. 데모를 다시 게시할 때 [출처 문구](public/credits.txt)의 두 번째 항목과 추가 변경 사항을 함께 표시하세요.

## 다른 자료와 공개 시 검증

- 기본 캐비닛 IR 두 개는 앱에서 생성합니다. 개인 녹음, 사용자 IR과 로컬 추가 모델은 배포하지 않습니다.
- Mr Dafoe의 SIL OFL 1.1 및 React, React DOM, Scheduler의 MIT 고지를 함께 제공합니다.
- npm run build가 끝나면 scripts/verify-release.mjs가 파일 지문과 필수 고지를 확인합니다. 공개 자료를 교체할 때에는 이용 조건을 먼저 검토한 뒤 검증 목록을 갱신하세요.
