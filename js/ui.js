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

  // ==================== SVG HK MTR BOARD RENDERER ====================
  function renderMtrBoardSvg(state) {
    const stations = M.STATIONS;
    const starId = state.starStationId;

    // 1. Track loop outline connecting all 28 stations
    const loopPoints = stations.map((s) => `${s.x},${s.y}`).join(' ');

    // 2. Cross-Harbour Express Shortcut Dotted Lines (Aeroplane Chess signature!)
    const shortcutsSvg = stations
      .filter((s) => s.type === 'shortcut')
      .map((s) => {
        const dest = stations[s.shortcutTo];
        const line = M.LINE_BY_ID[s.shortcutLine];
        // Slight curve around center hub
        const mx = (s.x + dest.x) / 2 + (s.id === 4 ? 36 : s.id === 11 ? 0 : s.id === 18 ? -36 : 0);
        const my = (s.y + dest.y) / 2 + (s.id === 11 ? 30 : s.id === 25 ? -30 : 0);
        return `
          <path d="M ${s.x} ${s.y} Q ${mx} ${my} ${dest.x} ${dest.y}"
                fill="none" stroke="${line.color}" stroke-width="5"
                stroke-dasharray="10 8" stroke-linecap="round" opacity="0.58"/>
        `;
      }).join('');

    // 3. 4 Aeroplane-Chess Corner MTR Depots
    const depotsSvg = M.LINES.map((line) => {
      const startSt = stations[line.startStation];
      return `
        <line x1="${line.depotX}" y1="${line.depotY}" x2="${startSt.x}" y2="${startSt.y}"
              stroke="${line.color}" stroke-width="5" stroke-dasharray="5 5" opacity="0.7"/>
        <g transform="translate(${line.depotX}, ${line.depotY})">
          <rect x="-42" y="-26" width="84" height="52" rx="14" fill="${line.softBg}" stroke="${line.color}" stroke-width="3"/>
          <text x="0" y="-4" text-anchor="middle" font-size="12" font-weight="900" fill="${line.dark}">${line.shortZh}車廠</text>
          <text x="0" y="13" text-anchor="middle" font-size="10" font-weight="700" fill="${line.color}">${line.code} Depot</text>
        </g>
      `;
    }).join('');

    // 4. Station nodes with bilingual labels & space badges
    const stationsSvg = stations.map((s) => {
      const isStar = s.id === starId;
      const isSelected = ui.selectedStationId === s.id;
      const space = M.SPACE_TYPES[s.type] || M.SPACE_TYPES.coin;
      const line = M.LINE_BY_ID[s.lineId];

      // Position station name cleanly outside/inside the ring without collisions
      let lblX = s.x;
      let lblY = s.y;
      let anchor = 'middle';
      if (s.edge === 'top') { lblY = s.y - 28; }
      else if (s.edge === 'bottom') { lblY = s.y + 38; }
      else if (s.edge === 'right') { lblX = s.x - 28; lblY = s.y + 4; anchor = 'end'; }
      else if (s.edge === 'left') { lblX = s.x + 28; lblY = s.y + 4; anchor = 'start'; }

      const subLblY = s.edge === 'top' ? lblY - 12 : (s.edge === 'bottom' ? lblY + 13 : lblY + 13);

      const starHalo = isStar ? `
        <circle cx="${s.x}" cy="${s.y}" r="28" fill="#fef08a" stroke="#eab308" stroke-width="3.5" class="star-pulse-ring"/>
        <text x="${s.x}" y="${s.y - 22}" text-anchor="middle" font-size="20">⭐</text>
      ` : '';

      const spaceBadge = s.type !== 'coin'
        ? `<text x="${s.x}" y="${s.y + 5}" text-anchor="middle" font-size="13">${space.icon}</text>`
        : `<circle cx="${s.x}" cy="${s.y}" r="6" fill="${line.color}" opacity="0.85"/>`;

      return `
        <g class="station-node" data-station-id="${s.id}">
          ${starHalo}
          <circle class="st-ring" cx="${s.x}" cy="${s.y}" r="${isStar ? 18 : 16}"
                  fill="${isStar ? '#fef9c3' : '#ffffff'}"
                  stroke="${isSelected ? '#0b2545' : line.color}"
                  stroke-width="${isSelected ? 5 : 4}"/>
          ${spaceBadge}
          <text x="${lblX}" y="${lblY}" text-anchor="${anchor}" font-size="12.5" font-weight="900" fill="#0f172a">${esc(s.zh)}</text>
          <text x="${lblX}" y="${subLblY}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="#475569">${esc(s.en)}</text>
        </g>
      `;
    }).join('');

    // 5. Train Tokens (neatly offset when multiple trains share a station)
    const byStation = {};
    state.players.forEach((p) => {
      const key = p.inDepot ? `depot_${p.lineId}` : `st_${p.stationId}`;
      byStation[key] = byStation[key] || [];
      byStation[key].push(p);
    });

    const offsets = [
      [0, -18], [18, 6], [-18, 6], [0, 20]
    ];

    const trainsSvg = state.players.map((p) => {
      const line = M.LINE_BY_ID[p.lineId];
      const key = p.inDepot ? `depot_${p.lineId}` : `st_${p.stationId}`;
      const group = byStation[key] || [p];
      const slot = group.indexOf(p);
      let tx, ty;
      if (p.inDepot) {
        tx = line.depotX + (line.depotX < 460 ? 22 : -22);
        ty = line.depotY + (line.depotY < 340 ? 28 : -28);
      } else {
        const st = stations[p.stationId];
        const off = group.length === 1 ? [0, -2] : offsets[slot % offsets.length];
        tx = st.x + off[0];
        ty = st.y + off[1];
      }
      const isActive = state.players[state.currentPlayerIndex].id === p.id;
      return `
        <g class="train-token-g" transform="translate(${tx}, ${ty})">
          ${isActive ? `<circle cx="0" cy="0" r="22" fill="${line.color}" opacity="0.24" class="star-pulse-ring"/>` : ''}
          <circle cx="0" cy="0" r="15" fill="${line.color}" stroke="#ffffff" stroke-width="3"/>
          <text x="0" y="4" text-anchor="middle" font-size="13">${line.trainIcon}</text>
          <rect x="-15" y="12" width="30" height="14" rx="7" fill="#0b2545" stroke="#fff" stroke-width="1.5"/>
          <text x="0" y="22" text-anchor="middle" font-size="9" font-weight="900" fill="#fff">${esc(p.id)}</text>
        </g>
      `;
    }).join('');

    const starSt = stations[starId];
    const modeLabel = state.config.mode === 'coop'
      ? `🤝 合作星星 ${state.teamStars}/${state.config.coopStarGoal}`
      : `🏁 第 ${state.round}/${state.config.maxRounds} 回合`;

    return `
      <svg viewBox="0 0 920 680" class="mtr-board-svg" role="img" aria-label="HK MTR Motor Party Board">
        <defs>
          <linearGradient id="harbourGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.45"/>
            <stop offset="50%" stop-color="#7dd3fc" stop-opacity="0.62"/>
            <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.45"/>
          </linearGradient>
        </defs>

        <!-- Stylized Victoria Harbour Ribbon -->
        <path d="M 120 320 Q 300 280 460 326 T 800 320 L 800 385 Q 620 420 460 378 T 120 385 Z" fill="url(#harbourGrad)"/>
        <text x="460" y="414" text-anchor="middle" font-size="12" font-weight="800" fill="#0369a1" opacity="0.8">🌊 維多利亞港 VICTORIA HARBOUR 🌊</text>

        <!-- Main MTR Circuit Track Background -->
        <polygon points="${loopPoints}" fill="none" stroke="#e2e8f0" stroke-width="18" stroke-linejoin="round"/>
        <polygon points="${loopPoints}" fill="none" stroke="#0b2545" stroke-width="6" stroke-linejoin="round" opacity="0.25"/>

        <!-- Aeroplane Chess Cross-Harbour Shortcuts -->
        ${shortcutsSvg}

        <!-- 4 Corner Depots -->
        ${depotsSvg}

        <!-- Central Star Terminal Hub -->
        <g transform="translate(460, 316)">
          <rect x="-124" y="-56" width="248" height="106" rx="22" fill="#0b2545" stroke="#facc15" stroke-width="3.5"/>
          <text x="0" y="-26" text-anchor="middle" font-size="15" font-weight="900" fill="#facc15">⭐ 港鐵星光總站 MTR HUB</text>
          <text x="0" y="-4" text-anchor="middle" font-size="13" font-weight="800" fill="#ffffff">${esc(modeLabel)}</text>
          <text x="0" y="20" text-anchor="middle" font-size="12" font-weight="800" fill="#bae6fd">⭐ 星星站：${esc(starSt.zh)} ${esc(starSt.en)}</text>
          <text x="0" y="38" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fde68a">同色站＝特快跳 +4 · ✈️＝過海捷徑</text>
        </g>

        <!-- 28 Stations -->
        ${stationsSvg}

        <!-- Train Tokens -->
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
        <!-- SVG MTR Circuit Board -->
        <div class="board-card">
          ${renderMtrBoardSvg(st)}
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
