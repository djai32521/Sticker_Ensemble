/* 연주자·곡·공연·주문 규칙. DOM을 쓰지 않아 node에서 풀이 수를 검사할 수 있다. */
(function (g) {
  const M = (id, ko, en, iko, ien, role, fam, vol) => ({ id, name: { ko, en }, inst: { ko: iko, en: ien }, role, fam, vol });
  const PLAYERS = [
    M("drum", "곰 둥둥", "Dundun Bear", "드럼", "Drum kit", "beat", "perc", 3),
    M("bass", "고래 웅웅", "Hum Whale", "더블베이스", "Double bass", "bass", "string", 2),
    M("piano", "문어 통통", "Tinkle Octopus", "피아노", "Piano", "chord", "key", 2),
    M("violin", "고양이 켜켜", "Bow Cat", "바이올린", "Violin", "melody", "string", 2),
    M("flute", "여우 호호", "Breezy Fox", "플루트", "Flute", "melody", "wind", 1),
    M("trumpet", "수탉 빰빰", "Brassy Rooster", "트럼펫", "Trumpet", "melody", "wind", 3),
    M("shaker", "무당벌레 칙칙", "Chika Ladybug", "마라카스", "Maracas", "beat", "perc", 1),
    M("uke", "고슴도치 팅팅", "Plinky Hedgehog", "우쿨렐레", "Ukulele", "chord", "string", 1),
    M("conga", "개구리 통가", "Conga Frog", "콩가", "Congas", "beat", "perc", 2),
    M("tuba", "하마 뿜뿜", "Oompah Hippo", "튜바", "Tuba", "bass", "wind", 3),
    M("accordion", "양 붕붕", "Squeeze Sheep", "아코디언", "Accordion", "chord", "key", 3),
    M("xylo", "펭귄 또롱", "Plink Penguin", "실로폰", "Xylophone", "melody", "perc", 1),
  ];
  const P = Object.fromEntries(PLAYERS.map((p) => [p.id, p]));
  const START = 5; // 처음 가진 스티커 수, 이후 공연을 통과할 때마다 한 장

  /* 곡: mel은 8분음표 한 칸에 한 글자. 숫자=음계 도수, z=-1 y=-2 x=-3, '-'=이어짐, '.'=쉼 */
  const T = (bpm, key, mode, chords, mel, meter = 4) => ({ bpm, key, mode, chords, mel, meter });
  const TUNES = {
    seesaw: T(104, 60, "major", [0, 3, 4, 0], ["4-2-4-2-", "3-5-4-..", "4321z-1-", "0---0-.."]),
    market: T(126, 65, "major", [0, 5, 3, 4], ["0.024.42", "5.542-0-", "3.356.53", "4---4..."]),
    quiet: T(84, 62, "major", [0, 2, 3, 4], ["2---4-3-", "2---1-0-", "3---5-4-", "4-3-1---"]),
    camp: T(112, 67, "major", [0, 0, 3, 4], ["0-2-4---", "4-5-4-2-", "5-3-5---", "4-3-2-1-"]),
    beach: T(120, 64, "mix", [0, 6, 3, 0], ["4..4.4-2", "3..3.1--", "5..5.4-3", "4-2-0---"]),
    parade: T(116, 58, "major", [0, 4, 3, 4], ["0-0-4-4-", "6-54-2--", "5-5-3-5-", "4-3-1---"]),
    waltz: T(148, 62, "minor", [0, 3, 4, 0], ["4---32", "3---10", "1-z-1-", "0-----"], 3),
    night: T(96, 57, "minor", [0, 5, 2, 6], ["4-..7-6-", "5---4-2-", "4-..6-4-", "3-2-1---"]),
    rain: T(100, 60, "dorian", [0, 3, 0, 4], ["0.2.3.4.", "6-5-3---", "4.3.2.0.", "1---4---"]),
    finale: T(132, 62, "major", [0, 4, 5, 3], ["4-4-5-7-", "8-7-6-4-", "9-8-7-4-", "5-7-8---"]),
  };

  const sum = (a) => a.reduce((s, id) => s + P[id].vol, 0);
  const at = (a, id) => a.indexOf(id);
  const mid = (a) => a[(a.length - 1) / 2];
  const OK = {
    role: (o, a) => a.filter((x) => P[x].role === o.v).length >= (o.n || 1),
    fam: (o, a) => a.filter((x) => P[x].fam === o.v).length >= (o.n || 1),
    nofam: (o, a) => !a.some((x) => P[x].fam === o.v),
    max: (o, a) => sum(a) <= o.n,
    min: (o, a) => sum(a) >= o.n,
    adj: (o, a) => at(a, o.a) >= 0 && at(a, o.b) >= 0 && Math.abs(at(a, o.a) - at(a, o.b)) === 1,
    first: (o, a) => P[a[0]].fam === o.v,
    last: (o, a) => P[a[a.length - 1]].fam === o.v,
    mid: (o, a) => a.length % 2 === 1 && P[mid(a)].fam === o.v,
    sound: (o, a) => a.includes(o.id),
    ramp: (o, a) => a.every((x, i) => !i || P[x].vol >= P[a[i - 1]].vol),
    mix: (o, a) => a.every((x, i) => !i || P[x].fam !== P[a[i - 1]].fam),
    all4: (o, a) => new Set(a.map((x) => P[x].role)).size === 4,
  };
  const ok = (o, a) => OK[o.t](o, a);

  const C = (id, ko, en, sky, tune, seats, orders) => ({ id, title: { ko, en }, sky, tune, seats, orders });
  const CONCERTS = [
    C(1, "동네 놀이터", "The Playground", "noon", "seesaw", 3, [{ t: "role", v: "beat" }, { t: "role", v: "bass" }, { t: "sound", id: "flute" }]),
    C(2, "아침 시장", "Morning Market", "dawn", "market", 3, [{ t: "min", n: 8 }, { t: "role", v: "chord" }, { t: "mid", v: "wind" }]),
    C(3, "도서관 앞뜰", "Library Lawn", "noon", "quiet", 3, [{ t: "max", n: 4 }, { t: "sound", id: "piano" }, { t: "first", v: "perc" }]),
    C(4, "캠핑장 모닥불", "Campfire", "dusk", "camp", 4, [{ t: "fam", v: "string", n: 2 }, { t: "adj", a: "shaker", b: "uke" }, { t: "ramp" }, { t: "sound", id: "trumpet" }]),
    C(5, "바닷가 파라솔", "Beach Parasols", "noon", "beach", 4, [{ t: "fam", v: "perc", n: 2 }, { t: "mix" }, { t: "sound", id: "violin" }, { t: "nofam", v: "key" }]),
    C(6, "마을 행진", "Village Parade", "dawn", "parade", 4, [{ t: "fam", v: "wind", n: 2 }, { t: "min", n: 11 }, { t: "last", v: "string" }, { t: "mix" }]),
    C(7, "공원 왈츠", "Waltz in the Park", "dusk", "waltz", 5, [{ t: "all4" }, { t: "mid", v: "key" }, { t: "sound", id: "accordion" }, { t: "max", n: 9 }]),
    C(8, "옥상 밤공연", "Rooftop Night", "night", "night", 5, [{ t: "sound", id: "xylo" }, { t: "sound", id: "conga" }, { t: "mix" }, { t: "fam", v: "string", n: 2 }, { t: "first", v: "wind" }]),
    C(9, "비 갠 골목", "After the Rain", "dawn", "rain", 5, [{ t: "ramp" }, { t: "all4" }, { t: "sound", id: "tuba" }, { t: "max", n: 8 }, { t: "adj", a: "uke", b: "xylo" }]),
    C(10, "별빛 대축제", "Starlight Festival", "night", "finale", 5, [{ t: "min", n: 12 }, { t: "all4" }, { t: "mix" }, { t: "mid", v: "key" }, { t: "sound", id: "conga" }]),
  ];

  /* 가능한 배치를 모두 세어 난이도를 확인 */
  function solve(roster, seats, orders) {
    let n = 0, total = 0, first = null;
    const used = new Set(), cur = [];
    (function rec() {
      if (cur.length === seats) { total++; if (orders.every((o) => ok(o, cur))) { n++; first = first || cur.slice(); } return; }
      for (const id of roster) if (!used.has(id)) { used.add(id); cur.push(id); rec(); cur.pop(); used.delete(id); }
    })();
    return { n, total, first };
  }
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const shuffle = (a, r = Math.random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 정답 배치를 먼저 뽑고 그 배치에서 참인 주문만 내므로 항상 풀 수 있다 */
  function generate(level, r = Math.random) {
    const seats = level < 3 ? 3 : level < 7 ? 4 : 5, want = Math.min(5, 3 + Math.floor(level / 4));
    const target = shuffle(PLAYERS.map((p) => p.id), r).slice(0, seats), v = sum(target), fams = ["perc", "string", "wind", "key"], roles = ["beat", "bass", "chord", "melody"];
    const two = shuffle(target, r), pool = [{ t: "sound", id: two[0] }, { t: "sound", id: two[1] }];
    for (const f of fams) { const n = target.filter((x) => P[x].fam === f).length; if (!n) pool.push({ t: "nofam", v: f }); if (n > 1) pool.push({ t: "fam", v: f, n }); }
    for (const x of roles) { const n = target.filter((y) => P[y].role === x).length; if (n) pool.push({ t: "role", v: x, n }); }
    pool.push(v <= seats * 2 ? { t: "max", n: v } : { t: "min", n: v });
    const i = Math.floor(r() * (seats - 1)); pool.push({ t: "adj", a: target[i], b: target[i + 1] });
    pool.push({ t: "first", v: P[target[0]].fam }, { t: "last", v: P[target[seats - 1]].fam });
    if (seats % 2) pool.push({ t: "mid", v: P[mid(target)].fam });
    for (const t of ["ramp", "mix", "all4"]) if (OK[t]({}, target)) pool.push({ t });
    const orders = [], seen = new Set();
    for (const o of shuffle(pool, r)) { const k = o.t === "sound" ? "sound" + o.id : ["max", "min"].includes(o.t) ? "vol" : o.t; if (orders.length < want && !seen.has(k)) { seen.add(k); orders.push(o); } }
    return { id: 0, sky: pick(["dawn", "noon", "dusk", "night"], r), tune: pick(Object.keys(TUNES), r), seats, orders, target };
  }
  /* 라이브 신호: 정답이 정확히 한 명인 것만, 세 번 모두 다른 자리 */
  function cues(a, r = Math.random) {
    const c = [];
    for (const k of ["fam", "role"]) for (const v of new Set(a.map((x) => P[x][k]))) if (a.filter((x) => P[x][k] === v).length === 1) c.push({ t: k, v, seat: a.findIndex((x) => P[x][k] === v) });
    const vs = a.map((x) => P[x].vol), mx = Math.max(...vs), mn = Math.min(...vs);
    if (vs.filter((x) => x === mx).length === 1) c.push({ t: "loud", seat: vs.indexOf(mx) });
    if (vs.filter((x) => x === mn).length === 1) c.push({ t: "soft", seat: vs.indexOf(mn) });
    a.forEach((x, i) => c.push({ t: "inst", v: x, seat: i }));
    const out = [];
    for (const q of shuffle(c, r)) if (out.length < 3 && !out.some((o) => o.seat === q.seat)) out.push(q);
    return out;
  }
  g.RULES = { PLAYERS, P, START, TUNES, CONCERTS, ok, sum, solve, generate, cues, shuffle };
})(typeof window === "undefined" ? globalThis : window);
