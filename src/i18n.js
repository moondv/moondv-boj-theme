// Codeforces 테마에서 메뉴, 표 제목 같은 기본 글자만 영어로 바꾼다. 문제 본문과 글 내용은 건드리지 않는다.
const EN = {
  '문제': 'Problems', '문제집': 'Workbooks', '대회': 'Contests', '채점 현황': 'Status', '랭킹': 'Ranking', '게시판': 'Board', '그룹': 'Groups', '더 보기': 'More',
  '전체 문제': 'All problems', '문제 출처': 'Sources', '단계별로 풀어보기': 'Step by step', '알고리즘 분류': 'Tags', '추가된 문제': 'New problems', '문제 순위': 'Problem ranking',
  '푼 사람이 한 명인 문제': 'Solved by one', '맞은 사람이 한 명인 문제': 'Solved by one', '아무도 못 푼 문제': 'Unsolved by all', '최근 제출된 문제': 'Recently submitted', '최근 풀린 문제': 'Recently solved', '랜덤': 'Random',
  '안 푼 문제 랜덤': 'Random unsolved', '전체 문제 랜덤': 'Random from all', '출처': 'Source', '한국정보올림피아드': 'KOI', '한국정보올림피아드시․도지역본선': 'KOI Regional', '전국 대학생 프로그래밍 대회 동아리 연합': 'UCPC', '대학교 대회': 'University contests', '카카오 코드 페스티벌': 'Kakao Code Festival',
  '재채점 기록': 'Rejudges', '블로그': 'Blog', '도움말': 'Help',
  '회원가입': 'Register', '로그인': 'Login', '로그아웃': 'Logout', '설정': 'Settings', '정보 수정': 'Settings',
  '제출': 'Submit', '맞힌 사람': 'Solvers', '숏코딩': 'Shortest', '재채점 결과': 'Rejudges', '질문 게시판': 'Questions', '내 제출': 'My submissions', '난이도 기여': 'Votes', '강의': 'Lectures',
  '전체': 'All', '단계': 'Steps', '분류': 'Tags', '공지': 'Notice', '자유': 'Free', '질문': 'Questions', '오타/오역/요청': 'Typos', '게시판 공지': 'Board notice', '홍보': 'Promotion', '업데이트': 'Updates', '글쓰기': 'Write', '질문 도움말': 'How to ask', '자주묻는 질문': 'FAQ',
  '유저': 'Users', '일': 'Day', '주': 'Week', '월': 'Month', '연': 'Year', '기여': 'Contribution', '학교/회사': 'Organizations', '공식': 'Official', '캘린더': 'Calendar', '외부': 'External', '연습': 'Practice', '대회 개최': 'Host', '인기': 'Popular', '시리즈': 'Series', '새로운 글': 'New posts', '추가된 한국어 문제': 'New Korean problems', '추가된 영어 문제': 'New English problems', '찾기': 'Find', '더 읽기': 'Read more', '댓글 쓰기': 'Comment', '목록보기': 'All posts', '최신 글': 'Recent posts', '공개': 'Public', '비밀번호 찾기': 'Password recovery', '뉴스': 'News', '메인': 'Main', '스코어보드': 'Standings', '통계': 'Statistics', '검색 결과': 'Results',
  '제출 번호': '#', '번호': '#', '아이디': 'Who', '결과': 'Verdict', '메모리': 'Memory', '시간': 'Time', '채점 서버': 'Server', '언어': 'Lang', '코드 길이': 'Length', '제출한 시간': 'When', '제출한 사람': 'Submitters', '평균 시도': 'Avg. tries', '시도': 'Tries',
  '시간 제한': 'Time limit', '메모리 제한': 'Memory limit', '정답': 'Accepted', '정답 비율': 'Ratio', '제목': 'Title', '문제 제목': 'Name', '정보': 'Info', '카테고리': 'Category', '글쓴이': 'Author', '댓글': 'Comments', '작성일': 'When', '등수': 'Rank', '상태 메시지': 'Status message', '맞은 문제': 'Solved',
  '맞았습니다': 'Accepted', '출력 형식': 'Presentation error', '틀렸습니다': 'Wrong answer', '시간 초과': 'Time limit exceeded', '메모리 초과': 'Memory limit exceeded', '출력 초과': 'Output limit exceeded', '런타임 에러': 'Runtime error', '컴파일 에러': 'Compilation error', '채점 불가': 'Not judged',
  '만든 사람': 'Author', '진행도': 'Progress', '총 문제': 'Total', '하위 출처': 'Subsources', '채점 가능한 문제': 'Judgeable', '설명': 'Description', '내가 맞은 문제': 'Solved by me', '대회 이름': 'Name', '우승': 'Winner', '준우승': 'Runner-up', '시작': 'Start', '종료': 'End', '상태': 'State', '재채점 번호': '#', '이유': 'Reason', '전': 'Before', '후': 'After',
  '입력': 'Input', '출력': 'Output', '제한': 'Constraints', '힌트': 'Note', '비슷한 문제': 'Similar problems', '서브태스크': 'Subtasks', '대회 운영': 'Managers', '문제 검수': 'Testers', '대회 참가자': 'Participants',
  '검색': 'Search', '복사': 'Copy', '적용': 'Apply', '초기화': 'Reset', '닫기': 'Close', '옵션': 'Options', '비교': 'Compare', '코드': 'Code', '첫 페이지': 'First', '이전 페이지': 'Prev', '다음 페이지': 'Next',
  '다국어': 'Multilingual', '스페셜 저지': 'Special judge', '해결': 'Solved', '원문': 'Original', '한국어': 'Korean', '영어': 'English',
  'BOJ 소개': 'About BOJ', '소개': 'About', '대회 출처': 'Contest sources', '도움말 홈': 'Help', '채점 환경·재채점': 'Judging', '문제 스타일': 'Problem style', '언어·컴파일 옵션': 'Languages', '문제집·통계': 'Workbooks', '이용 규칙': 'Rules', '서비스 약관': 'Terms', '개인정보처리방침': 'Privacy', '공지사항': 'Notices',
  '맞았습니다!!': 'Accepted', '시도했지만 맞지 못한 문제': 'Tried but unsolved', '맞았지만 만점을 받지 못한 문제': 'Partially solved', '만든 문제집': 'Workbooks', '학교/회사 랭킹': 'Organization rank', '만든 문제': 'Authored', '번역한 문제': 'Translated'
};
// 같은 말이라도 문제 본문 소제목에서는 뜻이 달라진다.
const EN_HEADING = { '문제': 'Statement', '출처': 'Source', '제한': 'Constraints' };
const EN_TH = { '문제': 'Problem', '제출': 'Submits', '맞힌 사람': 'Solved by' };
const EN_FORM = { '로그인': 'Login into BOJ', '회원가입': 'Register in BOJ', '아이디': 'Handle', '비밀번호': 'Password', '비밀번호 (확인)': 'Confirm password', '이메일': 'Email', '학교/회사 또는 소속': 'Organization', '상태 메시지 (다른 사람에게 보이고 싶은 한마디)': 'Status message', '로그인 상태 유지': 'Remember me' };
const EN_RESULT = { ac: 'Accepted', pe: 'Presentation error', wa: 'Wrong answer', tle: 'Time limit exceeded', mle: 'Memory limit exceeded', ole: 'Output limit exceeded', rte: 'Runtime error', ce: 'Compilation error', judging: 'Running', compile: 'Compiling', wait: 'In queue' };

