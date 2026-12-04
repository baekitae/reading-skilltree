# 독서 스킬트리

밑줄 그은 문장과 깨달음이 숲 → 가지 → 스킬로 자라는 독서 기록 앱.
저장과 로그인은 Supabase, AI 정리와 표지 검색은 Supabase Edge Functions(rst-ai, rst-book-search)를 씁니다.

## 구조
- `index.html`, `app.css`
- `js/core.js` 공통 도구·예시 데이터·상태 · `js/store.js` 저장소(Claude 사이트 / Supabase / 브라우저) · `js/tree.js` 숲·가지 모델과 그리기, 가지 잇기 · `js/notes.js` 기록 서랍·추가 · `js/reader.js` EPUB·PDF 리더 · `js/features.js` 코치·글쓰기·퀘스트·리포트·공유 카드 · `js/data.js` 되돌리기·중복·내보내기·사용량 · `js/shelf.js` 읽는 중·다 읽은 책장 · `js/quick.js` 빠른 기록 버튼 · `js/groups.js` 독서 모임(감상 피드·AI 생각 지도) · `js/tabs.js` 탭과 낮·밤 테마 · `js/main.js` 이벤트와 시작
- `supabase/` 데이터베이스 스키마(`schema.sql`, 독서 모임은 `groups.sql`)와 Edge Functions
- `tests/` Playwright 자동 테스트 (`python -m pytest tests -q`)
