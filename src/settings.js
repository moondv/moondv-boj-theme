const DEFAULTS = {
  theme: 'dark',
  wide: false,
  round: false,
  retro: false,
  tier: true,
  avatar: true,
  myId: '',
  avatarData: '',
  problemLabel: 'number',
  showCode: true,
  lastPercent: true,
  search: true,
  font: '',
  codeFont: '',
  webFont: false,
  resultText: {}
};
const THEMES = { dark: '다크', white: '화이트', original: '백준 기본' };
// 없어진 테마가 저장돼 있으면 가까운 테마로 바꿔 쓴다.
const themeOf = (name) => (Object.hasOwn(THEMES, name) ? name : name === 'arin' ? 'white' : 'dark');
// 채점 결과 기본 문구. 설정에서 칸을 비우면 빈 값이 저장되고, 그때는 백준 원래 문구가 나온다.
const RESULT_TEXT = {
  ac: '맞았네요,, 아쉽다',
  pac: '반만 맞았죠~',
  pe: '답은 맞는데 모양이 틀렷죠~',
  wa: '틀렷죠~',
  tle: '너무 느리죠~',
  mle: '메모리 다 먹었죠~',
  ole: '말이 너무 많죠~',
  rte: '터졌죠~',
  ce: '컴파일도 안 되죠~',
  judging: '두근두근 채점 중',
  wait: '줄 서는 중'
};