const toEnglish = (text, node) => {
  const form = node.parentElement?.closest('.reg-header h2, .reg-page label, .form-horizontal label');
  if (form && Object.hasOwn(EN_FORM, text)) return EN_FORM[text];
  const own = node.parentElement?.closest('.headline') ? EN_HEADING : node.parentElement?.closest('th') ? EN_TH : null;
  if (own?.[text]) return own[text];
  if (Object.hasOwn(EN, text)) return EN[text];
  let m;
  if ((m = text.match(/^예제 입력\s*(\d*)$/))) return `Sample Input ${m[1]}`.trim();
  if ((m = text.match(/^예제 출력\s*(\d*)$/))) return `Sample Output ${m[1]}`.trim();
  if ((m = text.match(/^(\d+)번$/)) && node.parentElement?.closest('.nav-pills')) return `Problem ${m[1]}`;
  return null;
};

Arin.translate = (on) => {
  const areas = '.header .nav, .loginbar, .content .nav-pills, .content .nav-tabs, .content th, .headline, .thumb-headline, .panel-title, .content button, .content .btn, .content .btn-u, .problem-label, .label, .footer .simple-list, .footer-info-links, .content .text-center>a, .arin-switch, .arin-second, .breadcrumbs h1, .reg-header h2, .reg-page [class*="col-"]>label, .reg-page .checkbox label, .form-horizontal .control-label, .list-group-item, .related-search, .search-block-v2 h2, .content .magazine-page';
  for (const area of document.querySelectorAll(areas)) {
    if (area.closest('.problem-text, .CodeMirror, .arin-groups')) continue;
    const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode()); ) {
      if (on) {
        const text = node.data.replace(/ /g, ' ').trim();
        const en = text && node.arinKo === undefined ? toEnglish(text.replace(/\s+/g, ' '), node) : null;
        if (en === null || node.parentElement.closest('.username, .arin-groups')) continue;
        node.arinKo = node.data;
        node.data = node.data.replace(node.data.trim(), en);
      } else if (node.arinKo !== undefined) {
        node.data = node.arinKo;
        delete node.arinKo;
      }
    }
  }
};
