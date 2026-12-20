// 港鐵大肌肉派對 MTR Motor Party — HK MTR Map, Lines, Items, Events & Minigames
(function (root) {
  const M = (root.MTR_DATA = root.MTR_DATA || {});

  // 4 Aeroplane-Chess Colors mapped to iconic Hong Kong MTR Lines
  M.LINES = [
    {
      id: 'red',
      code: 'TWL',
      nameZh: '荃灣線列車',
      nameEn: 'Tsuen Wan Line',
      shortZh: '紅車',
      shortEn: 'Red',
      color: '#E2231A',
      softBg: '#FEF2F2',
      border: '#FCA5A5',
      dark: '#991B1B',
      startStation: 0,
      depotX: 62,
      depotY: 62,
      emoji: '🔴',
      trainIcon: '🚆'
    },
    {
      id: 'blue',
      code: 'ISL',
      nameZh: '港島線列車',
      nameEn: 'Island Line',
      shortZh: '藍車',
      shortEn: 'Blue',
      color: '#0071CE',
      softBg: '#EFF6FF',
      border: '#93C5FD',
      dark: '#1E40AF',
      startStation: 7,
      depotX: 858,
      depotY: 62,
      emoji: '🔵',
      trainIcon: '🚇'
    },
    {
      id: 'green',
      code: 'KTL',
      nameZh: '觀塘線列車',
      nameEn: 'Kwun Tong Line',
      shortZh: '綠車',
      shortEn: 'Green',
      color: '#00AB4E',
      softBg: '#ECFDF5',
      border: '#6EE7B7',
      dark: '#065F46',
      startStation: 14,
      depotX: 858,
      depotY: 618,
      emoji: '🟢',
      trainIcon: '🚈'
    },
    {
      id: 'gold',
      code: 'TML',
      nameZh: '屯馬黃金列車',
      nameEn: 'Tuen Ma Gold',
      shortZh: '黃車',
      shortEn: 'Gold',
      color: '#D97706',
      softBg: '#FFFBEB',
      border: '#FCD34D',
      dark: '#92400E',
      startStation: 21,
      depotX: 62,
      depotY: 618,
      emoji: '🟡',
      trainIcon: '🚄'
    }
  ];

  M.LINE_BY_ID = {};
  M.LINES.forEach((l) => { M.LINE_BY_ID[l.id] = l; });

  // Aeroplane Chess cyclic color mapping: index % 4 -> line id
  // Guarantees each player starts on their own color (0=red, 7=blue, 14=green, 21=gold)
  // AND +4 same-color jumps & +12 shortcuts always land on matching colors!
  M.COLOR_CYCLE = ['red', 'gold', 'green', 'blue'];

  // 28 Iconic Hong Kong MTR Stations in clockwise loop (SVG viewBox 920x680)
  // Top: 0..7, Right: 8..13, Bottom: 14..21, Left: 22..27
  const TOP_X = [148, 237, 326, 415, 505, 594, 683, 772];
  const RIGHT_Y = [154, 228, 302, 376, 450, 524];
  const BOT_X = [772, 683, 594, 505, 415, 326, 237, 148];
  const LEFT_Y = [524, 450, 376, 302, 228, 154];

  function stationCoord(idx) {
    if (idx <= 7) return { x: TOP_X[idx], y: 82, edge: 'top' };
    if (idx <= 13) return { x: 832, y: RIGHT_Y[idx - 8], edge: 'right' };
    if (idx <= 21) return { x: BOT_X[idx - 14], y: 598, edge: 'bottom' };
    return { x: 88, y: LEFT_Y[idx - 22], edge: 'left' };
  }

  const RAW_STATIONS = [
    // Top Edge (Tsuen Wan -> Kowloon -> Admiralty -> Central)
    { id: 0, zh: '荃灣', en: 'Tsuen Wan', type: 'coin', isDepotStart: 'red' },
    { id: 1, zh: '葵芳', en: 'Kwai Fong', type: 'coin' },
    { id: 2, zh: '美孚', en: 'Mei Foo', type: 'item', interchange: true, starSpot: true },
    { id: 3, zh: '旺角', en: 'Mong Kok', type: 'happening', interchange: true, starSpot: true },
    { id: 4, zh: '尖沙咀', en: 'Tsim Sha Tsui', type: 'shortcut', shortcutLine: 'red', shortcutTo: 16, shortcutNameZh: '九龍過海特快', shortcutNameEn: 'Kowloon Express' },
    { id: 5, zh: '金鐘', en: 'Admiralty', type: 'item', interchange: true, starSpot: true },
    { id: 6, zh: '海洋公園', en: 'Ocean Park', type: 'happening' },
    { id: 7, zh: '中環', en: 'Central', type: 'coin', isDepotStart: 'blue', interchange: true, starSpot: true },

    // Right Edge (HK Island East -> Cross Harbour)
    { id: 8, zh: '灣仔', en: 'Wan Chai', type: 'coin' },
    { id: 9, zh: '銅鑼灣', en: 'Causeway Bay', type: 'item' },
    { id: 10, zh: '炮台山', en: 'Fortress Hill', type: 'signal' },
    { id: 11, zh: '太古', en: 'Tai Koo', type: 'shortcut', shortcutLine: 'blue', shortcutTo: 23, shortcutNameZh: '東區過海隧道', shortcutNameEn: 'Eastern Harbour Tunnel' },
    { id: 12, zh: '北角', en: 'North Point', type: 'happening', interchange: true, starSpot: true },
    { id: 13, zh: '油塘', en: 'Yau Tong', type: 'coin' },

    // Bottom Edge (Kowloon East -> New Territories)
    { id: 14, zh: '觀塘', en: 'Kwun Tong', type: 'coin', isDepotStart: 'green' },
    { id: 15, zh: '九龍灣', en: 'Kowloon Bay', type: 'item' },
    { id: 16, zh: '黃大仙', en: 'Wong Tai Sin', type: 'coin' },
    { id: 17, zh: '鑽石山', en: 'Diamond Hill', type: 'happening', interchange: true, starSpot: true },
    { id: 18, zh: '太子', en: 'Prince Edward', type: 'shortcut', shortcutLine: 'green', shortcutTo: 2, shortcutNameZh: '西九特快線', shortcutNameEn: 'West Kowloon Express' },
    { id: 19, zh: '九龍塘', en: 'Kowloon Tong', type: 'signal' },
    { id: 20, zh: '大圍', en: 'Tai Wai', type: 'item', interchange: true, starSpot: true },
    { id: 21, zh: '沙田', en: 'Sha Tin', type: 'coin', isDepotStart: 'gold' },

    // Left Edge (Tuen Ma -> West Kowloon -> Disneyland -> Tsing Yi)
    { id: 22, zh: '啟德', en: 'Kai Tak', type: 'happening' },
    { id: 23, zh: '紅磡', en: 'Hung Hom', type: 'coin', interchange: true, starSpot: true },
    { id: 24, zh: '柯士甸', en: 'Austin', type: 'signal' },
    { id: 25, zh: '南昌', en: 'Nam Cheong', type: 'shortcut', shortcutLine: 'gold', shortcutTo: 9, shortcutNameZh: '西隧黃金特快', shortcutNameEn: 'Western Harbour Express' },
    { id: 26, zh: '迪士尼', en: 'Disneyland', type: 'item', interchange: true, starSpot: true },
    { id: 27, zh: '青衣', en: 'Tsing Yi', type: 'coin' }
  ];

  M.STATIONS = RAW_STATIONS.map((s) => {
    const pos = stationCoord(s.id);
    const lineId = M.COLOR_CYCLE[s.id % 4];
    const line = M.LINE_BY_ID[lineId];
    return {
      ...s,
      ...pos,
      lineId,
      color: line.color
    };
  });

  M.STAR_CANDIDATES = M.STATIONS.filter((s) => s.starSpot).map((s) => s.id);

  M.SPACE_TYPES = {
    coin: { id: 'coin', icon: '🪙', zh: '八達通站', en: 'Octopus Coin', descZh: '完成運動賺取八達通金幣！', descEn: 'Earn Octopus Coins!' },
    item: { id: 'item', icon: '🎫', zh: '售票機道具站', en: 'MTR Item Shop', descZh: '抽一張神奇港鐵車票道具！', descEn: 'Draw a magical MTR Item!' },
    happening: { id: 'happening', icon: '❓', zh: '港鐵奇遇站', en: 'MTR Happening', descZh: '觸發好玩香港港鐵驚喜事件！', descEn: 'Trigger a fun HK MTR surprise!' },
    signal: { id: 'signal', icon: '🛠️', zh: '訊號檢查站', en: 'Signal Check', descZh: '做一個平衡定格守護金幣！', descEn: 'Hold a recovery pose to keep Coins!' },
    shortcut: { id: 'shortcut', icon: '✈️', zh: '過海特快口', en: 'Express Tunnel', descZh: '同色列車可飛越維港捷徑！', descEn: 'Matching line zooms across Victoria Harbour!' }
  };

  // Mario Party MTR Items
  M.ITEMS = [
    {
      id: 'express_boost',
      icon: '⚡',
      nameZh: '特快加速票',
      nameEn: 'Express +2 Ticket',
      descZh: '今個回合額外多行 +2 站！',
      descEn: 'Add +2 bonus stations to your move this turn!'
    },
    {
      id: 'double_coins',
      icon: '🪙',
      nameZh: '雙倍八達通卡',
      nameEn: 'Double Octopus Card',
      descZh: '今個回合賺取雙倍金幣！',
      descEn: 'Earn 2× Octopus Coins this turn!'
    },
    {
      id: 'star_discount',
      icon: '🌟',
      nameZh: '星星優惠券',
      nameEn: 'Star Discount Pass',
      descZh: '下次換領星星只需一半金幣（4 幣）！',
      descEn: 'Next Star costs only 4 Coins (half price)!'
    },
    {
      id: 'safe_shield',
      icon: '🛡️',
      nameZh: '港鐵安全盾',
      nameEn: 'MTR Safety Shield',
      descZh: '自動通過訊號檢查站並獲 +2 金幣！',
      descEn: 'Auto-clears next Signal Check +2 Coins!'
    }
  ];

  M.ITEM_BY_ID = {};
  M.ITEMS.forEach((it) => { M.ITEM_BY_ID[it.id] = it; });

  // Mario Party Happening (?) Events
  M.HAPPENINGS = [
    {
      id: 'octopus_topup',
      icon: '💳',
      titleZh: '八達通驚喜增值！',
      titleEn: 'Octopus Surprise Top-Up!',
      descZh: '嘟一聲！即刻獲得 +4 枚八達通金幣！',
      descEn: 'Doot! Instant +4 Octopus Coins!',
      effect: 'coins_4'
    },
    {
      id: 'green_signal',
      icon: '🚦',
      titleZh: '全線綠燈特快！',
      titleEn: 'All-Green Express Signal!',
      descZh: '列車暢通無阻，免費向前滑行 +2 站！',
      descEn: 'Clear tracks ahead! Glide forward +2 stations!',
      effect: 'forward_2'
    },
    {
      id: 'harbour_celebration',
      icon: '🎆',
      titleZh: '維港煙花大慶祝！',
      titleEn: 'Victoria Harbour Celebration!',
      descZh: '全部小朋友都開心獲得 +2 金幣！',
      descEn: 'Everyone celebrates and gets +2 Coins!',
      effect: 'all_coins_2'
    },
    {
      id: 'mascot_gift',
      icon: '🎁',
      titleZh: '港鐵小禮物包！',
      titleEn: 'MTR Conductor Gift!',
      descZh: '車長送你一張隨機神奇車票道具！',
      descEn: 'The conductor hands you a free MTR Item!',
      effect: 'free_item'
    },
    {
      id: 'typhoon_breeze',
      icon: '🌬️',
      titleZh: '三號風球站穩樂！',
      titleEn: 'T3 Harbour Breeze Cheer!',
      descZh: '全場一齊企穩舉高雙手 3 秒，獲 +3 金幣！',
      descEn: 'Everyone holds a 3-sec cheer pose for +3 Coins!',
      effect: 'coins_3'
    },
    {
      id: 'star_sparkle',
      icon: '✨',
      titleZh: '星星轉車站閃耀！',
      titleEn: 'Star Interchange Sparkle!',
      descZh: '獲 +2 金幣，星星站換去新轉車站！',
      descEn: '+2 Coins and the Star Station relocates!',
      effect: 'relocate_star'
    }
  ];

  // 8 Mario Party End-of-Round Group Motor Minigames (HK MTR Themed)
  M.MINIGAMES = [
    {
      id: 'mg_redlight',
      icon: '🚦',
      prop: 'none',
      domain: 'agility',
      posture: '轉換',
      poseKey: 'agility_freeze',
      nameZh: '港鐵紅綠燈列車',
      nameEn: 'MTR Red Light, Green Light',
      ruleZh: '綠燈原地快跑開火車，治療師叫「紅燈停！」即刻單腳或大字定格 3 秒！重複 3 回合。',
      ruleEn: 'Green light: jog like a train! Red light: freeze in a statue pose for 3 sec! Repeat 3 rounds.',
      timerSec: 25
    },
    {
      id: 'mg_surf',
      icon: '🏄',
      prop: 'none',
      domain: 'balance',
      posture: '站姿',
      poseKey: 'stand_oneleg',
      nameZh: '過海車廂平衡王',
      nameEn: 'Harbour Train Balance Surf',
      ruleZh: '扮企喺開緊嘅過海列車！雙手張開唔扶嘢，輪流單腳企或前後腳企穩 5 秒！',
      ruleEn: 'Ride the cross-harbour train! Arms wide, balance on one foot or heel-to-toe for 5 sec!',
      timerSec: 20
    },
    {
      id: 'mg_octopus',
      icon: '💳',
      prop: 'none',
      domain: 'bilateral',
      posture: '站姿',
      poseKey: 'stand_cross_knee',
      nameZh: '八達通交叉拍卡王',
      nameEn: 'Cross-Midline Octopus Tap',
      ruleZh: '舉高膝頭變拍卡機！右手拍左膝「嘟」、左手拍右膝「嘟」，一齊完成 8 次！',
      ruleEn: 'Tap your opposite knee like an Octopus card reader—beep left, beep right, 8 taps!',
      timerSec: 20
    },
    {
      id: 'mg_animal',
      icon: '🦁',
      prop: 'none',
      domain: 'balance',
      posture: '站姿',
      poseKey: 'stand_star_hold',
      nameZh: '車廂動物變變變',
      nameEn: 'MTR Animal Pose Freeze',
      ruleZh: '一齊扮三種動物定格：大樹企 3 秒 → 青蛙踎 3 秒 → 大星星張開 3 秒！',
      ruleEn: 'Strike 3 animal freezes together: Tall Tree 3s → Frog Squat 3s → Giant Star 3s!',
      timerSec: 20
    },
    {
      id: 'mg_kangaroo',
      icon: '🦘',
      prop: 'none',
      domain: 'lower',
      posture: '站姿',
      poseKey: 'stand_jump',
      nameZh: '小袋鼠跳入車廂',
      nameEn: 'Kangaroo Platform Hops',
      ruleZh: '想像地上有月台黃線，雙腳併攏一齊跳過去、跳返嚟，共跳 6 下！',
      ruleEn: 'Hop with both feet over the yellow platform line and back—6 bouncy jumps!',
      timerSec: 20
    },
    {
      id: 'mg_tunnel',
      icon: '🐻',
      prop: 'mat',
      domain: 'upper',
      posture: '轉換',
      poseKey: 'prop_mat_crawl',
      nameZh: '軟墊過海隧道大爬行',
      nameEn: 'Foam Mat Harbour Tunnel Crawl',
      ruleZh: '一齊喺軟墊度學小狗或大黑熊爬過過海隧道，爬完大叫「到站啦！」',
      ruleEn: 'Crawl across the foam mat tunnel like a puppy or bear, then cheer "Arrived!"',
      timerSec: 25
    },
    {
      id: 'mg_stones',
      icon: '🟣',
      prop: 'stones',
      domain: 'lower',
      posture: '站姿',
      poseKey: 'prop_stones_walk',
      nameZh: '彩色踩石過閘機',
      nameEn: 'Stepping Stone Ticket Gate',
      ruleZh: '一齊排隊輪流踩過彩色平衡踩石，最後一塊舉手大叫「嘟！」通過閘機！',
      ruleEn: 'Cross the colorful stepping stones in line and cheer "Beep!" on the last stone!',
      timerSec: 30
    },
    {
      id: 'mg_ball',
      icon: '🟢',
      prop: 'ball',
      domain: 'bilateral',
      posture: '坐姿',
      poseKey: 'prop_ball_lift',
      nameZh: '齊心傳送港鐵能量波',
      nameEn: 'MTR Energy Ball Pass',
      ruleZh: '圍圈坐或企好，雙手舉高或者轉身輪流傳遞治療波，唔跌落地下完成 6 次！',
      ruleEn: 'Pass the therapy ball overhead or side-to-side around the group 6 times without dropping!',
      timerSec: 25
    }
  ];

  // Train Ticket Choice presets (for Optional Ticket Choice Mode in M3)
  M.TICKETS = [
    { id: 'local', min: 1, max: 2, intensity: 1, icon: '🚃', nameZh: '慢車票 (1–2 站)', nameEn: 'Local (1–2)' },
    { id: 'rapid', min: 3, max: 4, intensity: 2, icon: '🚆', nameZh: '快車票 (3–4 站)', nameEn: 'Rapid (3–4)' },
    { id: 'express', min: 5, max: 6, intensity: 3, icon: '🚄', nameZh: '特快票 (5–6 站)', nameEn: 'Express (5–6)' }
  ];

  // Mario Party Bonus Stars at End-of-Game Ceremony
  M.BONUS_STARS = [
    { id: 'balance_star', icon: '⚖️', titleZh: '平衡小達人星', titleEn: 'Balance Master Star' },
    { id: 'jump_star', icon: '🦘', titleZh: '活力跳躍之星', titleEn: 'Jumping Energy Star' },
    { id: 'indep_star', icon: '⭐', titleZh: '獨立完成之星', titleEn: 'Independence Star' },
    { id: 'bonus_star', icon: '✨', titleZh: '加碼挑戰王星', titleEn: 'Bonus Challenge Star' },
    { id: 'effort_star', icon: '💖', titleZh: '最努力小車長星', titleEn: 'Super Conductor Star' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
