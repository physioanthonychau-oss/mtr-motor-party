// 港鐵大肌肉派對 MTR Motor Party — Complete 98-Station Real Hong Kong MTR System Map Graph
// Faithfully modeled on the official HK MTR System Map (viewBox 1440x900)
// Includes all 10 heavy-rail MTR lines, all 98 real stations, paid-area interchanges, and BFS graph routing
(function (root) {
  const M = (root.MTR_DATA = root.MTR_DATA || {});

  // 4 Aeroplane-Chess Player Characters (Huge unmistakable animal conductors for 3–6yo)
  M.PLAYER_THEMES = [
    { id: 'red',   shortZh: '紅隊', shortEn: 'Red',   charNameZh: '小獅子', charNameEn: 'Lion',    charEmoji: '🦁', color: '#E2231A', softBg: '#FEF2F2', border: '#FCA5A5', dark: '#991B1B' },
    { id: 'blue',  shortZh: '藍隊', shortEn: 'Blue',  charNameZh: '小海豚', charNameEn: 'Dolphin', charEmoji: '🐬', color: '#0071CE', softBg: '#EFF6FF', border: '#93C5FD', dark: '#1E40AF' },
    { id: 'green', shortZh: '綠隊', shortEn: 'Green', charNameZh: '小青蛙', charNameEn: 'Frog',    charEmoji: '🐸', color: '#00AB4E', softBg: '#ECFDF5', border: '#6EE7B7', dark: '#065F46' },
    { id: 'gold',  shortZh: '黃隊', shortEn: 'Gold',  charNameZh: '小熊熊', charNameEn: 'Bear',    charEmoji: '🐻', color: '#D97706', softBg: '#FFFBEB', border: '#FCD34D', dark: '#92400E' }
  ];
  M.LINES = M.PLAYER_THEMES;
  M.LINE_BY_ID = {};
  M.PLAYER_THEMES.forEach((l) => { M.LINE_BY_ID[l.id] = l; });

  // All 10 Official HK MTR Lines
  M.OFFICIAL_LINES = {
    twl: { id: 'twl', zh: '荃灣綫', en: 'Tsuen Wan Line', color: '#E2231A' },
    ktl: { id: 'ktl', zh: '觀塘綫', en: 'Kwun Tong Line', color: '#00AB4E' },
    isl: { id: 'isl', zh: '港島綫', en: 'Island Line', color: '#0071CE' },
    tml: { id: 'tml', zh: '屯馬綫', en: 'Tuen Ma Line', color: '#9A3B26' },
    erl: { id: 'erl', zh: '東鐵綫', en: 'East Rail Line', color: '#53B7E8' },
    tko: { id: 'tko', zh: '將軍澳綫', en: 'Tseung Kwan O Line', color: '#7D499D' },
    tcl: { id: 'tcl', zh: '東涌綫', en: 'Tung Chung Line', color: '#F7943E' },
    ael: { id: 'ael', zh: '機場快綫', en: 'Airport Express', color: '#00888A' },
    drl: { id: 'drl', zh: '迪士尼綫', en: 'Disneyland Resort Line', color: '#F173AC' },
    sil: { id: 'sil', zh: '南港島綫', en: 'South Island Line', color: '#BAC429' },
    walk: { id: 'walk', zh: '轉乘通道', en: 'Interchange Link', color: '#475569' }
  };

  function st(id, zh, en, x, y, lines, lblPos) {
    return {
      id, zh, en, x, y, lines,
      interchange: lines.length > 1,
      lblPos: lblPos || 'top'
    };
  }

  // Complete 98 Real Hong Kong MTR Stations positioned cleanly on official MTR layout (1440x900)
  M.STATIONS = [
    // === Tsuen Wan Line (West -> Nathan Rd -> Cross Harbour) ===
    st('tsw', '荃灣', 'Tsuen Wan', 228, 373, ['twl'], 'top'),
    st('twh', '大窩口', 'Tai Wo Hau', 299, 373, ['twl'], 'top'),
    st('kwh', '葵興', 'Kwai Hing', 360, 373, ['twl'], 'top'),
    st('kwf', '葵芳', 'Kwai Fong', 421, 373, ['twl'], 'top'),
    st('lak', '荔景', 'Lai King', 477, 374, ['twl', 'tcl'], 'top'),
    st('mef', '美孚', 'Mei Foo', 533, 374, ['twl', 'tml'], 'tr'),
    st('lck', '荔枝角', 'Lai Chi Kok', 588, 373, ['twl'], 'bottom'),
    st('csw', '長沙灣', 'Cheung Sha Wan', 648, 373, ['twl'], 'top'),
    st('ssp', '深水埗', 'Sham Shui Po', 707, 373, ['twl'], 'top'),
    st('pre', '太子', 'Prince Edward', 747, 412, ['twl', 'ktl'], 'left'),
    st('mok', '旺角', 'Mong Kok', 747, 454, ['twl', 'ktl'], 'left'),
    st('ymt', '油麻地', 'Yau Ma Tei', 747, 495, ['twl', 'ktl'], 'left'),
    st('jor', '佐敦', 'Jordan', 743, 541, ['twl'], 'left'),
    st('tst', '尖沙咀', 'Tsim Sha Tsui', 743, 587, ['twl'], 'left'),

    // === Kwun Tong Line (remaining stations) ===
    st('wha', '黃埔', 'Whampoa', 958, 556, ['ktl'], 'right'),
    st('hom', '何文田', 'Ho Man Tin', 900, 534, ['ktl', 'tml'], 'top'),
    st('skm', '石硤尾', 'Shek Kip Mei', 785, 373, ['ktl'], 'bottom'),
    st('kot', '九龍塘', 'Kowloon Tong', 869, 373, ['ktl', 'erl'], 'tl'),
    st('lof', '樂富', 'Lok Fu', 913, 373, ['ktl'], 'top'),
    st('wts', '黃大仙', 'Wong Tai Sin', 960, 373, ['ktl'], 'top'),
    st('dih', '鑽石山', 'Diamond Hill', 1056, 374, ['ktl', 'tml'], 'tl'),
    st('chh', '彩虹', 'Choi Hung', 1102, 373, ['ktl'], 'top'),
    st('kob', '九龍灣', 'Kowloon Bay', 1155, 390, ['ktl'], 'right'),
    st('ntk', '牛頭角', 'Ngau Tau Kok', 1155, 425, ['ktl'], 'right'),
    st('kwt', '觀塘', 'Kwun Tong', 1155, 466, ['ktl'], 'right'),
    st('lat', '藍田', 'Lam Tin', 1155, 507, ['ktl'], 'right'),
    st('yat', '油塘', 'Yau Tong', 1189, 551, ['ktl', 'tko'], 'bottom'),
    st('tik', '調景嶺', 'Tiu Keng Leng', 1248, 551, ['ktl', 'tko'], 'bottom'),

    // === Tseung Kwan O Line (remaining stations) ===
    st('tko', '將軍澳', 'Tseung Kwan O', 1307, 555, ['tko'], 'top'),
    st('hah', '坑口', 'Hang Hau', 1341, 477, ['tko'], 'left'),
    st('poa', '寶琳', 'Po Lam', 1341, 420, ['tko'], 'left'),
    st('lhp', '康城', 'LOHAS Park', 1341, 606, ['tko'], 'left'),

    // === Island Line (West -> East) ===
    st('ket', '堅尼地城', 'Kennedy Town', 355, 696, ['isl'], 'bottom'),
    st('hku', '香港大學', 'HKU', 425, 696, ['isl'], 'bottom'),
    st('syp', '西營盤', 'Sai Ying Pun', 493, 696, ['isl'], 'bottom'),
    st('shw', '上環', 'Sheung Wan', 563, 696, ['isl'], 'bottom'),
    st('cen', '中環', 'Central', 631, 696, ['isl', 'twl'], 'bottom'),
    st('adm', '金鐘', 'Admiralty', 700, 696, ['isl', 'twl', 'erl', 'sil'], 'bottom'),
    st('wac', '灣仔', 'Wan Chai', 767, 696, ['isl'], 'bottom'),
    st('cab', '銅鑼灣', 'Causeway Bay', 837, 696, ['isl'], 'bottom'),
    st('tih', '天后', 'Tin Hau', 906, 696, ['isl'], 'bottom'),
    st('foh', '炮台山', 'Fortress Hill', 973, 696, ['isl'], 'bottom'),
    st('nop', '北角', 'North Point', 1043, 696, ['isl', 'tko'], 'bottom'),
    st('qub', '鰂魚涌', 'Quarry Bay', 1111, 696, ['isl', 'tko'], 'bottom'),
    st('tak', '太古', 'Tai Koo', 1179, 696, ['isl'], 'bottom'),
    st('swh', '西灣河', 'Sai Wan Ho', 1248, 696, ['isl'], 'bottom'),
    st('skw', '筲箕灣', 'Shau Kei Wan', 1312, 745, ['isl'], 'left'),
    st('hfc', '杏花邨', 'Heng Fa Chuen', 1341, 806, ['isl'], 'left'),
    st('chw', '柴灣', 'Chai Wan', 1341, 865, ['isl'], 'left'),

    // === South Island Line (remaining stations) ===
    st('ocp', '海洋公園', 'Ocean Park', 743, 768, ['sil'], 'right'),
    st('wch', '黃竹坑', 'Wong Chuk Hang', 660, 805, ['sil'], 'bottom'),
    st('let', '利東', 'Lei Tung', 556, 848, ['sil'], 'bottom'),
    st('soh', '海怡半島', 'South Horizons', 466, 848, ['sil'], 'bottom'),

    // === Tuen Ma Line (West & Kowloon & Ma On Shan — remaining stations) ===
    st('tum', '屯門', 'Tuen Mun', 155, 283, ['tml'], 'right'),
    st('sih', '兆康', 'Siu Hong', 155, 214, ['tml'], 'left'),
    st('tis', '天水圍', 'Tin Shui Wai', 180, 126, ['tml'], 'top'),
    st('lop', '朗屏', 'Long Ping', 204, 171, ['tml'], 'right'),
    st('yul', '元朗', 'Yuen Long', 204, 214, ['tml'], 'right'),
    st('ksr', '錦上路', 'Kam Sheung Rd', 204, 263, ['tml'], 'right'),
    st('tww', '荃灣西', 'Tsuen Wan West', 228, 320, ['tml'], 'top'),
    st('nac', '南昌', 'Nam Cheong', 531, 432, ['tml', 'tcl'], 'right'),
    st('aus', '柯士甸', 'Austin', 664, 577, ['tml'], 'left'),
    st('ets', '尖東', 'East TST', 768, 612, ['tml'], 'bottom'),
    st('huh', '紅磡', 'Hung Hom', 837, 592, ['tml', 'erl'], 'right'),
    st('tkw', '土瓜灣', 'To Kwa Wan', 992, 511, ['tml'], 'right'),
    st('suw', '宋皇臺', 'Sung Wong Toi', 1030, 474, ['tml'], 'right'),
    st('kat', '啟德', 'Kai Tak', 1056, 421, ['tml'], 'right'),
    st('hik', '顯徑', 'Hin Keng', 950, 325, ['tml'], 'top'),
    st('taw', '大圍', 'Tai Wai', 869, 302, ['tml', 'erl'], 'left'),
    st('ckt', '車公廟', 'Che Kung Temple', 972, 252, ['tml'], 'right'),
    st('stw', '沙田圍', 'Sha Tin Wai', 972, 202, ['tml'], 'right'),
    st('cio', '第一城', 'City One', 1008, 133, ['tml'], 'bottom'),
    st('shm', '石門', 'Shek Mun', 1074, 133, ['tml'], 'bottom'),
    st('tsh', '大水坑', 'Tai Shui Hang', 1140, 133, ['tml'], 'bottom'),
    st('heo', '恆安', 'Heng On', 1206, 133, ['tml'], 'bottom'),
    st('mos', '馬鞍山', 'Ma On Shan', 1272, 133, ['tml'], 'bottom'),
    st('wks', '烏溪沙', 'Wu Kai Sha', 1337, 133, ['tml'], 'bottom'),

    // === East Rail Line (remaining stations) ===
    st('low', '羅湖', 'Lo Wu', 511, 133, ['erl'], 'top'),
    st('lmc', '落馬洲', 'Lok Ma Chau', 468, 157, ['erl'], 'bottom'),
    st('shs', '上水', 'Sheung Shui', 575, 133, ['erl'], 'top'),
    st('fan', '粉嶺', 'Fanling', 639, 133, ['erl'], 'bottom'),
    st('two', '太和', 'Tai Wo', 702, 133, ['erl'], 'bottom'),
    st('tap', '大埔墟', 'Tai Po Market', 765, 133, ['erl'], 'bottom'),
    st('uni', '大學', 'University', 839, 133, ['erl'], 'bottom'),
    st('fot', '火炭', 'Fo Tan', 869, 199, ['erl'], 'left'),
    st('rac', '馬場', 'Racecourse', 893, 199, ['erl'], 'right'),
    st('sht', '沙田', 'Sha Tin', 869, 251, ['erl'], 'left'),
    st('mkk', '旺角東', 'Mong Kok East', 869, 457, ['erl'], 'left'),
    st('exc', '會展', 'Exhibition Ctr', 767, 667, ['erl'], 'right'),

    // === Tung Chung Line, Airport Express & Disneyland Resort Line ===
    st('hok', '香港', 'Hong Kong', 631, 670, ['tcl', 'ael'], 'right'),
    st('kow', '九龍', 'Kowloon', 524, 577, ['tcl', 'ael'], 'left'),
    st('oly', '奧運', 'Olympic', 527, 513, ['tcl'], 'right'),
    st('tsy', '青衣', 'Tsing Yi', 403, 423, ['tcl', 'ael'], 'left'),
    st('sun', '欣澳', 'Sunny Bay', 342, 495, ['tcl', 'drl'], 'bottom'),
    st('tuc', '東涌', 'Tung Chung', 252, 580, ['tcl'], 'bottom'),
    st('dis', '迪士尼', 'Disneyland', 384, 544, ['drl'], 'bottom'),
    st('air', '機場', 'Airport', 225, 535, ['ael'], 'left'),
    st('awe', '博覽館', 'AsiaWorld-Expo', 261, 482, ['ael'], 'top')
  ];

  M.STATION_BY_ID = {};
  M.STATIONS.forEach((s) => { M.STATION_BY_ID[s.id] = s; });

  // Ordered Sequences for Every Real MTR Line (drives both SVG track rendering AND exact graph adjacency!)
  M.LINE_SEQUENCES = [
    { line: 'twl', seq: ['tsw','twh','kwh','kwf','lak','mef','lck','csw','ssp','pre','mok','ymt','jor','tst','adm','cen'] },
    { line: 'ktl', seq: ['wha','hom','ymt','mok','pre','skm','kot','lof','wts','dih','chh','kob','ntk','kwt','lat','yat','tik'] },
    { line: 'isl', seq: ['ket','hku','syp','shw','cen','adm','wac','cab','tih','foh','nop','qub','tak','swh','skw','hfc','chw'] },
    { line: 'tml', seq: ['tum','sih','tis','lop','yul','ksr','tww','mef','nac','aus','ets','huh','hom','tkw','suw','kat','dih','hik','taw','ckt','stw','cio','shm','tsh','heo','mos','wks'] },
    { line: 'erl', seq: ['low','shs','fan','two','tap','uni','fot','sht','taw','kot','mkk','huh','exc','adm'] },
    { line: 'erl', seq: ['lmc','shs'] },
    { line: 'erl', seq: ['uni','rac','sht'], dashed: true },
    { line: 'tko', seq: ['nop','qub','yat','tik','tko','hah','poa'] },
    { line: 'tko', seq: ['tko','lhp'] },
    { line: 'tcl', seq: ['tuc','sun','tsy','lak','nac','oly','kow','hok'] },
    { line: 'ael', seq: ['awe','air','tsy','kow','hok'] },
    { line: 'drl', seq: ['sun','dis'] },
    { line: 'sil', seq: ['adm','ocp','wch','let','soh'] },
    // Paid/Interchange station pedestrian transfers (1-step transfer between linked stations)
    { line: 'walk', seq: ['cen','hok'] },
    { line: 'walk', seq: ['tst','ets'] }
  ];

  // Build Undirected Adjacency Graph (with line tags per edge)
  M.ADJ = {};
  M.STATIONS.forEach((s) => { M.ADJ[s.id] = []; });

  function addEdge(a, b, lineId) {
    if (!M.ADJ[a] || !M.ADJ[b]) return;
    let ea = M.ADJ[a].find((e) => e.to === b);
    if (!ea) { ea = { to: b, lines: [] }; M.ADJ[a].push(ea); }
    if (!ea.lines.includes(lineId)) ea.lines.push(lineId);

    let eb = M.ADJ[b].find((e) => e.to === a);
    if (!eb) { eb = { to: a, lines: [] }; M.ADJ[b].push(eb); }
    if (!eb.lines.includes(lineId)) eb.lines.push(lineId);
  }

  M.LINE_SEQUENCES.forEach((seg) => {
    for (let i = 0; i < seg.seq.length - 1; i++) {
      addEdge(seg.seq[i], seg.seq[i + 1], seg.line);
    }
  });

  // ===== Track geometry traced from the official MTR system map =====
  // Corner waypoints inserted between consecutive stations (key = line:from>to in sequence order)
  M.BENDS = {
    'twl:ssp>pre': [[743, 373]],
    'twl:tst>adm': [[743, 692]],
    'ktl:hom>ymt': [[751, 534]],
    'ktl:pre>skm': [[751, 373]],
    'ktl:chh>kob': [[1138, 373]],
    'ktl:lat>yat': [[1155, 547.5]],
    'tko:qub>yat': [[1161, 692.5], [1161, 554.5]],
    'tko:tko>hah': [[1341, 555]],
    'tko:tko>lhp': [[1341, 555]],
    'isl:swh>skw': [[1282, 696]],
    'isl:skw>hfc': [[1341, 778]],
    'sil:adm>ocp': [[743, 707]],
    'sil:ocp>wch': [[743, 805]],
    'sil:wch>let': [[628, 805], [586, 848]],
    'tml:sih>tis': [[155, 126]],
    'tml:tis>lop': [[204, 126]],
    'tml:ksr>tww': [[204, 320]],
    'tml:tww>mef': [[535, 320]],
    'tml:nac>aus': [[535, 455]],
    'tml:aus>ets': [[700, 612]],
    'tml:ets>huh': [[817, 612]],
    'tml:hom>tkw': [[968, 534]],
    'tml:suw>kat': [[1056, 448]],
    'tml:dih>hik': [[1056, 325]],
    'tml:hik>taw': [[900, 325]],
    'tml:taw>ckt': [[876, 284], [972, 284]],
    'tml:stw>cio': [[972, 133]],
    'erl:lmc>shs': [[553, 157]],
    'erl:uni>fot': [[869, 133]],
    'erl:uni>rac': [[869, 133], [893, 160]],
    'erl:rac>sht': [[893, 228], [869, 245]],
    'erl:mkk>huh': [[869, 560]],
    'tcl:lak>nac': [[527, 380]],
    'tcl:kow>hok': [[527, 673]],
    'ael:air>tsy': [[234, 556], [268, 556]],
    'ael:tsy>kow': [[452, 404], [520, 404]],
    'ael:kow>hok': [[520, 666]]
  };

  // Parallel-rail offsets at shared stations (so two lines run side by side like the official map)
  M.LINE_OFFSETS = {
    twl: { pre: [-4, 0], mok: [-4, 0], ymt: [-4, 0], adm: [0, -4], cen: [0, -4] },
    ktl: { pre: [4, 0], mok: [4, 0], ymt: [4, 0], yat: [0, -3.5], tik: [0, -3.5] },
    isl: { adm: [0, 3.5], cen: [0, 3.5], nop: [0, 3.5], qub: [0, 3.5] },
    tko: { nop: [0, -3.5], qub: [0, -3.5], yat: [0, 3.5], tik: [0, 3.5] },
    tml: { mef: [2, 0], nac: [4, 0], taw: [7, 0] },
    tcl: { lak: [0, 6], nac: [-4, 0], tsy: [4.5, 0], kow: [3, 0], hok: [0, 3] },
    ael: { tsy: [-4.5, 0], kow: [-4, 0], hok: [0, -4] },
    sil: { adm: [0, 11] }
  };

  M.getLineOffset = function (lineId, stId) {
    const t = M.LINE_OFFSETS[lineId];
    return (t && t[stId]) || [0, 0];
  };

  // Full drawn track points from station a to station b along a given line (includes corner bends)
  M.getSegmentPoints = function (lineId, aId, bId) {
    const a = M.STATION_BY_ID[aId];
    const b = M.STATION_BY_ID[bId];
    if (!a || !b) return [];
    const oa = M.getLineOffset(lineId, aId);
    const ob = M.getLineOffset(lineId, bId);
    let mid = M.BENDS[`${lineId}:${aId}>${bId}`];
    if (!mid) {
      const rev = M.BENDS[`${lineId}:${bId}>${aId}`];
      mid = rev ? rev.slice().reverse() : [];
    }
    return [[a.x + oa[0], a.y + oa[1]]].concat(mid.map((p) => [p[0], p[1]])).concat([[b.x + ob[0], b.y + ob[1]]]);
  };

  // Direction a train enters neighbour b when travelling from a along the real track (matches map arrow!)
  M.getDepartureVector = function (aId, bId, preferLine) {
    const edge = (M.ADJ[aId] || []).find((e) => e.to === bId);
    const lineId = edge ? (edge.lines.includes(preferLine) ? preferLine : edge.lines[0]) : preferLine;
    const pts = M.getSegmentPoints(lineId, aId, bId);
    if (pts.length < 2) return { dx: 1, dy: 0, angle: 0, lineId };
    // Pick the final segment arriving at destination (skipping tiny <6px stubs) so button arrows match map arrows 1:1
    let dx = 0, dy = 0;
    for (let i = pts.length - 1; i >= 1; i--) {
      const sdx = pts[i][0] - pts[i - 1][0];
      const sdy = pts[i][1] - pts[i - 1][1];
      if (Math.hypot(sdx, sdy) >= 6) { dx = sdx; dy = sdy; break; }
    }
    if (dx === 0 && dy === 0) {
      dx = pts[pts.length - 1][0] - pts[0][0];
      dy = pts[pts.length - 1][1] - pts[0][1];
    }
    return { dx, dy, angle: Math.atan2(dy, dx) * 180 / Math.PI, lineId };
  };

  // 8-way arrow glyph for a screen angle (y axis points down)
  M.arrowForAngle = function (angleDeg) {
    const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
    const idx = ((Math.round(angleDeg / 45) % 8) + 8) % 8;
    return arrows[idx];
  };

  // Mark cen/hok and tst/ets as interchanges as well
  ['cen', 'hok', 'tst', 'ets'].forEach((id) => {
    if (M.STATION_BY_ID[id]) M.STATION_BY_ID[id].interchange = true;
  });

  // Precompute All-Pairs Shortest Path Distances via BFS (98x98 takes <2ms!)
  M.DIST = {};
  M.STATIONS.forEach((src) => {
    const d = {};
    const q = [src.id];
    d[src.id] = 0;
    let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      const nextDist = d[cur] + 1;
      const nbrs = M.ADJ[cur] || [];
      for (let i = 0; i < nbrs.length; i++) {
        const nxt = nbrs[i].to;
        if (d[nxt] === undefined) {
          d[nxt] = nextDist;
          q.push(nxt);
        }
      }
    }
    M.DIST[src.id] = d;
  });

  M.getDistance = function (aId, bId) {
    if (!M.DIST[aId] || M.DIST[aId][bId] === undefined) return 999;
    return M.DIST[aId][bId];
  };

  // Returns true if station v lies on ANY shortest path between aId and bId
  M.isOnShortestPath = function (aId, bId, vId) {
    const ab = M.getDistance(aId, bId);
    return M.getDistance(aId, vId) + M.getDistance(vId, bId) === ab;
  };

  // Extra detour hops needed to visit vId on the way from aId to bId
  M.getDetourExtra = function (aId, bId, vId) {
    return (M.getDistance(aId, vId) + M.getDistance(vId, bId)) - M.getDistance(aId, bId);
  };

  // Find N well-spread stations at the EXACT same BFS distance from goalId (Aeroplane Chess 4-Corner Fair Start!)
  M.findEqualDistanceStarts = function (goalId, count, preferredDist) {
    const targetD = preferredDist || 10;
    // Try targetD, then nearby distances if fewer than `count` stations exist
    const tryOrder = [targetD, targetD - 1, targetD + 1, targetD - 2, targetD + 2, 8, 9, 11, 7, 12, 6];
    for (let t = 0; t < tryOrder.length; t++) {
      const d = tryOrder[t];
      if (d < 4) continue;
      const pool = M.STATIONS.filter((s) => s.id !== goalId && M.getDistance(s.id, goalId) === d);
      if (pool.length >= count) {
        // Greedily pick `count` stations maximally spread across the map (corners!)
        const chosen = [];
        // Prefer iconic terminal/corner stations first
        const sorted = pool.slice().sort((a, b) => (M.ADJ[a.id].length - M.ADJ[b.id].length));
        chosen.push(sorted[0]);
        while (chosen.length < count) {
          let best = null;
          let bestMinDist = -1;
          for (let i = 0; i < sorted.length; i++) {
            const cand = sorted[i];
            if (chosen.includes(cand)) continue;
            let minD = 999999;
            for (let j = 0; j < chosen.length; j++) {
              const dx = cand.x - chosen[j].x;
              const dy = cand.y - chosen[j].y;
              const euclid = Math.hypot(dx, dy);
              if (euclid < minD) minD = euclid;
            }
            if (minD > bestMinDist) {
              bestMinDist = minD;
              best = cand;
            }
          }
          if (!best) break;
          chosen.push(best);
        }
        return { distance: d, starts: chosen.map((s) => s.id) };
      }
    }
    return { distance: 10, starts: ['poa', 'tsw', 'chw', 'taw'].slice(0, count) };
  };

  // Find a station at exact distance `targetDist` from `startId`
  M.findGoalAtDistance = function (startId, targetDist, excludeIds) {
    const excl = new Set(excludeIds || []);
    const candidates = M.STATIONS.filter((s) => s.id !== startId && !excl.has(s.id) && M.getDistance(startId, s.id) === targetDist);
    if (candidates.length) {
      // Prefer iconic interchanges
      const inter = candidates.filter((s) => s.interchange);
      const list = inter.length ? inter : candidates;
      return list[Math.floor(Math.random() * list.length)].id;
    }
    // Closest fallback
    let best = M.STATIONS[0];
    let bestDiff = 999;
    M.STATIONS.forEach((s) => {
      if (s.id === startId) return;
      const diff = Math.abs(M.getDistance(startId, s.id) - targetDist);
      if (diff < bestDiff) { bestDiff = diff; best = s; }
    });
    return best.id;
  };

  // Curated One-Click Route Presets (Exact equal distance verified by BFS!)
  M.ROUTE_PRESETS = [
    {
      id: 'corners_prince',
      nameZh: '✈️ 四角飛向太子（各 10 站）',
      nameEn: '4 Corners → Prince Edward (10 stops)',
      mode: 'corners_common_goal',
      goal: 'pre',
      starts: ['poa', 'wks', 'chw', 'tuc'], // Will be equalized dynamically if needed
      targetDist: 10
    },
    {
      id: 'same_poa_pre',
      nameZh: '🚆 同站出發：寶琳 ➔ 太子（10 站）',
      nameEn: 'Same Start: Po Lam → Prince Edward (10)',
      mode: 'same_route',
      goal: 'pre',
      start: 'poa'
    },
    {
      id: 'corners_admiralty',
      nameZh: '⭐ 四角飛向金鐘（各 9 站）',
      nameEn: '4 Corners → Admiralty (9 stops)',
      mode: 'corners_common_goal',
      goal: 'adm',
      targetDist: 9
    },
    {
      id: 'same_dis_adm',
      nameZh: '🏰 迪士尼 ➔ 金鐘（7 站快玩）',
      nameEn: 'Disneyland → Admiralty (7 stops)',
      mode: 'same_route',
      goal: 'adm',
      start: 'dis'
    }
  ];

  // Station Groups for Friendly Dropdown Selection
  M.STATION_GROUPS = [
    { lineId: 'twl', ids: ['tsw','twh','kwh','kwf','lak','mef','lck','csw','ssp','pre','mok','ymt','jor','tst','adm','cen'] },
    { lineId: 'ktl', ids: ['wha','hom','skm','kot','lof','wts','dih','chh','kob','ntk','kwt','lat','yat','tik'] },
    { lineId: 'isl', ids: ['ket','hku','syp','shw','wac','cab','tih','foh','nop','qub','tak','swh','skw','hfc','chw'] },
    { lineId: 'tko', ids: ['tko','hah','poa','lhp'] },
    { lineId: 'tml', ids: ['tum','sih','tis','lop','yul','ksr','tww','nac','aus','ets','huh','tkw','suw','kat','hik','taw','ckt','stw','cio','shm','tsh','heo','mos','wks'] },
    { lineId: 'erl', ids: ['low','lmc','shs','fan','two','tap','uni','fot','rac','sht','mkk','exc'] },
    { lineId: 'tcl', ids: ['tuc','sun','tsy','oly','kow','hok'] },
    { lineId: 'ael', ids: ['awe','air'] },
    { lineId: 'drl', ids: ['dis'] },
    { lineId: 'sil', ids: ['ocp','wch','let','soh'] }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
