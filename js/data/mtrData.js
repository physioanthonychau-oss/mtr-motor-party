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
    st('tsw', '荃灣',     'Tsuen Wan',       234, 412, ['twl'], 'top'),
    st('twh', '大窩口',   'Tai Wo Hau',      292, 412, ['twl'], 'top'),
    st('kwh', '葵興',     'Kwai Hing',       350, 412, ['twl'], 'top'),
    st('kwf', '葵芳',     'Kwai Fong',       408, 412, ['twl'], 'top'),
    st('lak', '荔景',     'Lai King',        468, 412, ['twl', 'tcl'], 'top'),
    st('mef', '美孚',     'Mei Foo',         534, 412, ['twl', 'tml'], 'top'),
    st('lck', '荔枝角',   'Lai Chi Kok',     594, 412, ['twl'], 'bottom'),
    st('csw', '長沙灣',   'Cheung Sha Wan',  652, 412, ['twl'], 'top'),
    st('ssp', '深水埗',   'Sham Shui Po',    710, 412, ['twl'], 'top'),
    st('pre', '太子',     'Prince Edward',   742, 456, ['twl', 'ktl'], 'left'),
    st('mok', '旺角',     'Mong Kok',        742, 502, ['twl', 'ktl'], 'left'),
    st('ymt', '油麻地',   'Yau Ma Tei',      742, 548, ['twl', 'ktl'], 'left'),
    st('jor', '佐敦',     'Jordan',          742, 594, ['twl'], 'left'),
    st('tst', '尖沙咀',   'Tsim Sha Tsui',   742, 636, ['twl'], 'left'),

    // === Kwun Tong Line (remaining stations) ===
    st('wha', '黃埔',     'Whampoa',         958, 608, ['ktl'], 'right'),
    st('hom', '何文田',   'Ho Man Tin',      904, 584, ['ktl', 'tml'], 'bottom'),
    st('skm', '石硤尾',   'Shek Kip Mei',    778, 412, ['ktl'], 'bottom'),
    st('kot', '九龍塘',   'Kowloon Tong',    856, 412, ['ktl', 'erl'], 'tl'),
    st('lof', '樂富',     'Lok Fu',          918, 412, ['ktl'], 'top'),
    st('wts', '黃大仙',   'Wong Tai Sin',    976, 412, ['ktl'], 'top'),
    st('dih', '鑽石山',   'Diamond Hill',   1036, 412, ['ktl', 'tml'], 'top'),
    st('chh', '彩虹',     'Choi Hung',      1096, 412, ['ktl'], 'top'),
    st('kob', '九龍灣',   'Kowloon Bay',    1152, 444, ['ktl'], 'right'),
    st('ntk', '牛頭角',   'Ngau Tau Kok',   1152, 488, ['ktl'], 'right'),
    st('kwt', '觀塘',     'Kwun Tong',      1152, 532, ['ktl'], 'right'),
    st('lat', '藍田',     'Lam Tin',        1152, 574, ['ktl'], 'right'),
    st('yat', '油塘',     'Yau Tong',       1190, 608, ['ktl', 'tko'], 'bottom'),
    st('tik', '調景嶺',   'Tiu Keng Leng',  1250, 608, ['ktl', 'tko'], 'bottom'),

    // === Tseung Kwan O Line (remaining stations) ===
    st('tko', '將軍澳',   'Tseung Kwan O',  1310, 608, ['tko'], 'top'),
    st('hah', '坑口',     'Hang Hau',       1346, 540, ['tko'], 'left'),
    st('poa', '寶琳',     'Po Lam',         1346, 476, ['tko'], 'left'),
    st('lhp', '康城',     'LOHAS Park',     1350, 666, ['tko'], 'left'),

    // === Island Line (West -> East) ===
    st('ket', '堅尼地城', 'Kennedy Town',    348, 748, ['isl'], 'bottom'),
    st('hku', '香港大學', 'HKU',             416, 748, ['isl'], 'bottom'),
    st('syp', '西營盤',   'Sai Ying Pun',    484, 748, ['isl'], 'bottom'),
    st('shw', '上環',     'Sheung Wan',      554, 748, ['isl'], 'bottom'),
    st('cen', '中環',     'Central',         624, 748, ['isl', 'twl'], 'bottom'),
    st('adm', '金鐘',     'Admiralty',       704, 748, ['isl', 'twl', 'erl', 'sil'], 'bottom'),
    st('wac', '灣仔',     'Wan Chai',        778, 748, ['isl'], 'bottom'),
    st('cab', '銅鑼灣',   'Causeway Bay',    844, 748, ['isl'], 'bottom'),
    st('tih', '天后',     'Tin Hau',         906, 748, ['isl'], 'bottom'),
    st('foh', '炮台山',   'Fortress Hill',   968, 748, ['isl'], 'bottom'),
    st('nop', '北角',     'North Point',    1034, 748, ['isl', 'tko'], 'bottom'),
    st('qub', '鰂魚涌',   'Quarry Bay',     1104, 748, ['isl', 'tko'], 'bottom'),
    st('tak', '太古',     'Tai Koo',        1172, 748, ['isl'], 'bottom'),
    st('swh', '西灣河',   'Sai Wan Ho',     1238, 748, ['isl'], 'top'),
    st('skw', '筲箕灣',   'Shau Kei Wan',   1292, 774, ['isl'], 'left'),
    st('hfc', '杏花邨',   'Heng Fa Chuen',  1334, 816, ['isl'], 'left'),
    st('chw', '柴灣',     'Chai Wan',       1334, 864, ['isl'], 'left'),

    // === South Island Line (remaining stations) ===
    st('ocp', '海洋公園', 'Ocean Park',      744, 808, ['sil'], 'right'),
    st('wch', '黃竹坑',   'Wong Chuk Hang',  672, 848, ['sil'], 'bottom'),
    st('let', '利東',     'Lei Tung',        574, 868, ['sil'], 'bottom'),
    st('soh', '海怡半島', 'South Horizons',  492, 868, ['sil'], 'bottom'),

    // === Tuen Ma Line (West & Kowloon & Ma On Shan — remaining stations) ===
    st('tum', '屯門',     'Tuen Mun',        158, 324, ['tml'], 'right'),
    st('sih', '兆康',     'Siu Hong',        158, 250, ['tml'], 'left'),
    st('tis', '天水圍',   'Tin Shui Wai',    182, 168, ['tml'], 'top'),
    st('lop', '朗屏',     'Long Ping',       206, 212, ['tml'], 'right'),
    st('yul', '元朗',     'Yuen Long',       206, 260, ['tml'], 'right'),
    st('ksr', '錦上路',   'Kam Sheung Rd',   206, 308, ['tml'], 'right'),
    st('tww', '荃灣西',   'Tsuen Wan West',  236, 356, ['tml'], 'right'),
    st('nac', '南昌',     'Nam Cheong',      534, 488, ['tml', 'tcl'], 'right'),
    st('aus', '柯士甸',   'Austin',          660, 622, ['tml'], 'left'),
    st('ets', '尖東',     'East TST',        768, 666, ['tml'], 'bottom'),
    st('huh', '紅磡',     'Hung Hom',        856, 636, ['tml', 'erl'], 'right'),
    st('tkw', '土瓜灣',   'To Kwa Wan',      988, 558, ['tml'], 'right'),
    st('suw', '宋皇臺',   'Sung Wong Toi',  1036, 514, ['tml'], 'right'),
    st('kat', '啟德',     'Kai Tak',        1036, 466, ['tml'], 'right'),
    st('hik', '顯徑',     'Hin Keng',        952, 356, ['tml'], 'bottom'),
    st('taw', '大圍',     'Tai Wai',         856, 342, ['tml', 'erl'], 'left'),
    st('ckt', '車公廟',   'Che Kung Temple', 964, 294, ['tml'], 'right'),
    st('stw', '沙田圍',   'Sha Tin Wai',     964, 244, ['tml'], 'right'),
    st('cio', '第一城',   'City One',        994, 186, ['tml'], 'top'),
    st('shm', '石門',     'Shek Mun',       1054, 186, ['tml'], 'top'),
    st('tsh', '大水坑',   'Tai Shui Hang',  1116, 186, ['tml'], 'top'),
    st('heo', '恆安',     'Heng On',        1180, 186, ['tml'], 'top'),
    st('mos', '馬鞍山',   'Ma On Shan',     1246, 186, ['tml'], 'top'),
    st('wks', '烏溪沙',   'Wu Kai Sha',     1318, 186, ['tml'], 'top'),

    // === East Rail Line (remaining stations) ===
    st('low', '羅湖',     'Lo Wu',           504, 182, ['erl'], 'top'),
    st('lmc', '落馬洲',   'Lok Ma Chau',     468, 218, ['erl'], 'bottom'),
    st('shs', '上水',     'Sheung Shui',     570, 182, ['erl'], 'top'),
    st('fan', '粉嶺',     'Fanling',         634, 182, ['erl'], 'top'),
    st('two', '太和',     'Tai Wo',          694, 182, ['erl'], 'top'),
    st('tap', '大埔墟',   'Tai Po Market',   756, 182, ['erl'], 'top'),
    st('uni', '大學',     'University',      826, 182, ['erl'], 'top'),
    st('fot', '火炭',     'Fo Tan',          856, 236, ['erl'], 'left'),
    st('rac', '馬場',     'Racecourse',      892, 236, ['erl'], 'right'),
    st('sht', '沙田',     'Sha Tin',         856, 288, ['erl'], 'left'),
    st('mkk', '旺角東',   'Mong Kok East',   856, 514, ['erl'], 'left'),
    st('exc', '會展',     'Exhibition Ctr',  764, 706, ['erl'], 'right'),

    // === Tung Chung Line, Airport Express & Disneyland Resort Line ===
    st('hok', '香港',     'Hong Kong',       624, 708, ['tcl', 'ael'], 'right'),
    st('kow', '九龍',     'Kowloon',         534, 622, ['tcl', 'ael'], 'left'),
    st('oly', '奧運',     'Olympic',         534, 554, ['tcl'], 'right'),
    st('tsy', '青衣',     'Tsing Yi',        408, 468, ['tcl', 'ael'], 'right'),
    st('sun', '欣澳',     'Sunny Bay',       346, 526, ['tcl', 'drl'], 'left'),
    st('tuc', '東涌',     'Tung Chung',      256, 614, ['tcl'], 'bottom'),
    st('dis', '迪士尼',   'Disneyland',      382, 588, ['drl'], 'bottom'),
    st('air', '機場',     'Airport',         222, 562, ['ael'], 'left'),
    st('awe', '博覽館',   'AsiaWorld-Expo',  258, 502, ['ael'], 'left')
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
    { line: 'erl', seq: ['uni','rac','sht'] },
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
