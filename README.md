# 우리동네 파이브

<img src="art/logo.webp" width="420" alt="우리동네 파이브 로고">

세로 화면 3D 애니메이션 풋살 게임. 설치나 빌드 없이 `index.html`을 웹 서버로 열면 바로 실행됩니다.

- `js/match.js` 경기 엔진(물리, AI, 선택지) · `js/view.js` 3D 화면과 카메라 · `js/cine.js` 필살기 컷신 · `js/reel.js` 선수 애니메이션
- `js/player.js`, `js/body-data.js`, `js/mocap.js` 캐릭터 모델과 동작 · `js/stadium.js` 경기장 4곳
- `js/ui.js`, `js/lobby.js`, `js/main.js` 메뉴, 로비, 진행과 조작 · `js/story.js`, `js/season.js`, `js/data.js` 24경기 일정, 대사, 수치
- `js/kits.js` 유니폼 디자인 · `js/hair.js` 머리 모양 · `art/bg/` 경기장 배경(Blender로 직접 제작)
- `classic/` 이전 버전

키보드: 방향키 또는 WASD 이동, J 슛·압박, K 패스·발 뻗기, L 개인기·슬라이딩, I 교체, Space 필살기·이글 아이, 1~4 선택지.

## 출처

- 캐릭터 몸 모델 원본: VRoid Studio 샘플 "Sakurada Fumiriya", "HairSample_Male" (CC0)
- 동작: The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- three.js (MIT), Paperlogy (SIL OFL 1.1)
