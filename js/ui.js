// 港鐵大肌肉派對 MTR Motor Party — Responsive Bilingual PWA UI Controller
(function () {
  const G = window.PT_GAME_DATA;
  const M = window.MTR_DATA;
  const E = window.MTR_ENGINE;
  const S = window.PT_STICK_FIGURE;
  const P = window.PT_PHOTO_STORAGE;
  const A = window.MTR_AUDIO;

  // Global UI state
  const ui = {
    tab: 'setup', // 'setup' | 'play' | 'library' | 'summary'
    lang: 'bi',   // 'bi' (Bilingual HK/EN) | 'zh' | 'en'
    gender: 'boy',
    setup: {
      mode: 'vs',
      playerCount: 2,
      winPreset: 'short',
      moveInput: 'dice',
      starCost: 8,
      minigameFreq: 1,
      enabledProps: ['none', 'mat', 'ball', 'cones', 'stones'],
      players: [
        { name: '小明 P1', lineId: 'red', difficulty: 'L2', isAI: false },
        { name: '港鐵車長 AI', lineId: 'blue', difficulty: 'L2', isAI: true },
        { name: '小美 P3', lineId: 'green', difficulty: 'L1', isAI: false },
        { name: '小強 P4', lineId: 'gold', difficulty: 'L3', isAI: false }
      ]
    },
    game: null,
    selectedStationId: null,
    mapZoomed: false,
    isRollingDice: false,
    diceFace: '🎲',
    modalForceStick: false,
    bonusChecked: false,
    repCount: 0,
    timerRemaining: 0,
    timerRunning: false,
    timerInterval: null,
    mgRatings: {},
    libFilter: { diff: 'ALL', prop: 'ALL', domain: 'ALL' },
    uploadTargetId: null,
    toastTimer: null
  };

  window.PT_DEMO_GENDER = ui.gender;

  // Bilingual text helper
  function bi(zh, en, sep) {
    if (ui.lang === 'zh') return zh;
    if (ui.lang === 'en') return en;
    return `${zh}${sep || ' '}${en}`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function stopTimer() {
    if (ui.timerInterval) {
      clearInterval(ui.timerInterval);
      ui.timerInterval = null;
    }
    ui.timerRunning = false;
  }

  function initExerciseHelpers(exercise) {
    stopTimer();
    ui.bonusChecked = false;
    ui.modalForceStick = false;
    ui.repCount = 0;
    ui.timerRemaining = exercise && exercise.unit === '秒' ? (exercise.baseNum || 5) : 0;
  }

  function countEnabledExercises() {
    const set = new Set(ui.setup.enabledProps);
    set.add('none');
    return (G.EXERCISES || []).filter((e) => set.has(e.prop || 'none')).length;
  }

  // ==================== OFFICIAL HK MTR SYSTEM MAP SVG RENDERER ====================
  function renderMtrBoardSvg(state) {
    const stations = M.STATIONS;
    const starId = state.starStationId;
    const active = E.getActivePlayer(state);

    // 1. Highlight next 1..6 reachable stations when active player is about to roll (helps 3-6yo count!)
    const previewMap = {};
    if (state.phase === 'await_roll' && active) {
      for (let step = 1; step <= 6; step++) {
        const sid = (active.stationId + step) % stations.length;
        previewMap[sid] = step;
      }
    }

    // 2. Highlight recent movement trail
    const trailIds = new Set(state.phase === 'turn_resolved' && state.lastPath ? state.lastPath : []);

    // 3. Aeroplane Chess Cross-Harbour Express Shortcut Curves (subtle dashed overlay)
    const shortcutsSvg = stations
      .filter((s) => s.type === 'shortcut')
      .map((s) => {
        const dest = stations[s.shortcutTo];
        const line = M.LINE_BY_ID[s.shortcutLine];
        const mx = (s.x + dest.x) / 2;
        const my = (s.y + dest.y) / 2 - 42;
        return `
          <path d="M ${s.x} ${s.y} Q ${mx} ${my} ${dest.x} ${dest.y}"
                fill="none" stroke="${line.color}" stroke-width="3.5"
                stroke-dasharray="9 7" stroke-linecap="round" opacity="0.48"/>
        `;
      }).join('');

    // 4. All 32 Playable Stations with authentic MTR capsules/nodes + bilingual labels + Aeroplane Chess ring colors
    const stationsSvg = stations.map((s) => {
      const isStar = s.id === starId;
      const isSelected = ui.selectedStationId === s.id;
      const isTrail = trailIds.has(s.id);
      const stepPreview = previewMap[s.id];
      const space = M.SPACE_TYPES[s.type] || M.SPACE_TYPES.coin;
      const line = M.LINE_BY_ID[s.lineId];

      // Position station name cleanly according to its real MTR map side
      let lblX = s.x;
      let lblY = s.y;
      let anchor = 'middle';
      let subY = s.y;
      switch (s.lblPos) {
        case 'top':
          lblY = s.y - 23; subY = lblY - 12; anchor = 'middle'; break;
        case 'bottom':
          lblY = s.y + 30; subY = lblY + 12; anchor = 'middle'; break;
        case 'left':
          lblX = s.x - 22; lblY = s.y - 1; subY = lblY + 12; anchor = 'end'; break;
        case 'right':
          lblX = s.x + 22; lblY = s.y - 1; subY = lblY + 12; anchor = 'start'; break;
        case 'tl':
          lblX = s.x - 16; lblY = s.y - 18; subY = lblY - 11; anchor = 'end'; break;
        default:
          lblY = s.y - 22; subY = lblY - 12; anchor = 'middle';
      }

      const starHalo = isStar ? `
        <circle cx="${s.x}" cy="${s.y}" r="28" fill="#fef08a" stroke="#eab308" stroke-width="3.5" class="star-pulse-ring"/>
        <text x="${s.x}" y="${s.y - 24}" text-anchor="middle" font-size="22">⭐</text>
      ` : '';

      const previewHalo = stepPreview ? `
        <circle cx="${s.x}" cy="${s.y}" r="20" fill="${M.LINE_BY_ID[active.lineId].color}" opacity="0.16"/>
        <circle cx="${s.x + 13}" cy="${s.y - 13}" r="9" fill="#0b2545" stroke="#fff" stroke-width="1.5"/>
        <text x="${s.x + 13}" y="${s.y - 9.5}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#facc15">${stepPreview}</text>
      ` : '';

      const trailHalo = isTrail ? `<circle cx="${s.x}" cy="${s.y}" r="21" fill="#fde047" opacity="0.45"/>` : '';

      const nodeRadius = isStar ? 16 : (s.interchange ? 14 : 12);
      const innerIcon = s.type !== 'coin'
        ? `<text x="${s.x}" y="${s.y + 4.5}" text-anchor="middle" font-size="11.5">${space.icon}</text>`
        : `<circle cx="${s.x}" cy="${s.y}" r="4.8" fill="${line.color}"/>`;

      return `
        <g class="station-node" data-station-id="${s.id}">
          ${trailHalo}
          ${previewHalo}
          ${starHalo}
          <circle class="st-ring" cx="${s.x}" cy="${s.y}" r="${nodeRadius}"
                  fill="${isStar ? '#fef9c3' : '#ffffff'}"
                  stroke="${isSelected ? '#0b2545' : line.color}"
                  stroke-width="${isSelected ? 4.8 : 3.6}"/>
          ${innerIcon}
          <text x="${lblX}" y="${lblY}" text-anchor="${anchor}" font-size="12.5" font-weight="900" fill="#0b2545">${esc(s.zh)}</text>
          <text x="${lblX}" y="${subY}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="#475569">${esc(s.en)}</text>
        </g>
      `;
    }).join('');

    // 5. XL Animated Character Pin Tokens — huge, crystal-clear so 3-6yo kids immediately spot themselves!
    const byStation = {};
    state.players.forEach((p) => {
      const key = `st_${p.stationId}`;
      byStation[key] = byStation[key] || [];
      byStation[key].push(p);
    });

    // Wide fan offsets when multiple big characters share a station
    const shareOffsets = [
      [-34, 0], [34, 0], [0, -34], [0, 34]
    ];

    // Sort so active player ALWAYS renders last (on top of everyone else!)
    const orderedPlayers = state.players.slice().sort((a, b) => {
      const aAct = a.id === active.id ? 1 : 0;
      const bAct = b.id === active.id ? 1 : 0;
      return aAct - bAct;
    });

    const trainsSvg = orderedPlayers.map((p) => {
      const line = M.LINE_BY_ID[p.lineId];
      const st = stations[p.stationId];
      const group = byStation[`st_${p.stationId}`] || [p];
      const slot = group.indexOf(p);
      const off = group.length === 1 ? [0, 0] : shareOffsets[slot % shareOffsets.length];
      const tx = st.x + off[0];
      const ty = st.y + off[1];
      const isActive = p.id === active.id && state.phase !== 'game_over';
      const shortName = p.name.length > 7 ? p.name.slice(0, 7) : p.name;

      // Pin sits anchored right onto the station dot, with huge 28px avatar head floating above!
      return `
        <g class="train-token-g ${isActive ? 'is-active-token' : ''}" transform="translate(${tx}, ${ty})">
          ${isActive ? `
            <circle cx="0" cy="0" r="46" fill="${line.color}" opacity="0.16" class="radar-ring-outer"/>
            <circle cx="0" cy="0" r="32" fill="${line.color}" opacity="0.26" class="radar-ring-inner"/>
          ` : ''}
          <g class="${isActive ? 'active-token-bounce' : ''}" filter="url(#tokenShadow)">
            ${isActive ? `
              <!-- Bright floating YOU pointer callout above active child's character -->
              <rect x="-42" y="-96" width="84" height="23" rx="11.5" fill="#facc15" stroke="#0b2545" stroke-width="2.5"/>
              <text x="0" y="-80.5" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0b2545">▼ ${ui.lang === 'en' ? 'YOU!' : '我喺度!'}</text>
            ` : ''}
            <!-- Teardrop Pin Pointer anchored cleanly at (0,0) -->
            <path d="M 0 -2 L -14 -24 A 27 27 0 1 1 14 -24 Z"
                  fill="${line.color}" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
            <!-- Bright inner circle behind giant mascot emoji -->
            <circle cx="0" cy="-42" r="22" fill="#ffffff" opacity="0.95"/>
            <text x="0" y="-32" text-anchor="middle" font-size="29">${line.charEmoji}</text>
            <!-- Bold Name Badge Pill -->
            <rect x="-36" y="-12" width="72" height="20" rx="10" fill="#0b2545" stroke="#ffffff" stroke-width="2.2"/>
            <text x="0" y="1.5" text-anchor="middle" font-size="10.5" font-weight="900" fill="#ffffff">${esc(shortName)}</text>
          </g>
        </g>
      `;
    }).join('');

    const starSt = stations[starId];
    const modeHeader = state.config.mode === 'coop'
      ? `🤝 團隊星星 ${state.teamStars}/${state.config.coopStarGoal} · ⭐ ${starSt.zh} ${starSt.en}`
      : `🏁 第 ${state.round}/${state.config.maxRounds} 回合 · ⭐ 星星站：${starSt.zh} ${starSt.en}`;

    return `
      <svg viewBox="0 0 1120 720" class="mtr-board-svg ${ui.mapZoomed ? 'is-zoomed' : ''}" role="img" aria-label="Official Hong Kong MTR System Map Board">
        <defs>
          <filter id="tokenShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0b2545" flood-opacity="0.34"/>
          </filter>
        </defs>

        <!-- Ocean Background (Official MTR Sea Blue) -->
        <rect x="0" y="0" width="1120" height="720" fill="#bfe3f7"/>

        <!-- Official MTR Top Navy Banner -->
        <rect x="0" y="0" width="1120" height="46" fill="#0b2545"/>
        <text x="24" y="31" font-size="22" font-weight="900" fill="#ffffff" letter-spacing="2">港鐵路綫圖</text>
        <text x="166" y="30" font-size="18" font-weight="700" fill="#bae6fd">MTR system map</text>
        <rect x="650" y="8" width="448" height="30" rx="15" fill="#163a66" stroke="#facc15" stroke-width="2"/>
        <text x="874" y="28" text-anchor="middle" font-size="13.5" font-weight="900" fill="#facc15">${esc(modeHeader)}</text>

        <!-- ========== AUTHENTIC HONG KONG GEOGRAPHY (Matching Official MTR Map) ========== -->
        <!-- Shenzhen / Mainland Grey Band (Top-Left) -->
        <path d="M 185 46 L 435 46 L 455 110 L 380 155 L 285 150 L 210 112 Z" fill="#e2e8f0"/>
        <text x="278" y="96" text-anchor="middle" font-size="14" font-weight="800" fill="#94a3b8">深圳 Shenzhen</text>

        <!-- New Territories & Kowloon Main Landmass -->
        <path d="M 78 92 L 218 92 L 296 146 L 410 146 L 470 96 L 635 96 L 700 184 L 732 162 L 788 106 L 1066 106 L 1066 226 L 970 250 L 976 306 L 1068 306 L 1068 518 L 930 518 L 882 462 L 856 432 L 872 370 L 826 394 L 788 446 L 736 490 L 656 520 L 538 524 L 460 486 L 414 404 L 354 348 L 154 348 L 122 292 L 78 292 Z"
              fill="#ffffff" stroke="#a6d4ee" stroke-width="2"/>

        <!-- Lantau Island (Bottom-Left) -->
        <path d="M 96 470 L 180 398 L 286 382 L 324 416 L 328 506 L 236 558 L 138 564 L 96 520 Z"
              fill="#ffffff" stroke="#a6d4ee" stroke-width="2"/>

        <!-- Hong Kong Island (Bottom Center-Right) -->
        <path d="M 244 574 L 330 554 L 548 548 L 788 552 L 960 550 L 1066 610 L 1066 694 L 948 696 L 866 666 L 760 694 L 532 694 L 456 648 L 418 700 L 348 700 L 348 652 L 244 624 Z"
              fill="#ffffff" stroke="#a6d4ee" stroke-width="2"/>

        <!-- Subtle Region Watermarks (Exact Official MTR Style) -->
        <text x="530" y="214" text-anchor="middle" font-size="16" font-weight="800" fill="#cbd5e1">新界 New Territories</text>
        <text x="730" y="388" text-anchor="middle" font-size="15" font-weight="800" fill="#cbd5e1">九龍 Kowloon</text>
        <text x="752" y="646" text-anchor="middle" font-size="16" font-weight="800" fill="#cbd5e1">港島 Hong Kong Island</text>
        <text x="148" y="544" text-anchor="middle" font-size="14" font-weight="800" fill="#94a3b8">大嶼山 Lantau</text>

        <!-- ========== ALL 10 OFFICIAL HONG KONG MTR LINES ========== -->
        <!-- High Speed Rail (Grey) to West Kowloon -->
        <path d="M 304 46 L 304 206 Q 304 226 324 226 L 448 226 Q 468 226 468 246 L 468 476"
              fill="none" stroke="#94a3b8" stroke-width="5" stroke-linejoin="round" opacity="0.65"/>

        <!-- Light Rail (Gold Accent in Tuen Mun / Tin Shui Wai) -->
        <path d="M 104 128 L 138 128 L 138 258 L 104 258 Z M 104 188 L 138 188"
              fill="none" stroke="#d4a017" stroke-width="3.5" stroke-linejoin="round" opacity="0.8"/>

        <!-- 🟤 Tuen Ma Line (#9A3B26): Tuen Mun -> Tsuen Wan West -> Mei Foo -> Nam Cheong -> Austin -> Hung Hom -> Kai Tak -> Diamond Hill -> Tai Wai -> Wu Kai Sha -->
        <path d="M 134 246 L 134 148 Q 134 130 150 130 Q 166 130 166 148 L 166 244 Q 166 262 188 262 L 396 262 Q 418 262 418 286 L 418 316 L 404 382 L 504 484 L 580 502 L 664 492 L 732 454 L 816 378 L 816 282 Q 816 262 798 262 L 686 262 Q 664 262 664 256 L 664 242 Q 664 228 682 228 L 724 228 Q 742 228 742 208 L 742 150 Q 742 132 764 132 L 1034 132"
              fill="none" stroke="#9A3B26" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🩵 East Rail Line (#53B7E8): Lo Wu / Sheung Shui -> Sha Tin -> Tai Wai -> Kowloon Tong -> Hung Hom -> Exhibition Centre -> Admiralty -->
        <path d="M 382 132 L 642 132 Q 664 132 664 154 L 664 492 Q 664 522 630 538 L 570 554 L 548 582"
              fill="none" stroke="#53B7E8" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🟠 Tung Chung Line (#F7943E) & 🟦 Airport Express (#00888A) -->
        <path d="M 206 502 L 258 432 L 316 376 L 348 316 L 392 316 Q 404 316 404 330 L 404 544 Q 404 562 424 562 L 472 562"
              fill="none" stroke="#F7943E" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 192 428 L 168 468 Q 168 484 188 484 L 246 426 L 310 368 L 394 368 L 394 552 Q 394 570 416 570 L 472 570"
              fill="none" stroke="#00888A" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🩷 Disneyland Resort Line (#F173AC) -->
        <path d="M 258 432 L 294 456 L 294 488"
              fill="none" stroke="#F173AC" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🔴 Tsuen Wan Line (#E2231A): Tsuen Wan -> Mei Foo -> Prince Edward -> Mong Kok -> Jordan -> TST -> Admiralty -> Central -->
        <path d="M 184 316 L 548 316 Q 568 316 568 336 L 568 552 Q 568 574 548 574 L 472 574"
              fill="none" stroke="#E2231A" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🟢 Kwun Tong Line (#00AB4E): Whampoa -> Mong Kok -> Prince Edward -> Kowloon Tong -> Diamond Hill -> Kowloon Bay -> Kwun Tong -> Yau Tong -> Tiu Keng Leng -->
        <path d="M 738 462 L 692 444 L 578 444 L 578 336 Q 578 316 598 316 L 878 316 Q 898 316 898 336 L 898 446 Q 898 468 924 468 L 982 468"
              fill="none" stroke="#00AB4E" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🟣 Tseung Kwan O Line (#7D499D): North Point -> Quarry Bay -> Yau Tong -> Tiu Keng Leng -> Po Lam / LOHAS Park -->
        <path d="M 804 574 L 872 574 Q 890 574 890 554 L 890 486 Q 890 468 912 468 L 1022 468 Q 1044 468 1044 446 L 1044 374 M 1018 468 L 1046 502"
              fill="none" stroke="#7D499D" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🔵 Island Line (#0071CE): Kennedy Town -> Central -> Admiralty -> Wan Chai -> Causeway Bay -> North Point -> Tai Koo -> Chai Wan -->
        <path d="M 270 582 L 952 582 Q 974 582 992 600 L 1038 646 L 1038 684"
              fill="none" stroke="#0071CE" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- 🍋 South Island Line (#BAC429): Admiralty -> Ocean Park -> Wong Chuk Hang -> South Horizons -->
        <path d="M 548 582 Q 576 582 576 610 L 576 642 Q 576 664 550 664 L 484 664 L 444 684 L 382 684"
              fill="none" stroke="#BAC429" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Iconic Landmarks (Airport & Disneyland badges matching the official map) -->
        <text x="168" y="498" text-anchor="middle" font-size="16">✈️</text>
        <text x="294" y="518" text-anchor="middle" font-size="16">🏰</text>

        <!-- Decorative Terminal End Dots (non-playable authentic map ends) -->
        <g fill="#ffffff" stroke="#475569" stroke-width="2.5">
          <circle cx="382" cy="132" r="5"/><circle cx="1034" cy="132" r="5"/>
          <circle cx="134" cy="252" r="5"/><circle cx="270" cy="582" r="5"/>
          <circle cx="1038" cy="684" r="5"/><circle cx="382" cy="684" r="5"/>
          <circle cx="1044" cy="374" r="5"/><circle cx="206" cy="502" r="5"/>
        </g>
        <g font-size="9" font-weight="700" fill="#64748b">
          <text x="382" y="121" text-anchor="middle">羅湖 Lo Wu</text>
          <text x="1034" y="121" text-anchor="middle">烏溪沙 Wu Kai Sha</text>
          <text x="134" y="270" text-anchor="middle">屯門 Tuen Mun</text>
          <text x="270" y="600" text-anchor="middle">堅尼地城</text>
          <text x="1012" y="688" text-anchor="end">柴灣 Chai Wan</text>
          <text x="382" y="700" text-anchor="middle">海怡半島</text>
          <text x="1032" y="366" text-anchor="end">寶琳 Po Lam</text>
          <text x="206" y="519" text-anchor="middle">東涌</text>
        </g>

        <!-- Aeroplane Chess Cross-Harbour Shortcuts -->
        ${shortcutsSvg}

        <!-- Compact Official MTR Legend Box (Bottom-Left) -->
        <g transform="translate(18, 594)">
          <rect x="0" y="0" width="212" height="110" rx="12" fill="rgba(255,255,255,0.92)" stroke="#94a3b8" stroke-width="1.5"/>
          <text x="10" y="18" font-size="10.5" font-weight="900" fill="#0b2545">🚆 飛行棋同色跳 +4 · ✈️ 過海捷徑</text>
          <g font-size="9.5" font-weight="800" fill="#334155">
            <rect x="10" y="28" width="14" height="5" rx="2.5" fill="#E2231A"/><text x="28" y="34">🔴 荃灣線 🦁</text>
            <rect x="110" y="28" width="14" height="5" rx="2.5" fill="#0071CE"/><text x="128" y="34">🔵 港島線 🐬</text>
            <rect x="10" y="46" width="14" height="5" rx="2.5" fill="#00AB4E"/><text x="28" y="52">🟢 觀塘線 🐸</text>
            <rect x="110" y="46" width="14" height="5" rx="2.5" fill="#D97706"/><text x="128" y="52">🟡 屯馬線 🐻</text>
            <rect x="10" y="64" width="14" height="5" rx="2.5" fill="#53B7E8"/><text x="28" y="70">東鐵綫 ERL</text>
            <rect x="110" y="64" width="14" height="5" rx="2.5" fill="#7D499D"/><text x="128" y="70">將軍澳綫 TKO</text>
            <rect x="10" y="82" width="14" height="5" rx="2.5" fill="#F7943E"/><text x="28" y="88">東涌/機鐵</text>
            <rect x="110" y="82" width="14" height="5" rx="2.5" fill="#F173AC"/><text x="128" y="88">迪士尼/南港島</text>
            <text x="10" y="103" font-size="8.8" fill="#64748b">⭐星星 🪙金幣 🎫道具 ❓奇遇 🛠️檢查</text>
          </g>
        </g>

        <!-- 32 Playable MTR Stations -->
        ${stationsSvg}

        <!-- XL Animated Character Pins (Always on top!) -->
        ${trainsSvg}
      </svg>
    `;
  }

  // ==================== SETUP VIEW ====================
  function renderSetupView() {
    const s = ui.setup;
    const totalActive = countEnabledExercises();

    const playersHtml = s.players.slice(0, s.playerCount).map((p, idx) => {
      const line = M.LINE_BY_ID[p.lineId] || M.LINES[idx];
      const canToggleAI = idx > 0; // P1 is always Human child (child goes first!)
      return `
        <div class="player-setup-row" style="border-color:${line.border}; background:${line.softBg}">
          <div class="player-color-dot" style="background:${line.color}" title="${line.nameZh}">${line.trainIcon}</div>
          <input type="text" class="input-field" data-p-name="${idx}" value="${esc(p.name)}" maxlength="16" aria-label="Player ${idx + 1} Name"/>
          <select class="select-field" data-p-diff="${idx}" aria-label="Player ${idx + 1} Difficulty">
            ${Object.values(G.DIFFICULTIES).map((d) => `
              <option value="${d.id}" ${p.difficulty === d.id ? 'selected' : ''}>${d.label}</option>
            `).join('')}
          </select>
          ${canToggleAI ? `
            <button type="button" class="mini-pill-btn" data-p-ai="${idx}">
              ${p.isAI ? '🤖 AI' : '👧 人類'}
            </button>
          ` : `<span class="tag-pill" style="justify-content:center;background:#dcfce7;color:#166534;">⭐ 先行 P1</span>`}
        </div>
      `;
    }).join('');

    const propKeys = ['mat', 'ball', 'cones', 'stones'];

    return `
      <section class="setup-hero">
        <div>
          <h2>🚆 ${bi('港鐵大肌肉派對', 'MTR Motor Party', ' · ')}</h2>
          <p>${bi('融合香港港鐵路線圖 × 瑪利歐派對 × 飛行棋的兒科物理治療大肌肉桌遊', 'HK MTR Map × Mario Party × Aeroplane Chess Gross Motor Therapy Game', ' — ')}</p>
        </div>
        <div class="mtr-line-ribbons">
          ${M.LINES.map((l) => `<span class="line-badge" style="background:${l.color}">${l.trainIcon} ${l.shortZh} ${l.code}</span>`).join('')}
        </div>
      </section>

      <div class="setup-grid">
        <!-- Left: Mode & Players -->
        <div class="card">
          <h3 class="section-title">🎮 ${bi('1. 遊戲模式與玩家', '1. Game Mode & Players')}</h3>

          <div class="option-row">
            <button type="button" class="choice-btn ${s.mode === 'vs' ? 'active' : ''}" data-set-mode="vs">
              <span>⚔️ ${bi('對戰派對模式', 'VS Party Mode')}</span>
              <small>${bi('1P 對戰 AI 或 2–4 人輪流競技', '1P vs AI or 2–4P pass-and-play')}</small>
            </button>
            <button type="button" class="choice-btn ${s.mode === 'coop' ? 'coop-active' : ''}" data-set-mode="coop">
              <span>🤝 ${bi('合作團隊冒險', 'Cooperative Team')}</span>
              <small>${bi('齊心收集團隊星星 & 彩虹特快能量', 'Shared Team Stars & Rainbow Express')}</small>
            </button>
          </div>

          <div class="option-row">
            ${[2, 3, 4].map((cnt) => `
              <button type="button" class="mini-pill-btn ${s.playerCount === cnt ? 'active' : ''}"
                      style="${s.playerCount === cnt ? 'background:#0b2545;color:#facc15;border-color:#0b2545;' : ''}"
                      data-set-pcount="${cnt}">
                ${cnt} ${bi('列車', 'Trains')}
              </button>
            `).join('')}
            <button type="button" class="mini-pill-btn" data-quick-preset="1p_ai">
              👦 ${bi('快速：1P + AI', 'Quick: 1P + AI')}
            </button>
            <button type="button" class="mini-pill-btn" data-quick-preset="2p_human">
              👧👦 ${bi('快速：2P 雙人', 'Quick: 2P Kids')}
            </button>
          </div>

          <div class="players-list">${playersHtml}</div>
          <p style="font-size:0.76rem;color:#475569;margin:10px 0 0;">
            💡 ${bi('每位小朋友可獨立選擇難度（L1–L4），適合不同大肌肉年齡的兄弟姊妹或師生同玩！', 'Each player sets their own L1–L4 difficulty—ideal for mixed-age siblings or therapist + child play!')}
          </p>
        </div>

        <!-- Right: Rules & Clinic Props -->
        <div class="card">
          <h3 class="section-title">⚙️ ${bi('2. 場次節奏與玩法設定', '2. Session Pacing & Rules')}</h3>

          <div class="option-row">
            <button type="button" class="choice-btn ${s.winPreset === 'short' ? 'active' : ''}" data-set-win="short">
              <span>⚡ ${bi('快速 5 回合', 'Short (5R)')}</span>
              <small>${s.mode === 'coop' ? bi('目標 5 顆團隊星', 'Goal: 5 Team Stars') : bi('約 10 分鐘', '~10 min clinic')}</small>
            </button>
            <button type="button" class="choice-btn ${s.winPreset === 'standard' ? 'active' : ''}" data-set-win="standard">
              <span>⭐ ${bi('標準 8 回合', 'Standard (8R)')}</span>
              <small>${s.mode === 'coop' ? bi('目標 8 顆團隊星', 'Goal: 8 Team Stars') : bi('約 15–20 分鐘', '~15–20 min')}</small>
            </button>
            <button type="button" class="choice-btn ${s.winPreset === 'race' ? 'active' : ''}" data-set-win="race">
              <span>🏆 ${bi('星星競速', 'Express Race')}</span>
              <small>${bi('先集 3 星或繞一圈', 'First 3 Stars or 1 Lap')}</small>
            </button>
          </div>

          <div class="option-row">
            <button type="button" class="choice-btn ${s.moveInput === 'dice' ? 'active' : ''}" data-set-input="dice">
              <span>🎲 ${bi('1–6 港鐵骰子', '1–6 MTR Dice')}</span>
              <small>${bi('點數配對強度 1–3', 'Roll maps to Tier 1–3')}</small>
            </button>
            <button type="button" class="choice-btn ${s.moveInput === 'tickets' ? 'active' : ''}" data-set-input="tickets">
              <span>🎫 ${bi('三色速度車票', '3 Speed Tickets')}</span>
              <small>${bi('自選慢/快/特快強度', 'Choose Light/Med/Hard')}</small>
            </button>
          </div>

          <div class="option-row">
            <button type="button" class="choice-btn ${s.starCost === 8 ? 'active' : ''}" data-set-starcost="8">
              <span>🪙 ${bi('標準 8 幣換星', 'Standard (8 Coins)')}</span>
              <small>${bi('瑪利歐派對經濟', 'Classic Mario Party')}</small>
            </button>
            <button type="button" class="choice-btn ${s.starCost === 0 ? 'active' : ''}" data-set-starcost="0">
              <span>🌟 ${bi('幼兒免費領星', 'Preschool Free Star')}</span>
              <small>${bi('經過星星站即領星', 'Zero math for 2–4yo')}</small>
            </button>
          </div>

          <div class="option-row" style="align-items:center;">
            <span style="font-size:0.84rem;font-weight:800;color:#0b2545;">🎉 ${bi('回合派對小遊戲', 'End-of-Round Minigame')}:</span>
            ${[
              { v: 1, zh: '每回合', en: 'Every R' },
              { v: 2, zh: '每 2 回合', en: 'Every 2R' },
              { v: 0, zh: '關閉', en: 'Off' }
            ].map((o) => `
              <button type="button" class="mini-pill-btn"
                      style="${s.minigameFreq === o.v ? 'background:#0071ce;color:#fff;border-color:#0071ce;' : ''}"
                      data-set-mgfreq="${o.v}">${bi(o.zh, o.en)}</button>
            `).join('')}
          </div>

          <hr style="border:none;border-top:1.5px dashed #cbd5e1;margin:12px 0;" />

          <h3 class="section-title">🧰 ${bi('3. 診所器材篩選', '3. Clinic Props Filter')} <span class="tag-pill" style="background:#dcfce7;color:#166534;">${totalActive} ${bi('項動作', 'Tasks')}</span></h3>
          <div class="prop-presets">
            <button type="button" class="mini-pill-btn" data-prop-preset="home">🏠 ${bi('100% 無器材（家居）', 'Prop-Free Only (Home)')}</button>
            <button type="button" class="mini-pill-btn" data-prop-preset="all">🏥 ${bi('全套診所器材', 'All Clinic Props')}</button>
          </div>
          <div class="prop-chips">
            ${propKeys.map((pk) => {
              const pr = G.PROPS[pk];
              const on = s.enabledProps.includes(pk);
              return `
                <button type="button" class="prop-toggle ${on ? 'active' : ''}" data-toggle-prop="${pk}">
                  <span>${on ? '☑️' : '⬜'}</span>
                  <span>${pr.icon} ${bi(pr.label, pr.labelEn)}</span>
                </button>
              `;
            }).join('')}
          </div>

          <button type="button" class="btn-primary-launch" id="btn-start-game">
            🚆 ${bi('啟動港鐵大肌肉派對！', 'Launch MTR Motor Party!')}
          </button>
        </div>
      </div>
    `;
  }

  // ==================== ACTIVE PLAY VIEW ====================
  function renderPlayView() {
    if (!ui.game) {
      return `
        <div class="card" style="text-align:center;padding:40px 20px;">
          <h2>🚆 ${bi('尚未開始遊戲', 'No Active Session')}</h2>
          <p style="color:#475569;">${bi('請先在設定頁選擇玩家與器材，即可出發！', 'Configure players & clinic props on Setup to launch!')}</p>
          <button type="button" class="btn-primary-launch" style="max-width:300px;" data-tab="setup">🎛️ ${bi('前往設定', 'Go to Setup')}</button>
        </div>
      `;
    }

    const st = ui.game;
    const active = E.getActivePlayer(st);
    const activeLine = M.LINE_BY_ID[active.lineId];

    // 3-step predictable schedule indicator
    const step1Cls = st.phase === 'await_roll' ? 'active' : 'done';
    const step2Cls = (st.phase === 'await_exercise' || st.phase === 'await_signal_recovery') ? 'active' : (st.phase === 'turn_resolved' || st.phase === 'await_star_claim' ? 'done' : '');
    const step3Cls = (st.phase === 'turn_resolved' || st.phase === 'await_star_claim' || st.phase === 'await_minigame') ? 'active' : '';

    // Station inspector tooltip
    const inspId = ui.selectedStationId != null ? ui.selectedStationId : active.stationId;
    const inspSt = M.STATIONS[inspId];
    const inspSpace = M.SPACE_TYPES[inspSt.type];
    const inspLine = M.LINE_BY_ID[inspSt.lineId];

    // Cooperative Banner
    const coopHtml = st.config.mode === 'coop' ? `
      <div class="coop-banner">
        <div class="coop-stats-row">
          <span>🤝 ${bi('團隊星星', 'Team Stars')}: ⭐ ${st.teamStars} / ${st.config.coopStarGoal}</span>
          <span>🪙 ${st.teamCoins}</span>
        </div>
        <div style="font-size:0.76rem;font-weight:700;display:flex;justify-content:space-between;">
          <span>🌈 ${bi('彩虹特快能量條', 'Rainbow Express Meter')}</span>
          <span>${st.rainbowMeter}%</span>
        </div>
        <div class="meter-track"><div class="meter-fill" style="width:${st.rainbowMeter}%"></div></div>
      </div>
    ` : '';

    // Player Scorecards
    const cardsHtml = st.players.map((p) => {
      const line = M.LINE_BY_ID[p.lineId];
      const diff = G.DIFFICULTIES[p.difficulty];
      const curSt = M.STATIONS[p.stationId];
      const isTurn = p.id === active.id && st.phase !== 'game_over';
      return `
        <div class="player-card ${isTurn ? 'active-turn' : ''}" style="border-color:${isTurn ? line.color : '#e2e8f0'};">
          <div class="player-card-head">
            <span class="p-name">
              <span style="color:${line.color};">${line.trainIcon}</span>
              <span>${esc(p.name)}</span>
            </span>
            <span class="p-diff-tag" style="background:${diff.bg};color:${diff.color};border:1px solid ${diff.border};">${diff.id}</span>
          </div>
          <div class="p-metrics">
            <span>⭐ ${p.stars}</span>
            ${st.config.mode === 'vs' ? `<span>🪙 ${p.coins}</span>` : ''}
            <span style="font-size:0.74rem;color:#64748b;">🔄 ${p.lapsCompleted}</span>
          </div>
          <div class="p-station-sub">📍 ${p.inDepot ? bi('車廠待命', 'Depot') : bi(curSt.zh, curSt.en)}</div>
          ${p.items.length ? `
            <div class="p-items-mini">
              ${p.items.map((id) => {
                const it = M.ITEM_BY_ID[id];
                return `<span class="item-chip-mini" title="${esc(it.descZh)}">${it.icon} ${esc(it.nameZh)}</span>`;
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    // Action Deck Body based on Phase
    let actionHtml = '';
    if (st.phase === 'await_roll') {
      if (active.isAI) {
        actionHtml = `
          <button type="button" class="btn-ai-turn" id="btn-run-ai">
            🤖 ${bi(`輪到 ${active.name} 出發！`, `Start ${active.name}'s Turn!`)}
          </button>
        `;
      } else {
        // Usable active items bar
        const usableItems = active.items.filter((id) => id === 'express_boost' || id === 'double_coins');
        const itemsBar = (usableItems.length || active.activeItem) ? `
          <div class="usable-items-bar">
            ${active.activeItem ? `
              <span class="use-item-btn used">✅ ${M.ITEM_BY_ID[active.activeItem].icon} ${bi(M.ITEM_BY_ID[active.activeItem].nameZh, M.ITEM_BY_ID[active.activeItem].nameEn)}</span>
            ` : usableItems.map((id) => {
              const it = M.ITEM_BY_ID[id];
              return `<button type="button" class="use-item-btn" data-use-item="${id}">${it.icon} ${bi('使用 ' + it.nameZh, 'Use ' + it.nameEn)}</button>`;
            }).join('')}
          </div>
        ` : '';

        if (st.config.moveInput === 'tickets') {
          actionHtml = `
            ${itemsBar}
            <div class="ticket-grid">
              ${M.TICKETS.map((t) => `
                <button type="button" class="ticket-btn" data-pick-ticket="${t.id}">
                  <span style="font-size:1.5rem;">${t.icon}</span>
                  <span>${bi(t.nameZh, t.nameEn)}</span>
                  <small style="color:#64748b;">${'⭐'.repeat(t.intensity)}</small>
                </button>
              `).join('')}
            </div>
          `;
        } else {
          actionHtml = `
            ${itemsBar}
            <div class="dice-stage">
              <div class="dice-cube ${ui.isRollingDice ? 'rolling' : ''}" id="dice-cube">${ui.diceFace}</div>
              <button type="button" class="btn-roll-big" id="btn-roll-dice" ${ui.isRollingDice ? 'disabled' : ''}>
                <span>🎲 ${bi('擲港鐵骰子出發！', 'Roll MTR Dice!')}</span>
                <small>${bi(`1–2 輕度 · 3–4 標準 · 5–6 挑戰`, '1–2 Light · 3–4 Med · 5–6 Express')}</small>
              </button>
            </div>
          `;
        }
      }
    } else if (st.phase === 'turn_resolved') {
      const highlights = (st.lastEvent && st.lastEvent.highlights) || [];
      actionHtml = `
        <div class="highlights-list">
          ${highlights.map((h) => `
            <div class="highlight-pill">
              <span>${h.icon}</span>
              <span>${esc(bi(h.zh, h.en))}</span>
            </div>
          `).join('')}
        </div>
        <button type="button" class="btn-next-turn" id="btn-next-turn">
          🚆 ${bi('下一位列車出發', 'Next Train Turn')} ➔
        </button>
      `;
    } else if (st.phase === 'game_over') {
      actionHtml = `
        <button type="button" class="btn-primary-launch" id="btn-open-ceremony" style="margin-top:0;">
          🏆 ${bi('查看頒獎典禮與治療紀錄', 'View Awards & Clinical Notes')}
        </button>
      `;
    } else {
      actionHtml = `
        <button type="button" class="btn-roll-big" style="width:100%;" id="btn-reopen-modal">
          📋 ${bi('打開進行中的運動視窗', 'Re-open Active Task Modal')}
        </button>
      `;
    }

    const feedHtml = st.eventFeed.slice(0, 6).map((f) => `
      <div class="feed-row">
        <span>${f.icon}</span>
        <span><strong>R${f.round}</strong> ${esc(bi(f.zh, f.en))}</span>
      </div>
    `).join('');

    return `
      <!-- Predictable 3-Step Visual Schedule -->
      <div class="schedule-bar">
        <div class="sched-step ${step1Cls}">① ${bi('擲骰出發', 'Roll')}</div>
        <div class="sched-step ${step2Cls}">② ${bi('做大肌肉運動', 'Move')}</div>
        <div class="sched-step ${step3Cls}">③ ${bi('港鐵前進', 'Go!')}</div>
      </div>

      <div class="play-layout">
        <!-- Official HK MTR System Map Board -->
        <div class="board-card">
          <div class="location-spotlight" style="border-color:${activeLine.color};background:${activeLine.softBg};">
            <div class="loc-left">
              <span class="loc-avatar" style="background:${activeLine.color};">${activeLine.charEmoji}</span>
              <div>
                <div class="loc-title">${esc(active.name)} ${bi('現在位置', 'is at')} <strong style="color:${activeLine.dark};">【${esc(M.STATIONS[active.stationId].zh)} ${esc(M.STATIONS[active.stationId].en)}】</strong></div>
                <div class="loc-sub">➡️ ${bi('下一站', 'Next')}: ${esc(M.STATIONS[(active.stationId + 1) % M.STATIONS.length].zh)} ${esc(M.STATIONS[(active.stationId + 1) % M.STATIONS.length].en)} · ⭐ ${bi('星星站', 'Star')}: ${esc(M.STATIONS[st.starStationId].zh)}</div>
              </div>
            </div>
            <button type="button" class="mini-pill-btn" id="btn-toggle-zoom">
              ${ui.mapZoomed ? '🔎 ' + bi('恢復全圖', 'Fit Map') : '🔍 ' + bi('放大地圖', 'Zoom Map')}
            </button>
          </div>
          <div class="board-scroll-wrap ${ui.mapZoomed ? 'zoomed' : ''}">
            ${renderMtrBoardSvg(st)}
          </div>
          <div class="station-tooltip">
            <span>
              <span class="line-badge" style="background:${inspLine.color};margin-right:6px;">${inspLine.shortZh}</span>
              <strong>${esc(inspSt.zh)} ${esc(inspSt.en)}</strong>
            </span>
            <span>${inspSpace.icon} ${bi(inspSpace.zh, inspSpace.en)} — ${bi(inspSpace.descZh, inspSpace.descEn)}</span>
          </div>
        </div>

        <!-- Right HUD & Controls -->
        <div class="side-panel">
          ${coopHtml}

          <div class="scoreboard-grid">
            ${cardsHtml}
          </div>

          <div class="action-deck" style="border-color:${activeLine.border};">
            <div class="turn-banner-box" style="border-left-color:${activeLine.color};">
              ${esc(bi(st.turnBanner.zh, st.turnBanner.en))}
            </div>
            ${actionHtml}
          </div>

          <div class="feed-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:0.84rem;color:#0b2545;">📜 ${bi('港鐵行車日誌', 'MTR Journey Log')}</strong>
              <button type="button" class="mini-pill-btn" style="min-height:32px;padding:3px 10px;" id="btn-end-early">🏁 ${bi('提前結算', 'Finish Now')}</button>
            </div>
            <div class="feed-list">
              ${feedHtml || `<span style="color:#94a3b8;">${bi('準備出發！', 'Ready for departure!')}</span>`}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== LIBRARY VIEW (160 EXERCISES + LOCAL PHOTO UPLOAD) ====================
  function renderLibraryView() {
    const f = ui.libFilter;
    const list = (G.EXERCISES || []).filter((e) => {
      if (f.diff !== 'ALL' && e.difficulty !== f.diff) return false;
      if (f.prop !== 'ALL' && (e.prop || 'none') !== f.prop) return false;
      if (f.domain !== 'ALL' && e.domain !== f.domain) return false;
      return true;
    });

    const photoCount = P ? P.getPhotoCount() : 0;

    return `
      <div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <div>
            <h2 class="section-title" style="margin:0;">📚 ${bi('160 項大肌肉運動資料庫', '160-Exercise Gross Motor Library')}</h2>
            <p style="margin:4px 0 0;font-size:0.82rem;color:#475569;">
              ${bi(`120 無器材 + 40 診所器材 · 本機已上傳 ${photoCount} 張診所示範照（僅保存於本機裝置）`, `120 Prop-Free + 40 Clinic Props · ${photoCount} clinic photos saved locally in IndexedDB`)}
            </p>
          </div>
          <button type="button" class="mini-pill-btn" id="btn-lib-gender">
            ${ui.gender === 'girl' ? '👧 ' + bi('女孩示範圖', 'Girl Model') : '👦 ' + bi('男孩示範圖', 'Boy Model')}
          </button>
        </div>

        <div class="lib-filters">
          <select class="select-field" style="width:auto;" id="lib-filter-diff">
            <option value="ALL">${bi('全部難度 (L1–L4)', 'All Levels')}</option>
            ${Object.values(G.DIFFICULTIES).map((d) => `<option value="${d.id}" ${f.diff === d.id ? 'selected' : ''}>${d.label}</option>`).join('')}
          </select>
          <select class="select-field" style="width:auto;" id="lib-filter-prop">
            <option value="ALL">${bi('全部器材', 'All Equipment')}</option>
            ${Object.values(G.PROPS).map((pr) => `<option value="${pr.id}" ${f.prop === pr.id ? 'selected' : ''}>${pr.icon} ${bi(pr.label, pr.labelEn)}</option>`).join('')}
          </select>
          <select class="select-field" style="width:auto;" id="lib-filter-domain">
            <option value="ALL">${bi('全部領域', 'All Domains')}</option>
            ${Object.values(G.DOMAINS).map((dm) => `<option value="${dm.id}" ${f.domain === dm.id ? 'selected' : ''}>${dm.icon} ${bi(dm.label, dm.labelEn)}</option>`).join('')}
          </select>
          <span class="tag-pill" style="align-self:center;background:#e0f2fe;color:#0369a1;">${list.length} / ${G.EXERCISES.length}</span>
        </div>

        <div class="lib-grid">
          ${list.map((ex) => {
            const diff = G.DIFFICULTIES[ex.difficulty];
            const dom = G.DOMAINS[ex.domain];
            const pr = G.PROPS[ex.prop || 'none'];
            const hasPhoto = P && P.getPhotoSync(ex.id);
            return `
              <div class="lib-card">
                <div class="ex-badges">
                  <span class="tag-pill" style="background:${diff.bg};color:${diff.color};">${ex.id}</span>
                  <span class="tag-pill">${dom.icon} ${ex.posture}</span>
                  <span class="tag-pill" style="background:${pr.bg};color:${pr.color};">${pr.icon} ${pr.label}</span>
                  <span class="tag-pill">${'⭐'.repeat(ex.intensity)}</span>
                </div>
                ${S.renderExerciseVisual(ex, { compact: true, gender: ui.gender })}
                <strong style="font-size:0.9rem;color:#0b2545;">${esc(bi(ex.name, ex.nameEn, ' · '))}</strong>
                <div style="font-size:0.78rem;color:#475569;">
                  🎯 ${esc(bi(ex.baseText, ex.baseTextEn))} · ✨ ${esc(bi(ex.bonusText, ex.bonusTextEn))}
                </div>
                <div style="font-size:0.76rem;color:#92400e;background:#fefce8;padding:6px 8px;border-radius:10px;">
                  💬 ${esc(bi(ex.cue, ex.cueEn))}
                </div>
                <div class="lib-card-actions">
                  <button type="button" class="mini-pill-btn" style="flex:1;" data-upload-photo="${ex.id}">
                    📷 ${hasPhoto ? bi('更換照片', 'Replace Photo') : bi('上傳診所照', 'Upload Photo')}
                  </button>
                  ${hasPhoto ? `<button type="button" class="mini-pill-btn" data-delete-photo="${ex.id}">🗑️</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // ==================== CLINICAL SUMMARY VIEW ====================
  function renderSummaryView() {
    if (!ui.game) {
      return `
        <div class="card" style="text-align:center;padding:40px 20px;">
          <h2>📋 ${bi('尚無治療紀錄', 'No Session Notes Yet')}</h2>
          <p style="color:#475569;">${bi('開始遊戲並完成運動任務後，系統會自動生成可一鍵複製的臨床紀錄。', 'Start a game and judge motor tasks to generate copy-ready clinical notes.')}</p>
        </div>
      `;
    }

    const st = ui.game;
    const summaryText = E.formatClinicalSummary(st);

    const awardsHtml = st.bonusStarsAwarded && st.bonusStarsAwarded.length ? `
      <h3 class="section-title">🌟 ${bi('瑪利歐派對頒獎典禮', 'Mario Party Bonus Stars Ceremony')}</h3>
      <div class="ceremony-grid">
        ${st.bonusStarsAwarded.map((aw) => `
          <div class="award-card">
            <div style="font-size:2rem;">${aw.icon}</div>
            <div style="font-weight:900;color:#92400e;margin:4px 0;">${esc(bi(aw.titleZh, aw.titleEn))}</div>
            <div style="font-weight:800;font-size:1rem;color:#0b2545;">${esc(aw.playerName)}</div>
            <div style="font-size:0.78rem;color:#78350f;margin-top:3px;">${esc(bi(aw.metricZh, aw.metricEn))}</div>
          </div>
        `).join('')}
      </div>
    ` : '';

    return `
      <div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <h2 class="section-title" style="margin:0;">📋 ${bi('臨床治療紀錄與派對頒獎', 'Clinical Session Summary & Awards')}</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-helper" id="btn-copy-summary">📋 ${bi('一鍵複製臨床紀錄', 'Copy Clinical Notes')}</button>
            <button type="button" class="btn-secondary" data-tab="setup">🔄 ${bi('開新局', 'New Session')}</button>
          </div>
        </div>

        ${awardsHtml}

        <h3 class="section-title" style="margin-top:14px;">📝 ${bi('純文字病歷／進度摘要', 'Plain-Text Clinical Documentation')}</h3>
        <pre class="summary-pre" id="summary-text-pre">${esc(summaryText)}</pre>
      </div>
    `;
  }

  // ==================== MODAL RENDERERS ====================
  function renderActiveModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    const st = ui.game;

    if (!st || ui.tab !== 'play') {
      root.classList.add('hidden');
      root.innerHTML = '';
      return;
    }

    if (st.phase === 'await_exercise' && st.pendingMove) {
      const pm = st.pendingMove;
      const ex = pm.exercise;
      const player = E.getActivePlayer(st);
      const line = M.LINE_BY_ID[player.lineId];
      const diff = G.DIFFICULTIES[ex.difficulty];
      const dom = G.DOMAINS[ex.domain];
      const pr = G.PROPS[ex.prop || 'none'];
      const prev = pm.preview;
      const bonusExtra = ui.bonusChecked ? prev.independent.bonusExtraCoins : 0;

      const helperHtml = ex.unit === '秒' ? `
        <div class="helper-box">
          <div>
            <div style="font-size:0.76rem;font-weight:700;color:#0369a1;">⏱️ ${bi('靜態姿勢倒數計時器', 'Posture Countdown Timer')}</div>
            <div class="helper-readout" id="timer-display">${ui.timerRemaining} ${bi('秒', 'sec')}</div>
          </div>
          <div class="helper-actions">
            <button type="button" class="btn-helper" id="btn-timer-toggle">${ui.timerRunning ? '⏸️ ' + bi('暫停', 'Pause') : '▶️ ' + bi('開始計時', 'Start')}</button>
            <button type="button" class="btn-helper secondary" id="btn-timer-reset">🔄</button>
          </div>
        </div>
      ` : `
        <div class="helper-box">
          <div>
            <div style="font-size:0.76rem;font-weight:700;color:#0369a1;">🔢 ${bi('動作次數計數器', 'Rep Counter')} (${bi('目標', 'Target')}: ${ex.baseNum} / ✨${ex.bonusNum})</div>
            <div class="helper-readout" id="rep-display">${ui.repCount} / ${ex.baseNum} ${ex.unit}</div>
          </div>
          <div class="helper-actions">
            <button type="button" class="btn-helper" id="btn-rep-plus">+1 ${ex.unit}</button>
            <button type="button" class="btn-helper secondary" id="btn-rep-reset">🔄</button>
          </div>
        </div>
      `;

      root.innerHTML = `
        <div class="modal-sheet">
          <div class="sheet-handle"></div>
          <div class="modal-header" style="background:${line.softBg};">
            <div>
              <span class="line-badge" style="background:${line.color};">${line.trainIcon} ${esc(player.name)}</span>
              <span class="tag-pill" style="margin-left:4px;background:#fef08a;color:#854d0e;">🎲 ${pm.rolled}${pm.bonusSteps ? ` +${pm.bonusSteps}` : ''} ${bi('站', 'Steps')}</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="mini-pill-btn" id="btn-swap-ex" title="Swap Exercise">🔄 ${bi('換題', 'Swap')}</button>
              <button type="button" class="mini-pill-btn" id="btn-toggle-stick" title="Toggle Stick Figure">🤸</button>
              <button type="button" class="mini-pill-btn" data-upload-photo="${ex.id}" title="Upload Clinic Photo">📷</button>
            </div>
          </div>

          <div class="modal-body">
            <div class="ex-top-grid">
              <div>${S.renderExerciseVisual(ex, { forceStick: ui.modalForceStick, gender: ui.gender })}</div>
              <div>
                <div class="ex-badges">
                  <span class="tag-pill" style="background:${diff.bg};color:${diff.color};">${diff.id}</span>
                  <span class="tag-pill">${esc(bi(ex.tierBadge, ex.tierBadgeEn))}</span>
                  <span class="tag-pill">${dom.icon} ${ex.posture}</span>
                  <span class="tag-pill" style="background:${pr.bg};color:${pr.color};">${pr.icon} ${bi(pr.label, pr.labelEn)}</span>
                </div>
                <h3 style="margin:4px 0 6px;font-size:1.05rem;color:#0b2545;">${esc(bi(ex.name, ex.nameEn, ' · '))}</h3>
                <div style="font-size:0.88rem;font-weight:800;color:#0284c7;">🎯 ${bi('基本目標', 'Base Goal')}: ${esc(bi(ex.baseText, ex.baseTextEn))}</div>
                <div class="cue-bubble">💬 「${esc(bi(ex.cue, ex.cueEn))}」</div>
              </div>
            </div>
            ${helperHtml}
          </div>

          <div class="modal-footer-sticky">
            <label class="bonus-check-bar">
              <input type="checkbox" id="chk-bonus" ${ui.bonusChecked ? 'checked' : ''} />
              <span>
                ✨ <strong>${bi('達成加碼獎賞', 'Bonus Challenge')} (+${prev.independent.bonusExtraCoins} 🪙 & 🚀)</strong>：
                ${esc(bi(ex.bonusText, ex.bonusTextEn))}
              </span>
            </label>

            <div class="judge-row">
              <button type="button" class="btn-judge fail" data-judge-move="failed">
                <span>❌ ${bi('未能完成', 'Try Again')}</span>
                <small>${bi('原地 +1🪙', 'Stay +1🪙')}</small>
              </button>
              <button type="button" class="btn-judge assist" data-judge-move="assisted">
                <span>🤝 ${bi('協助完成', 'Assisted')}</span>
                <small>${bi(`進${prev.assisted.steps}站 +${prev.assisted.coins + bonusExtra}🪙`, `Go ${prev.assisted.steps} +${prev.assisted.coins + bonusExtra}🪙`)}</small>
              </button>
              <button type="button" class="btn-judge indep" data-judge-move="independent">
                <span>⭐ ${bi('獨立完成', 'Independent')}</span>
                <small>${bi(`進${prev.independent.steps}站 +${prev.independent.coins + bonusExtra}🪙`, `Go ${prev.independent.steps} +${prev.independent.coins + bonusExtra}🪙`)}</small>
              </button>
            </div>
          </div>
        </div>
      `;
      root.classList.remove('hidden');
      return;
    }

    if (st.phase === 'await_star_claim' && st.pendingStar) {
      const ps = st.pendingStar;
      const player = E.getActivePlayer(st);
      const starSt = M.STATIONS[ps.stationId];
      root.innerHTML = `
        <div class="modal-sheet">
          <div class="sheet-handle"></div>
          <div class="modal-header" style="background:#fef9c3;">
            <strong style="font-size:1.1rem;color:#854d0e;">⭐ ${bi('港鐵星星轉車站！', 'MTR Star Interchange!')}</strong>
          </div>
          <div class="modal-body" style="text-align:center;padding:24px 18px;">
            <div style="font-size:4rem;margin-bottom:8px;">⭐🚆✨</div>
            <h2 style="margin:0 0 8px;color:#0b2545;">${esc(player.name)} ${bi('到達', 'reached')} ${esc(starSt.zh)} ${esc(starSt.en)}!</h2>
            <p style="font-size:0.95rem;color:#475569;margin:0 0 14px;">
              ${ps.cost === 0
                ? bi('幼兒免費星星模式！立即領取 1 顆閃亮港鐵星星！', 'Preschool Free Star Mode! Claim your sparkling MTR Star!')
                : bi(`使用 ${ps.cost} 枚八達通金幣${ps.usesDiscount ? '（已套用半價星星券！）' : ''}換領 1 顆港鐵星星！`, `Spend ${ps.cost} Octopus Coins${ps.usesDiscount ? ' (Half-Price Pass!)' : ''} to claim 1 MTR Star!`)}
            </p>
          </div>
          <div class="modal-footer-sticky">
            <button type="button" class="btn-primary-launch" style="margin:0;background:linear-gradient(135deg,#eab308,#f97316);" data-claim-star="yes">
              ⭐ ${bi('立即領取港鐵星星！', 'Claim MTR Star!')} ${ps.cost > 0 ? `(-${ps.cost} 🪙)` : '(FREE!)'}
            </button>
            ${ps.cost > 0 ? `<button type="button" class="btn-secondary" data-claim-star="no">${bi('暫時保留金幣', 'Save Coins for Later')}</button>` : ''}
          </div>
        </div>
      `;
      root.classList.remove('hidden');
      return;
    }

    if (st.phase === 'await_signal_recovery' && st.pendingSignal) {
      const ps = st.pendingSignal;
      const ex = ps.exercise;
      const player = E.getActivePlayer(st);
      const stObj = M.STATIONS[ps.stationId];
      root.innerHTML = `
        <div class="modal-sheet">
          <div class="sheet-handle"></div>
          <div class="modal-header" style="background:#fff7ed;">
            <strong style="color:#9a3412;">🛠️ ${bi(`訊號檢查站：${stObj.zh}`, `Signal Check: ${stObj.en}`)}</strong>
            <button type="button" class="mini-pill-btn" id="btn-swap-ex">🔄 ${bi('換題', 'Swap')}</button>
          </div>
          <div class="modal-body">
            <p style="margin:0 0 10px;font-size:0.88rem;font-weight:700;color:#7c2d12;">
              ${esc(player.name)}：${bi('完成這個靜態平衡姿勢，立即修復港鐵訊號並守護全部金幣！', 'Hold this steady posture to clear the signal and protect all Coins!')}
            </p>
            <div class="ex-top-grid">
              <div>${S.renderExerciseVisual(ex, { gender: ui.gender })}</div>
              <div>
                <h3 style="margin:0 0 6px;font-size:1rem;">${esc(bi(ex.name, ex.nameEn, ' · '))}</h3>
                <div style="font-weight:800;color:#0284c7;">🎯 ${esc(bi(ex.baseText, ex.baseTextEn))}</div>
                <div class="cue-bubble">💬 「${esc(bi(ex.cue, ex.cueEn))}」</div>
              </div>
            </div>
            <div class="helper-box">
              <div>
                <div style="font-size:0.76rem;font-weight:700;color:#0369a1;">⏱️ ${bi('定格計時器', 'Hold Timer')}</div>
                <div class="helper-readout" id="timer-display">${ui.timerRemaining} ${bi('秒', 'sec')}</div>
              </div>
              <div class="helper-actions">
                <button type="button" class="btn-helper" id="btn-timer-toggle">${ui.timerRunning ? '⏸️' : '▶️ ' + bi('開始', 'Start')}</button>
                <button type="button" class="btn-helper secondary" id="btn-timer-reset">🔄</button>
              </div>
            </div>
          </div>
          <div class="modal-footer-sticky">
            <div class="judge-row">
              <button type="button" class="btn-judge fail" data-judge-signal="failed">
                <span>❌ ${bi('未完成', 'Skip')}</span>
                <small>-2 🪙</small>
              </button>
              <button type="button" class="btn-judge assist" data-judge-signal="assisted">
                <span>🤝 ${bi('協助完成', 'Assisted')}</span>
                <small>${bi('守住金幣！', 'Keep Coins!')}</small>
              </button>
              <button type="button" class="btn-judge indep" data-judge-signal="independent">
                <span>⭐ ${bi('獨立完成', 'Independent')}</span>
                <small>${bi('守住 +1 🪙', 'Keep +1 🪙')}</small>
              </button>
            </div>
          </div>
        </div>
      `;
      root.classList.remove('hidden');
      return;
    }

    if (st.phase === 'await_minigame' && st.pendingMinigame) {
      const mg = st.pendingMinigame.minigame;
      const humans = st.players.filter((p) => !p.isAI);
      humans.forEach((p) => {
        if (!ui.mgRatings[p.id]) ui.mgRatings[p.id] = 'independent';
      });

      root.innerHTML = `
        <div class="modal-sheet">
          <div class="sheet-handle"></div>
          <div class="modal-header" style="background:linear-gradient(90deg,#fef08a,#fed7aa);">
            <strong style="font-size:1.05rem;color:#7c2d12;">🎉 ${bi(`第 ${st.round} 回合派對小遊戲`, `Round ${st.round} Party Minigame`)}</strong>
            <span class="tag-pill" style="background:#fff;">${mg.icon} ${mg.posture}</span>
          </div>
          <div class="modal-body">
            <div class="ex-top-grid">
              <div>${S.getStickFigureSvg(mg.poseKey, false)}</div>
              <div>
                <h3 style="margin:0 0 6px;font-size:1.1rem;color:#0b2545;">${mg.icon} ${esc(bi(mg.nameZh, mg.nameEn, ' · '))}</h3>
                <div class="cue-bubble" style="margin-top:4px;">${esc(bi(mg.ruleZh, mg.ruleEn))}</div>
              </div>
            </div>

            <div class="helper-box">
              <div>
                <div style="font-size:0.76rem;font-weight:700;color:#0369a1;">⏱️ ${bi('小遊戲計時', 'Minigame Timer')}</div>
                <div class="helper-readout" id="timer-display">${ui.timerRemaining} ${bi('秒', 'sec')}</div>
              </div>
              <div class="helper-actions">
                <button type="button" class="btn-helper" id="btn-timer-toggle">${ui.timerRunning ? '⏸️ ' + bi('暫停', 'Pause') : '▶️ ' + bi('開始', 'Start')}</button>
                <button type="button" class="btn-helper secondary" id="btn-timer-reset">🔄</button>
              </div>
            </div>

            <div style="margin-top:12px;">
              <strong style="display:block;margin-bottom:8px;font-size:0.88rem;color:#0b2545;">🏅 ${bi('治療師為每位小朋友評分（人人有獎！）', 'Rate Each Child (Everyone Earns Coins!)')}</strong>
              ${humans.map((p) => {
                const line = M.LINE_BY_ID[p.lineId];
                const cur = ui.mgRatings[p.id] || 'independent';
                return `
                  <div class="mg-player-row">
                    <span style="font-weight:800;color:${line.dark};">${line.trainIcon} ${esc(p.name)}</span>
                    <div class="mg-rating-group">
                      <button type="button" class="mg-rate-btn ${cur === 'independent' ? 'active-indep' : ''}" data-mg-player="${p.id}" data-mg-val="independent">⭐ +5🪙</button>
                      <button type="button" class="mg-rate-btn ${cur === 'assisted' ? 'active-assist' : ''}" data-mg-player="${p.id}" data-mg-val="assisted">🤝 +3🪙</button>
                      <button type="button" class="mg-rate-btn ${cur === 'failed' ? 'active-fail' : ''}" data-mg-player="${p.id}" data-mg-val="failed">👏 +1🪙</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          <div class="modal-footer-sticky">
            <button type="button" class="btn-next-turn" id="btn-finish-minigame">
              ✅ ${bi('發放金幣並進入下一回合！', 'Award Coins & Start Next Round!')}
            </button>
          </div>
        </div>
      `;
      root.classList.remove('hidden');
      return;
    }

    root.classList.add('hidden');
    root.innerHTML = '';
  }

  // ==================== MASTER RENDER ====================
  function render() {
    // Sync nav tabs
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === ui.tab);
    });

    // Header control badges
    const langBtn = document.getElementById('btn-lang');
    if (langBtn) langBtn.textContent = ui.lang === 'bi' ? '雙語' : (ui.lang === 'zh' ? '中文' : 'EN');
    const genderBtn = document.getElementById('btn-gender');
    if (genderBtn) genderBtn.textContent = ui.gender === 'girl' ? '👧' : '👦';
    const sfxBtn = document.getElementById('btn-sfx');
    if (sfxBtn) {
      sfxBtn.textContent = A.isSfxOn() ? '🔊' : '🔇';
      sfxBtn.classList.toggle('active', A.isSfxOn());
    }
    const bgmBtn = document.getElementById('btn-bgm');
    if (bgmBtn) {
      bgmBtn.textContent = A.isBgmOn() ? '🎵' : '🔕';
      bgmBtn.classList.toggle('active', A.isBgmOn());
    }

    const main = document.getElementById('main-content');
    if (!main) return;
    if (ui.tab === 'setup') main.innerHTML = renderSetupView();
    else if (ui.tab === 'play') main.innerHTML = renderPlayView();
    else if (ui.tab === 'library') main.innerHTML = renderLibraryView();
    else if (ui.tab === 'summary') main.innerHTML = renderSummaryView();

    renderActiveModal();
  }

  // ==================== INTERACTIONS & TIMERS ====================
  function toggleCountdownTimer(defaultSecs) {
    if (ui.timerRunning) {
      stopTimer();
      renderActiveModal();
      return;
    }
    if (ui.timerRemaining <= 0) ui.timerRemaining = defaultSecs || 5;
    ui.timerRunning = true;
    A.playTimerTick(false);
    renderActiveModal();
    ui.timerInterval = setInterval(() => {
      ui.timerRemaining = Math.max(0, ui.timerRemaining - 1);
      const disp = document.getElementById('timer-display');
      if (disp) disp.textContent = `${ui.timerRemaining} ${bi('秒', 'sec')}`;
      if (ui.timerRemaining <= 0) {
        A.playTimerTick(true);
        stopTimer();
        renderActiveModal();
      } else {
        A.playTimerTick(false);
      }
    }, 1000);
  }

  function handleRollDice() {
    if (!ui.game || ui.isRollingDice) return;
    ui.isRollingDice = true;
    let ticks = 0;
    const faces = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];
    render();

    const rollTimer = setInterval(() => {
      ticks += 1;
      ui.diceFace = faces[Math.floor(Math.random() * 6)];
      A.playDiceTick();
      const cube = document.getElementById('dice-cube');
      if (cube) cube.textContent = ui.diceFace;

      if (ticks >= 7) {
        clearInterval(rollTimer);
        const res = E.rollMove(ui.game);
        ui.isRollingDice = false;
        if (res.ok && res.pending) {
          ui.diceFace = faces[res.pending.rolled - 1];
          initExerciseHelpers(res.pending.exercise);
          A.playMtrChime();
        }
        render();
      }
    }, 85);
  }

  function bindGlobalEvents() {
    // Photo file upload handler
    const fileInput = document.getElementById('clinic-photo-input');
    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !ui.uploadTargetId) return;
        try {
          const dataUrl = await P.processImageFile(file);
          await P.savePhoto(ui.uploadTargetId, dataUrl);
          ui.modalForceStick = false;
          showToast(bi('已保存診所示範照於本機裝置！', 'Clinic demo photo saved locally!'));
          render();
        } catch (err) {
          console.error(err);
          showToast(bi('照片讀取失敗，請重試', 'Failed to read image'));
        } finally {
          fileInput.value = '';
          ui.uploadTargetId = null;
        }
      });
    }

    // Input & select delegations
    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.pName != null) {
        const idx = Number(t.dataset.pName);
        if (ui.setup.players[idx]) ui.setup.players[idx].name = t.value;
      }
    });

    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.pDiff != null) {
        const idx = Number(t.dataset.pDiff);
        if (ui.setup.players[idx]) ui.setup.players[idx].difficulty = t.value;
        return;
      }
      if (t.id === 'chk-bonus') {
        ui.bonusChecked = !!t.checked;
        if (ui.bonusChecked) A.playOctopusBeep();
        renderActiveModal();
        return;
      }
      if (t.id === 'lib-filter-diff') { ui.libFilter.diff = t.value; render(); return; }
      if (t.id === 'lib-filter-prop') { ui.libFilter.prop = t.value; render(); return; }
      if (t.id === 'lib-filter-domain') { ui.libFilter.domain = t.value; render(); return; }
    });

    // Click delegations
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('button, .station-node');
      if (!btn) return;

      // Station click tooltip on SVG map
      if (btn.classList.contains('station-node')) {
        ui.selectedStationId = Number(btn.dataset.stationId);
        A.playOctopusBeep();
        render();
        return;
      }

      // Tabs
      if (btn.dataset.tab) {
        stopTimer();
        ui.tab = btn.dataset.tab;
        render();
        return;
      }

      // Header toggles
      if (btn.id === 'btn-lang') {
        ui.lang = ui.lang === 'bi' ? 'zh' : (ui.lang === 'zh' ? 'en' : 'bi');
        render();
        return;
      }
      if (btn.id === 'btn-gender' || btn.id === 'btn-lib-gender') {
        ui.gender = ui.gender === 'boy' ? 'girl' : 'boy';
        window.PT_DEMO_GENDER = ui.gender;
        render();
        return;
      }
      if (btn.id === 'btn-sfx') { A.toggleSfx(); render(); return; }
      if (btn.id === 'btn-bgm') { A.toggleBgm(); render(); return; }
      if (btn.id === 'btn-toggle-zoom') {
        ui.mapZoomed = !ui.mapZoomed;
        A.playOctopusBeep();
        render();
        if (ui.mapZoomed && ui.game) {
          const wrap = document.querySelector('.board-scroll-wrap');
          const act = E.getActivePlayer(ui.game);
          const stObj = act && M.STATIONS[act.stationId];
          if (wrap && stObj) {
            const targetX = (stObj.x / 1120) * wrap.scrollWidth - wrap.clientWidth / 2;
            const targetY = (stObj.y / 720) * wrap.scrollHeight - wrap.clientHeight / 2;
            wrap.scrollTo({ left: Math.max(0, targetX), top: Math.max(0, targetY), behavior: 'smooth' });
          }
        }
        return;
      }

      // Setup controls
      if (btn.dataset.setMode) { ui.setup.mode = btn.dataset.setMode; render(); return; }
      if (btn.dataset.setPcount) { ui.setup.playerCount = Number(btn.dataset.setPcount); render(); return; }
      if (btn.dataset.setWin) { ui.setup.winPreset = btn.dataset.setWin; render(); return; }
      if (btn.dataset.setInput) { ui.setup.moveInput = btn.dataset.setInput; render(); return; }
      if (btn.dataset.setStarcost != null) { ui.setup.starCost = Number(btn.dataset.setStarcost); render(); return; }
      if (btn.dataset.setMgfreq != null) { ui.setup.minigameFreq = Number(btn.dataset.setMgfreq); render(); return; }

      if (btn.dataset.quickPreset === '1p_ai') {
        ui.setup.playerCount = 2;
        ui.setup.players[0].isAI = false;
        ui.setup.players[1].isAI = true;
        ui.setup.players[1].name = ui.setup.mode === 'coop' ? '車長拍檔 AI' : '港鐵車長 AI';
        render();
        return;
      }
      if (btn.dataset.quickPreset === '2p_human') {
        ui.setup.playerCount = 2;
        ui.setup.players[0].isAI = false;
        ui.setup.players[1].isAI = false;
        ui.setup.players[1].name = '小晴 P2';
        render();
        return;
      }
      if (btn.dataset.pAi != null) {
        const idx = Number(btn.dataset.pAi);
        const p = ui.setup.players[idx];
        if (p) {
          p.isAI = !p.isAI;
          if (p.isAI && !p.name.includes('AI')) p.name = `列車 AI ${idx + 1}`;
          if (!p.isAI && p.name.includes('AI')) p.name = `小車長 P${idx + 1}`;
        }
        render();
        return;
      }
      if (btn.dataset.propPreset === 'home') {
        ui.setup.enabledProps = ['none'];
        render();
        return;
      }
      if (btn.dataset.propPreset === 'all') {
        ui.setup.enabledProps = ['none', 'mat', 'ball', 'cones', 'stones'];
        render();
        return;
      }
      if (btn.dataset.toggleProp) {
        const k = btn.dataset.toggleProp;
        const arr = ui.setup.enabledProps;
        const i = arr.indexOf(k);
        if (i === -1) arr.push(k);
        else arr.splice(i, 1);
        if (!arr.includes('none')) arr.unshift('none');
        render();
        return;
      }

      // Start Game!
      if (btn.id === 'btn-start-game') {
        const cfg = {
          mode: ui.setup.mode,
          winPreset: ui.setup.winPreset,
          moveInput: ui.setup.moveInput,
          starCost: ui.setup.starCost,
          minigameFreq: ui.setup.minigameFreq,
          enabledProps: ui.setup.enabledProps.slice(),
          players: ui.setup.players.slice(0, ui.setup.playerCount).map((p) => ({ ...p }))
        };
        ui.game = E.createGame(cfg);
        ui.selectedStationId = null;
        ui.diceFace = '🎲';
        ui.tab = 'play';
        A.playMtrChime();
        render();
        return;
      }

      // Use Active Item
      if (btn.dataset.useItem && ui.game) {
        const res = E.useItem(ui.game, btn.dataset.useItem);
        if (res.ok) {
          A.playOctopusBeep();
          showToast(`${res.item.icon} ${bi(res.item.nameZh, res.item.nameEn)}`);
          render();
        }
        return;
      }

      // Roll Dice or Choose Ticket
      if (btn.id === 'btn-roll-dice') { handleRollDice(); return; }
      if (btn.dataset.pickTicket && ui.game) {
        const res = E.chooseTicket(ui.game, btn.dataset.pickTicket);
        if (res.ok && res.pending) {
          initExerciseHelpers(res.pending.exercise);
          A.playMtrChime();
          render();
        }
        return;
      }

      // AI Manual Turn
      if (btn.id === 'btn-run-ai' && ui.game) {
        const res = E.resolveAITurn(ui.game);
        if (res.ok) {
          A.playStepHop(2);
          render();
        }
        return;
      }

      // Swap Pending Exercise
      if (btn.id === 'btn-swap-ex' && ui.game) {
        const res = E.swapPendingExercise(ui.game);
        if (res.ok && res.exercise) {
          initExerciseHelpers(res.exercise);
          A.playOctopusBeep();
          renderActiveModal();
        }
        return;
      }

      if (btn.id === 'btn-toggle-stick') {
        ui.modalForceStick = !ui.modalForceStick;
        renderActiveModal();
        return;
      }

      // Timer & Rep Counter Helpers
      if (btn.id === 'btn-timer-toggle') {
        let defSec = 5;
        if (ui.game && ui.game.phase === 'await_exercise' && ui.game.pendingMove) defSec = ui.game.pendingMove.exercise.baseNum;
        else if (ui.game && ui.game.phase === 'await_signal_recovery' && ui.game.pendingSignal) defSec = ui.game.pendingSignal.exercise.baseNum;
        else if (ui.game && ui.game.phase === 'await_minigame' && ui.game.pendingMinigame) defSec = ui.game.pendingMinigame.minigame.timerSec;
        toggleCountdownTimer(defSec);
        return;
      }
      if (btn.id === 'btn-timer-reset') {
        stopTimer();
        if (ui.game && ui.game.phase === 'await_exercise' && ui.game.pendingMove) ui.timerRemaining = ui.game.pendingMove.exercise.baseNum;
        else if (ui.game && ui.game.phase === 'await_signal_recovery' && ui.game.pendingSignal) ui.timerRemaining = ui.game.pendingSignal.exercise.baseNum;
        else if (ui.game && ui.game.phase === 'await_minigame' && ui.game.pendingMinigame) ui.timerRemaining = ui.game.pendingMinigame.minigame.timerSec;
        renderActiveModal();
        return;
      }
      if (btn.id === 'btn-rep-plus') {
        ui.repCount += 1;
        A.playOctopusBeep();
        const pm = ui.game && ui.game.pendingMove;
        if (pm && ui.repCount >= pm.exercise.bonusNum && !ui.bonusChecked) {
          ui.bonusChecked = true;
          A.playSuccess();
          renderActiveModal();
        } else {
          const d = document.getElementById('rep-display');
          if (d && pm) d.textContent = `${ui.repCount} / ${pm.exercise.baseNum} ${pm.exercise.unit}`;
        }
        return;
      }
      if (btn.id === 'btn-rep-reset') {
        ui.repCount = 0;
        renderActiveModal();
        return;
      }

      // Judge Move Exercise
      if (btn.dataset.judgeMove && ui.game) {
        stopTimer();
        const outcome = btn.dataset.judgeMove;
        const res = E.judgeMoveExercise(ui.game, outcome, ui.bonusChecked);
        if (res.ok) {
          if (res.report && (res.report.didShortcut || res.report.didColorJump)) A.playShortcutZoom();
          else if (outcome === 'independent') A.playSuccess();
          else if (outcome === 'assisted') A.playAssist();
          else A.playGentleTry();

          if (ui.game.phase === 'await_signal_recovery' && ui.game.pendingSignal) {
            initExerciseHelpers(ui.game.pendingSignal.exercise);
          }
          render();
        }
        return;
      }

      // Claim Star
      if (btn.dataset.claimStar && ui.game) {
        const claim = btn.dataset.claimStar === 'yes';
        if (claim) A.playStarFanfare();
        E.resolveStarClaim(ui.game, claim);
        if (ui.game.phase === 'await_signal_recovery' && ui.game.pendingSignal) {
          initExerciseHelpers(ui.game.pendingSignal.exercise);
        }
        render();
        return;
      }

      // Judge Signal Check Recovery
      if (btn.dataset.judgeSignal && ui.game) {
        stopTimer();
        const out = btn.dataset.judgeSignal;
        if (out === 'independent') A.playSuccess();
        else if (out === 'assisted') A.playAssist();
        else A.playGentleTry();
        E.judgeSignalRecovery(ui.game, out);
        render();
        return;
      }

      // Next Turn (Manual Pacing)
      if (btn.id === 'btn-next-turn' && ui.game) {
        const res = E.advanceTurn(ui.game);
        if (res.ok) {
          if (res.phase === 'await_minigame' && res.minigame) {
            ui.mgRatings = {};
            stopTimer();
            ui.timerRemaining = res.minigame.timerSec || 20;
            A.playStarFanfare();
          } else if (res.phase === 'game_over') {
            A.playStarFanfare();
            ui.tab = 'summary';
          } else {
            A.playOctopusBeep();
          }
          render();
        }
        return;
      }

      // Minigame Ratings & Finish
      if (btn.dataset.mgPlayer && btn.dataset.mgVal) {
        ui.mgRatings[btn.dataset.mgPlayer] = btn.dataset.mgVal;
        A.playOctopusBeep();
        renderActiveModal();
        return;
      }
      if (btn.id === 'btn-finish-minigame' && ui.game) {
        stopTimer();
        const res = E.resolveMinigame(ui.game, ui.mgRatings);
        if (res.ok) {
          A.playSuccess();
          if (res.phase === 'game_over') ui.tab = 'summary';
          render();
        }
        return;
      }

      // Reopen modal / End Early / Open Ceremony
      if (btn.id === 'btn-reopen-modal') { renderActiveModal(); return; }
      if (btn.id === 'btn-end-early' && ui.game) {
        stopTimer();
        E.finalizeGame(ui.game);
        A.playStarFanfare();
        ui.tab = 'summary';
        render();
        return;
      }
      if (btn.id === 'btn-open-ceremony') {
        ui.tab = 'summary';
        render();
        return;
      }

      // Copy Clinical Summary
      if (btn.id === 'btn-copy-summary' && ui.game) {
        const text = E.formatClinicalSummary(ui.game);
        try {
          await navigator.clipboard.writeText(text);
          A.playOctopusBeep();
          showToast(bi('已複製臨床治療紀錄到剪貼簿！', 'Clinical notes copied to clipboard!'));
        } catch (_) {
          showToast(bi('請長按上方文字框手動複製', 'Please copy text from the box below'));
        }
        return;
      }

      // Local Clinic Photo Upload / Delete
      if (btn.dataset.uploadPhoto) {
        ui.uploadTargetId = btn.dataset.uploadPhoto;
        const inp = document.getElementById('clinic-photo-input');
        if (inp) inp.click();
        return;
      }
      if (btn.dataset.deletePhoto) {
        await P.deletePhoto(btn.dataset.deletePhoto);
        showToast(bi('已移除本機示範照', 'Removed local photo'));
        render();
        return;
      }
    });
  }

  // Boot
  async function boot() {
    if (P && P.loadAllPhotos) {
      await P.loadAllPhotos();
    }
    bindGlobalEvents();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
