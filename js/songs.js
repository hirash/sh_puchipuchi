// おんがくモードの曲（どれも著作権の切れた昔の曲。メロディだけを使う）
// 書き方: "音名オクターブ:長さ(拍)" をスペース区切り。"|" はフレーズの区切り（画面下の楽譜の すき間）
// 音名は ド=C レ=D ミ=E ファ=F ソ=G ラ=A シ=B。C4 が まんなかのド。
// シャープは F#4、フラットは Bb4 のように書く（フラットは半音下の音のシャープとして表示）。
(function () {
  const SONGS = [
    {
      id: 'silent-night',
      name: 'きよしこの夜',
      bpm: 110,
      score: `
        G4:1.5 A4:.5 G4:1 E4:3 | G4:1.5 A4:.5 G4:1 E4:3 |
        D5:2 D5:1 B4:3 | C5:2 C5:1 G4:3 |
        A4:2 A4:1 C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 E4:3 |
        A4:2 A4:1 C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 E4:3 |
        D5:2 D5:1 F5:1.5 D5:.5 B4:1 | C5:3 E5:3 |
        C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 | C4:6`,
    },
    {
      id: 'twinkle',
      name: 'きらきらぼし',
      bpm: 120,
      score: `
        C4 C4 G4 G4 A4 A4 G4:2 | F4 F4 E4 E4 D4 D4 C4:2 |
        G4 G4 F4 F4 E4 E4 D4:2 | G4 G4 F4 F4 E4 E4 D4:2 |
        C4 C4 G4 G4 A4 A4 G4:2 | F4 F4 E4 E4 D4 D4 C4:2`,
    },
    {
      id: 'frog',
      name: 'かえるのうた',
      bpm: 120,
      score: `
        C4 D4 E4 F4 E4 D4 C4:2 | E4 F4 G4 A4 G4 F4 E4:2 |
        C4:2 C4:2 C4:2 C4:2 |
        C4:.5 C4:.5 D4:.5 D4:.5 E4:.5 E4:.5 F4:.5 F4:.5 E4 D4 C4:2`,
    },
    {
      id: 'mary',
      name: 'メリーさんのひつじ',
      bpm: 120,
      score: `
        E4:1.5 D4:.5 C4 D4 E4 E4 E4:2 | D4 D4 D4:2 | E4 G4 G4:2 |
        E4:1.5 D4:.5 C4 D4 E4 E4 E4 E4 | D4 D4 E4 D4 C4:4`,
    },
    {
      id: 'joy',
      name: 'よろこびのうた',
      bpm: 120,
      score: `
        E4 E4 F4 G4 G4 F4 E4 D4 | C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 |
        E4 E4 F4 G4 G4 F4 E4 D4 | C4 C4 D4 E4 D4:1.5 C4:.5 C4:2`,
    },
    {
      id: 'jingle',
      name: 'ジングルベル',
      bpm: 140,
      score: `
        E4 E4 E4:2 E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 E4:4 |
        F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 D4:2 G4:2 |
        E4 E4 E4:2 E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 E4:4 |
        F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 C4:4`,
    },
    {
      id: 'deck-the-halls',
      name: 'ひいらぎかざろう',
      bpm: 130,
      score: `
        G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 |
        G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 |
        D4:1.5 E4:.5 F4 D4 E4:1.5 F4:.5 G4 D4 | E4:.5 F#4:.5 G4 A4:.5 B4:.5 C5 B4 A4 G4:2 |
        G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 | A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4 D4 C4:2`,
    },
  ];

  const LETTER = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

  // "G4" → ド(C4)=0 から数えた白鍵の番号（C5=7, D5=8, B3=-1 ...）。シャープは +0.5（F#4=3.5）
  function noteIndex(name) {
    const m = /^([A-G])([#b]?)(\d)$/.exec(name);
    if (!m) throw new Error('bad note: ' + name);
    const base = LETTER[m[1]] + (Number(m[3]) - 4) * 7;
    return m[2] === '#' ? base + 0.5 : m[2] === 'b' ? base - 0.5 : base;
  }

  // 楽譜の文字列を [{ idx, beats, phraseStart }] にする
  function parse(score) {
    const notes = [];
    let phraseStart = true;
    for (const tok of score.trim().split(/\s+/)) {
      if (tok === '|') { phraseStart = true; continue; }
      const [n, len] = tok.split(':');
      notes.push({ idx: noteIndex(n), beats: len ? Number(len) : 1, phraseStart });
      phraseStart = false;
    }
    return notes;
  }

  for (const s of SONGS) s.notes = parse(s.score);

  self.SONGS = SONGS;
})();
