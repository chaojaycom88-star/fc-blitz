# 우리동네 파이브

<img src="art/logo.webp" width="420" alt="우리동네 파이브 로고">

세로 화면 3D 애니메이션 풋살 게임. 설치나 빌드 없이 `index.html`을 웹 서버로 열면 바로 실행됩니다.

- `js/match.js` 경기 엔진(물리, AI, 선택지) · `js/view.js` 3D 화면과 카메라 · `js/cine.js` 필살기 컷신 · `js/reel.js` 선수 애니메이션
- `js/player.js`, `js/body-data.js`, `js/mocap.js` 캐릭터 모델과 동작 · `js/stadium.js` 경기장 6곳
- `js/ui.js`, `js/lobby.js`, `js/main.js` 메뉴, 로비, 진행과 조작 · `js/story.js`, `js/season.js`, `js/data.js` 경기 일정, 대사, 수치 · `js/rvult.js` 라이벌 전용 필살기(컷신, 경기장 효과) · `js/growth.js` 선수 성장(레벨, 성장 방향, 필살기 단계, 합체 필살기) · `js/coach.js` 감독 레벨 보상 · `js/tactics.js` 세부 지시, 선수 역할, 상황별 작전, 즉석 지시, 전술 강화 · `js/memory.js` 여는 이야기와 추억 앨범(3D 회상 장면) · `js/tales.js` 선수별 개인 이야기(장면, 갈림길, 경기 목표, 보상) · `js/rival.js` 라이벌 이야기(재대결 규칙, 맞대결, 유니폼 교환, 올스타전) · `js/worldcup.js` 풋살 월드컵(아시아 예선 리그, 본선, 국기, 국가대표 유니폼)
- `js/drama.js` 이야기 경기(하프타임 대화, 정전, 마지막 슛·선방)
- `js/kits.js` 유니폼 디자인 · `js/hair.js` 머리 모양 · `art/bg/` 경기장 배경(Blender로 직접 제작)
- `classic/` 이전 버전

## 안드로이드 앱

[APK 내려받기](https://github.com/chaojaycom88-star/fc-blitz/raw/claude/mobile-game-v2/download/woori-five.apk) (Android 7 이상, 인터넷 없이 실행)

- `android/` 앱 소스. 게임 파일을 APK에 담아 전체 화면 웹뷰로 실행합니다.
- 다시 만들기: `KEYSTORE=서명키 KEYPASS=비밀번호 android/build.sh 13 1.0.12 download/woori-five.apk` (번호는 매번 올리기). 같은 서명 키로 만들어야 기존 앱 위에 업데이트됩니다. 서명 키는 저장소에 올리지 않습니다.

키보드: 방향키 또는 WASD 이동, J 슛·압박, K 패스·발 뻗기, L 개인기·슬라이딩, I 선수변경, Shift를 누른 채 K를 떼면 로빙·크로스, J를 떼면 칩샷, Space 필살기·이글 아이, 1~4 선택지.

## 출처

- 캐릭터 몸 모델 원본: VRoid Studio 샘플 "Sakurada Fumiriya", "HairSample_Male", "Sendagaya Shino" (CC0, 머리 모양 포함)
- 동작: The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- three.js (MIT), Paperlogy (SIL OFL 1.1)
