// 港鐵大肌肉派對 MTR Motor Party — Authentic Hong Kong MTR System Map Data
// Faithfully modeled on the official HK MTR System Map (viewBox 1120x720)
// 32 Playable Stations (divisible by 4 for Aeroplane Chess Same-Color Jumps & Shortcuts)
(function (root) {
  const M = (root.MTR_DATA = root.MTR_DATA || {});

  // 4 Aeroplane-Chess Colored Lines + Cute Large Animal Conductor Characters for ages 3–6
  M.LINES = [
    {
      id: 'red',
      code: 'TWL',
      nameZh: '荃灣線・小獅子',
      nameEn: 'Tsuen Wan · Lion',
      shortZh: '紅線',
      shortEn: 'Red',
      charNameZh: '小獅子',
      charNameEn: 'Lion',
      charEmoji: '🦁',
      color: '#E2231A',
      softBg: '#FEF2F2',
      border: '#FCA5A5',
      dark: '#991B1B',
      startStation: 0, // 荃灣 Tsuen Wan (0 % 4 === 0)
      emoji: '🔴',
      trainIcon: '🦁'
    },
    {
      id: 'blue',
      code: 'ISL',
      nameZh: '港島線・小海豚',
      nameEn: 'Island · Dolphin',
      shortZh: '藍線',
      shortEn: 'Blue',
      charNameZh: '小海豚',
      charNameEn: 'Dolphin',
      charEmoji: '🐬',
      color: '#0071CE',
      softBg: '#EFF6FF',
      border: '#93C5FD',
      dark: '#1E40AF',
      startStation: 9, // 中環 Central (9 % 4 === 1)
      emoji: '🔵',
      trainIcon: '🐬'
    },
    {
      id: 'green',
      code: 'KTL',
      nameZh: '觀塘線・小青蛙',
      nameEn: 'Kwun Tong · Frog',
      shortZh: '綠線',
      shortEn: 'Green',
      charNameZh: '小青蛙',
      charNameEn: 'Frog',
      charEmoji: '🐸',
      color: '#00AB4E',
      softBg: '#ECFDF5',
      border: '#6EE7B7',
      dark: '#065F46',
      startStation: 18, // 九龍灣 Kowloon Bay (18 % 4 === 2)
      emoji: '🟢',
      trainIcon: '🐸'
    },
    {
      id: 'gold',
      code: 'TML',
      nameZh: '屯馬線・小熊熊',
      nameEn: 'Tuen Ma · Bear',
      shortZh: '黃線',
      shortEn: 'Gold',
      charNameZh: '小熊熊',
      charNameEn: 'Bear',
      charEmoji: '🐻',
      color: '#D97706',
      softBg: '#FFFBEB',
      border: '#FCD34D',
      dark: '#92400E',
      startStation: 27, // 南昌 Nam Cheong (27 % 4 === 3)
      emoji: '🟡',
      trainIcon: '🐻'
    }
  ];

  M.LINE_BY_ID = {};
  M.LINES.forEach((l) => { M.LINE_BY_ID[l.id] = l; });

  // Official HK MTR System Line Palette (for rendering the complete realistic HK MTR map!)
  M.OFFICIAL_LINES = [
    { id: 'twl', nameZh: '荃灣綫', nameEn: 'Tsuen Wan Line', color: '#E2231A' },
    { id: 'ktl', nameZh: '觀塘綫', nameEn: 'Kwun Tong Line', color: '#00AB4E' },
    { id: 'isl', nameZh: '港島綫', nameEn: 'Island Line', color: '#0071CE' },
    { id: 'tml', nameZh: '屯馬綫', nameEn: 'Tuen Ma Line', color: '#9A3B26' },
    { id: 'erl', nameZh: '東鐵綫', nameEn: 'East Rail Line', color: '#53B7E8' },
    { id: 'tko', nameZh: '將軍澳綫', nameEn: 'Tseung Kwan O Line', color: '#7D499D' },
    { id: 'tcl', nameZh: '東涌綫', nameEn: 'Tung Chung Line', color: '#F7943E' },
    { id: 'ael', nameZh: '機場快綫', nameEn: 'Airport Express', color: '#00888A' },
    { id: 'drl', nameZh: '迪士尼綫', nameEn: 'Disneyland Resort', color: '#F173AC' },
    { id: 'sil', nameZh: '南港島綫', nameEn: 'South Island Line', color: '#BAC429' }
  ];

  // Aeroplane Chess cyclic color mapping: index % 4 -> line id
  // Guarantees each player starts on their own color (0=red, 9=blue, 18=green, 27=gold)
  // AND +4 Same-Color Jumps & +12 Cross-Harbour Shortcuts always land on matching colors!
  M.COLOR_CYCLE = ['red', 'blue', 'green', 'gold'];

  // 32 Iconic Hong Kong MTR Stations positioned strictly according to the official HK MTR System Map (1120x720)
  // lblPos: 'top' | 'bottom' | 'left' | 'right' | 'tl' | 'tr' | 'bl' | 'br'
  const RAW_STATIONS = [
    // --- Tsuen Wan Line (West -> Nathan Rd -> Cross Harbour) ---
    { id: 0,  zh: '荃灣',     en: 'Tsuen Wan',      x: 184, y: 316, lblPos: 'top',    mtrLine: 'twl', type: 'coin', isDepotStart: 'red' },
    { id: 1,  zh: '葵芳',     en: 'Kwai Fong',      x: 274, y: 316, lblPos: 'top',    mtrLine: 'twl', type: 'coin' },
    { id: 2,  zh: '荔景',     en: 'Lai King',       x: 348, y: 316, lblPos: 'top',    mtrLine: 'twl', type: 'item', interchange: true },
    { id: 3,  zh: '美孚',     en: 'Mei Foo',        x: 418, y: 316, lblPos: 'top',    mtrLine: 'twl', type: 'happening', interchange: true, starSpot: true },
    { id: 4,  zh: '太子',     en: 'Prince Edward',  x: 568, y: 344, lblPos: 'left',   mtrLine: 'twl', type: 'shortcut', interchange: true, shortcutLine: 'red', shortcutTo: 16, shortcutNameZh: '紅線直達將軍澳', shortcutNameEn: 'Red Express to TKO' },
    { id: 5,  zh: '旺角',     en: 'Mong Kok',       x: 568, y: 394, lblPos: 'left',   mtrLine: 'twl', type: 'item', interchange: true, starSpot: true },
    { id: 6,  zh: '佐敦',     en: 'Jordan',         x: 568, y: 444, lblPos: 'left',   mtrLine: 'twl', type: 'coin' },
    { id: 7,  zh: '尖沙咀',   en: 'Tsim Sha Tsui',  x: 568, y: 492, lblPos: 'right',  mtrLine: 'twl', type: 'happening', interchange: true },

    // --- Cross Victoria Harbour -> Hong Kong Island Line & South Island Line ---
    { id: 8,  zh: '金鐘',     en: 'Admiralty',      x: 548, y: 582, lblPos: 'bottom', mtrLine: 'isl', type: 'item', interchange: true, starSpot: true },
    { id: 9,  zh: '中環',     en: 'Central',        x: 472, y: 582, lblPos: 'bottom', mtrLine: 'isl', type: 'coin', isDepotStart: 'blue', interchange: true, starSpot: true },
    { id: 10, zh: '海洋公園', en: 'Ocean Park',     x: 576, y: 642, lblPos: 'right',  mtrLine: 'sil', type: 'happening' },
    { id: 11, zh: '灣仔',     en: 'Wan Chai',       x: 626, y: 582, lblPos: 'top',    mtrLine: 'isl', type: 'coin' },
    { id: 12, zh: '銅鑼灣',   en: 'Causeway Bay',   x: 696, y: 582, lblPos: 'bottom', mtrLine: 'isl', type: 'item' },
    { id: 13, zh: '北角',     en: 'North Point',    x: 804, y: 582, lblPos: 'bottom', mtrLine: 'isl', type: 'shortcut', interchange: true, starSpot: true, shortcutLine: 'blue', shortcutTo: 25, shortcutNameZh: '藍線過海紅磡特快', shortcutNameEn: 'Blue Cross-Harbour Express' },
    { id: 14, zh: '太古',     en: 'Tai Koo',        x: 912, y: 582, lblPos: 'bottom', mtrLine: 'isl', type: 'signal' },

    // --- Eastern Harbour Tseung Kwan O Line -> Kwun Tong Line ---
    { id: 15, zh: '油塘',     en: 'Yau Tong',       x: 924, y: 468, lblPos: 'bottom', mtrLine: 'tko', type: 'coin', interchange: true },
    { id: 16, zh: '調景嶺',   en: 'Tiu Keng Leng',  x: 982, y: 468, lblPos: 'bottom', mtrLine: 'tko', type: 'happening', interchange: true },
    { id: 17, zh: '觀塘',     en: 'Kwun Tong',      x: 898, y: 404, lblPos: 'right',  mtrLine: 'ktl', type: 'coin' },
    { id: 18, zh: '九龍灣',   en: 'Kowloon Bay',    x: 898, y: 342, lblPos: 'right',  mtrLine: 'ktl', type: 'item', isDepotStart: 'green' },
    { id: 19, zh: '鑽石山',   en: 'Diamond Hill',   x: 816, y: 316, lblPos: 'top',    mtrLine: 'ktl', type: 'happening', interchange: true, starSpot: true },
    { id: 20, zh: '黃大仙',   en: 'Wong Tai Sin',   x: 744, y: 316, lblPos: 'top',    mtrLine: 'ktl', type: 'coin' },
    { id: 21, zh: '九龍塘',   en: 'Kowloon Tong',   x: 664, y: 316, lblPos: 'tl',     mtrLine: 'ktl', type: 'signal', interchange: true },

    // --- East Rail Line (New Territories) -> Tuen Ma Line (Kowloon) ---
    { id: 22, zh: '大圍',     en: 'Tai Wai',        x: 664, y: 256, lblPos: 'left',   mtrLine: 'erl', type: 'shortcut', interchange: true, starSpot: true, shortcutLine: 'green', shortcutTo: 2, shortcutNameZh: '綠線新界特快線', shortcutNameEn: 'Green NT Express' },
    { id: 23, zh: '沙田',     en: 'Sha Tin',        x: 664, y: 196, lblPos: 'left',   mtrLine: 'erl', type: 'coin' },
    { id: 24, zh: '啟德',     en: 'Kai Tak',        x: 816, y: 378, lblPos: 'right',  mtrLine: 'tml', type: 'item' },
    { id: 25, zh: '紅磡',     en: 'Hung Hom',       x: 664, y: 492, lblPos: 'right',  mtrLine: 'tml', type: 'coin', interchange: true, starSpot: true },
    { id: 26, zh: '柯士甸',   en: 'Austin',         x: 504, y: 484, lblPos: 'left',   mtrLine: 'tml', type: 'signal' },
    { id: 27, zh: '南昌',     en: 'Nam Cheong',     x: 404, y: 382, lblPos: 'right',  mtrLine: 'tml', type: 'coin', isDepotStart: 'gold', interchange: true },

    // --- Tung Chung Line, Disneyland Resort Line & Airport Express (Lantau!) ---
    { id: 28, zh: '青衣',     en: 'Tsing Yi',       x: 316, y: 376, lblPos: 'right',  mtrLine: 'tcl', type: 'item', interchange: true },
    { id: 29, zh: '欣澳',     en: 'Sunny Bay',      x: 258, y: 432, lblPos: 'left',   mtrLine: 'tcl', type: 'coin', interchange: true },
    { id: 30, zh: '迪士尼',   en: 'Disneyland',     x: 294, y: 488, lblPos: 'bottom', mtrLine: 'drl', type: 'happening', starSpot: true },
    { id: 31, zh: '機場',     en: 'Airport',        x: 168, y: 468, lblPos: 'left',   mtrLine: 'ael', type: 'shortcut', shortcutLine: 'gold', shortcutTo: 11, shortcutNameZh: '黃線機場直通市區', shortcutNameEn: 'Gold Airport Express' }
  ];

  M.STATIONS = RAW_STATIONS.map((s) => {
    const lineId = M.COLOR_CYCLE[s.id % 4];
    const line = M.LINE_BY_ID[lineId];
    return {
      ...s,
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
    shortcut: { id: 'shortcut', icon: '✈️', zh: '同色特快口', en: 'Express Shortcut', descZh: '同色角色可飛越香港特快捷徑！', descEn: 'Matching color zooms across HK!' }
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

  // Train Ticket Choice presets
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
