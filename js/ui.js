// 港鐵大肌肉派對 MTR Motor Party — 98-Station Real HK MTR Interactive PWA UI
(function () {
  const G = window.PT_GAME_DATA;
  const M = window.MTR_DATA;
  const E = window.MTR_ENGINE;
  const S = window.PT_STICK_FIGURE;
  const P = window.PT_PHOTO_STORAGE;
  const A = window.MTR_AUDIO;

  // Initial balanced 4-corner setup heading to Prince Edward (太子) at equal distance (10 stops!)
  const defaultBalanced = M.findEqualDistanceStarts('pre', 4, 10);

  // Load persisted Boy/Girl demonstration model preference
  let savedGender = 'boy';
  try {
    const g = localStorage.getItem('mtr_pt_demo_gender');
    if (g === 'girl' || g === 'boy') savedGender = g;
  } catch (_) {}

  const ui = {
    tab: 'setup', // 'setup' | 'play' | 'library' | 'summary'
    lang: 'bi',   // 'bi' | 'zh' | 'en'
    gender: savedGender,
    setup: {
      mode: 'vs',
      playerCount: 2,
      routeMode: 'corners_common_goal', // 'corners_common_goal' | 'same_route' | 'custom'
      commonStart: 'poa',
      commonGoal: 'pre',
      preferredDist: 10,
      enabledProps: ['none', 'mat', 'ball', 'cones', 'stones'],
      players: [
        { name: '小明 P1', lineId: 'red',   difficulty: 'L2', isAI: false, startStationId: defaultBalanced.starts[0] || 'poa', goalStationId: 'pre' },
        { name: '小晴 P2', lineId: 'blue',  difficulty: 'L2', isAI: false, startStationId: defaultBalanced.starts[1] || 'chw', goalStationId: 'pre' },
        { name: '小美 P3', lineId: 'green', difficulty: 'L1', isAI: false, startStationId: defaultBalanced.starts[2] || 'wks', goalStationId: 'pre' },
        { name: '小強 P4', lineId: 'gold',  difficulty: 'L3', isAI: false, startStationId: defaultBalanced.starts[3] || 'tuc', goalStationId: 'pre' }
      ]
    },
    game: null,
    selectedStationId: null,
    mapZoomed: false,
    lastFollowedKey: null,
    isRollingDice: false,
    diceInterval: null,
    diceRevealTimer: null,
    rolledResult: null,
    diceFace: '🎲',
    modalForceStick: false,
    repCount: 0,
    timerRemaining: 0,
    timerRunning: false,
    timerInterval: null,
    libFilter: { diff: 'ALL', prop: 'ALL', domain: 'ALL' },
    uploadTargetId: null,
    toastTimer: null
  };

  window.PT_DEMO_GENDER = ui.gender;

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
    ui.modalForceStick = false;
    ui.repCount = 0;
    ui.timerRemaining = exercise && exercise.unit === '秒' ? (exercise.baseNum || 5) : 0;
  }

  function countEnabledExercises() {
    const set = new Set(ui.setup.enabledProps);
    set.add('none');
    return (G.EXERCISES || []).filter((e) => set.has(e.prop || 'none')).length;
  }

  function renderStationSelectOptions(selectedId) {
    return M.STATION_GROUPS.map((grp) => {
      const ln = M.OFFICIAL_LINES[grp.lineId];
      const opts = grp.ids.map((id) => {
        const s = M.STATION_BY_ID[id];
        if (!s) return '';
        return `<option value="${s.id}" ${s.id === selectedId ? 'selected' : ''}>${s.zh} ${s.en}</option>`;
      }).join('');
      return `<optgroup label="${ln.zh} ${ln.en}">${opts}</optgroup>`;
    }).join('');
  }

  function applyRouteModeSync() {
    const s = ui.setup;
    if (s.routeMode === 'same_route') {
      s.players.forEach((p) => {
        p.startStationId = s.commonStart;
        p.goalStationId = s.commonGoal;
      });
    } else if (s.routeMode === 'corners_common_goal') {
      const res = M.findEqualDistanceStarts(s.commonGoal, s.playerCount, s.preferredDist);
      for (let i = 0; i < s.players.length; i++) {
        s.players[i].goalStationId = s.commonGoal;
        if (res.starts[i]) s.players[i].startStationId = res.starts[i];
      }
    }
  }

  function getPlayerScrollTarget(wrap, player) {
    const stObj = player && M.STATION_BY_ID[player.stationId];
    if (!wrap || !stObj) return null;
    const rawX = (stObj.x / 1440) * wrap.scrollWidth - wrap.clientWidth / 2;
    const rawY = (stObj.y / 900) * wrap.scrollHeight - wrap.clientHeight / 2;
    const maxLeft = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
    const maxTop = Math.max(0, wrap.scrollHeight - wrap.clientHeight);
    return {
      left: Math.min(maxLeft, Math.max(0, rawX)),
      top: Math.min(maxTop, Math.max(0, rawY))
    };
  }

  function scrollMapToActivePlayer(smooth) {
    if (!ui.mapZoomed || !ui.game) return;
    const wrap = document.getElementById('play-board-scroll');
    const active = E.getActivePlayer(ui.game);
    const target = getPlayerScrollTarget(wrap, active);
    if (!target) return;
    if (smooth) {
      wrap.scrollTo({ left: target.left, top: target.top, behavior: 'smooth' });
    } else {
      wrap.scrollLeft = target.left;
      wrap.scrollTop = target.top;
    }
  }

  function stopDiceRoll() {
    if (ui.diceInterval) {
      clearInterval(ui.diceInterval);
      ui.diceInterval = null;
    }
    if (ui.diceRevealTimer) {
      clearTimeout(ui.diceRevealTimer);
      ui.diceRevealTimer = null;
    }
    ui.isRollingDice = false;
    ui.rolledResult = null;
  }

  // ==================== SMOOTH VECTOR TRANSIT PATH GEOMETRY HELPERS ====================
  // Converts any array of [x,y] waypoints into a sleek SVG path with rounded quadratic Bézier corners
  function buildRoundedPath(pts, radius) {
    if (!pts || pts.length < 2) return '';
    if (pts.length === 2) return `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]}`;
    const rMax = radius || 24;
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const next = pts[i + 1];
      const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1];
      const v2x = next[0] - curr[0], v2y = next[1] - curr[1];
      const len1 = Math.hypot(v1x, v1y);
      const len2 = Math.hypot(v2x, v2y);
      if (len1 < 0.5 || len2 < 0.5) continue;
      // Check if nearly collinear -> straight line
      const dot = (v1x * v2x + v1y * v2y) / (len1 * len2);
      if (dot < -0.985) {
        d += ` L ${curr[0].toFixed(1)} ${curr[1].toFixed(1)}`;
        continue;
      }
      const r = Math.min(rMax, len1 * 0.44, len2 * 0.44);
      const p1x = curr[0] + (v1x / len1) * r;
      const p1y = curr[1] + (v1y / len1) * r;
      const p2x = curr[0] + (v2x / len2) * r;
      const p2y = curr[1] + (v2y / len2) * r;
      d += ` L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
    return d;
  }

  // Converts a closed polygon into a smooth rounded organic coastline
  function buildRoundedClosedPath(pts, radius) {
    if (!pts || pts.length < 3) return '';
    const rMax = radius || 34;
    const n = pts.length;
    const segments = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const v1x = prev[0] - curr[0], v1y = prev[1] - curr[1];
      const v2x = next[0] - curr[0], v2y = next[1] - curr[1];
      const len1 = Math.hypot(v1x, v1y);
      const len2 = Math.hypot(v2x, v2y);
      const r = Math.min(rMax, len1 * 0.42, len2 * 0.42);
      segments.push({
        inPt: [curr[0] + (v1x / len1) * r, curr[1] + (v1y / len1) * r],
        ctrl: curr,
        outPt: [curr[0] + (v2x / len2) * r, curr[1] + (v2y / len2) * r]
      });
    }
    let d = `M ${segments[0].inPt[0].toFixed(1)} ${segments[0].inPt[1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const s = segments[i];
      const nxt = segments[(i + 1) % n];
      d += ` Q ${s.ctrl[0].toFixed(1)} ${s.ctrl[1].toFixed(1)} ${s.outPt[0].toFixed(1)} ${s.outPt[1].toFixed(1)}`;
      d += ` L ${nxt.inPt[0].toFixed(1)} ${nxt.inPt[1].toFixed(1)}`;
    }
    return d + ' Z';
  }

  // Crisp rotated SVG arrow pointing in the EXACT direction of travel (angleDeg: 0=right, 90=down, 180=left, -90=up)
  function renderArrowIconSvg(angleDeg, color, size) {
    const sz = size || 20;
    const col = color || '#ffffff';
    return `<svg width="${sz}" height="${sz}" viewBox="-12 -12 24 24" aria-hidden="true" style="display:block;flex-shrink:0;"><g transform="rotate(${Number(angleDeg || 0).toFixed(1)})"><path d="M -7 0 L 6 0 M 1 -5.5 L 7 0 L 1 5.5" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  }

  // ==================== COMPLETE 98-STATION OFFICIAL HK MTR MAP SVG ====================
  function renderMtrBoardSvg(state) {
    const stations = M.STATIONS;
    const active = E.getActivePlayer(state);
    const starSet = new Set(state.starStationIds || []);
    const turnTrail = new Set(state.turnPath || []);

    // Interactive neighbor options when in 'await_step_move'
    const isStepPhase = state.phase === 'await_step_move';
    const moveOptions = isStepPhase ? E.getMoveOptions(state) : [];
    const moveOptById = {};
    moveOptions.forEach((o) => { moveOptById[o.stationId] = o; });

    // Collect destination stations per player
    const goalByStation = {};
    state.players.forEach((p) => {
      goalByStation[p.goalStationId] = goalByStation[p.goalStationId] || [];
      goalByStation[p.goalStationId].push(p);
    });

    // 1. Build smooth rounded SVG paths strictly from official-map M.BENDS & M.getLineOffset
    const trackCasings = [];
    const trackStrokes = [];
    M.LINE_SEQUENCES.forEach((seg) => {
      const ln = M.OFFICIAL_LINES[seg.line];
      const pts = [];
      for (let i = 0; i < seg.seq.length; i++) {
        const sid = seg.seq[i];
        const sObj = M.STATION_BY_ID[sid];
        if (!sObj) continue;
        const off = M.getLineOffset ? M.getLineOffset(seg.line, sid) : [0, 0];
        pts.push([sObj.x + off[0], sObj.y + off[1]]);
        if (i < seg.seq.length - 1) {
          const nextId = seg.seq[i + 1];
          const bends = M.BENDS && M.BENDS[`${seg.line}:${sid}>${nextId}`];
          if (bends) bends.forEach((b) => pts.push(b));
        }
      }
      const d = buildRoundedPath(pts, seg.line === 'tml' ? 24 : 20);
      if (!d) return;
      if (seg.line === 'walk') {
        trackStrokes.push(`<path d="${d}" fill="none" stroke="#ffffff" stroke-width="8.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#334155" stroke-width="4.2" stroke-dasharray="5 5" stroke-linecap="round"/>`);
        return;
      }
      const w = seg.line === 'ael' ? 5.2 : 7.2;
      const dashAttr = seg.dashed ? ' stroke-dasharray="7 5"' : '';
      trackCasings.push(`<path d="${d}" fill="none" stroke="#ffffff" stroke-width="${w + 3.2}" stroke-linecap="round" stroke-linejoin="round" opacity="0.88"/>`);
      trackStrokes.push(`<path d="${d}" fill="none" stroke="${ln.color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`);
    });

    // 2. Smooth glowing turn trail
    let trailSvg = '';
    if (state.turnPath && state.turnPath.length > 1) {
      const tPts = state.turnPath
        .map((id) => M.STATION_BY_ID[id])
        .filter(Boolean)
        .map((s) => [s.x, s.y]);
      const td = buildRoundedPath(tPts, 18);
      trailSvg = `<path d="${td}" fill="none" stroke="#facc15" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>`;
    }

    // 3. Render Base 98 Real Hong Kong MTR Stations (clean MTR circles + pill capsules at interchanges)
    const stationsSvg = stations.map((s) => {
      const isStar = starSet.has(s.id);
      const goalPlayers = goalByStation[s.id] || [];
      const isGoal = goalPlayers.length > 0;
      const isActiveGoal = active && active.goalStationId === s.id;
      const isClickableStep = !!moveOptById[s.id];
      const isSelected = ui.selectedStationId === s.id;
      const isTrail = turnTrail.has(s.id);
      const primaryColor = (M.OFFICIAL_LINES[s.lines[0]] || M.OFFICIAL_LINES.twl).color;
      const secondColor = s.lines[1] ? (M.OFFICIAL_LINES[s.lines[1]] || M.OFFICIAL_LINES.twl).color : null;

      let lblX = s.x, lblY = s.y, subY = s.y, anchor = 'middle';
      switch (s.lblPos) {
        case 'top':    lblY = s.y - 14; subY = lblY - 9; anchor = 'middle'; break;
        case 'bottom': lblY = s.y + 20; subY = lblY + 9; anchor = 'middle'; break;
        case 'left':   lblX = s.x - 14; lblY = s.y - 1; subY = lblY + 9; anchor = 'end'; break;
        case 'right':  lblX = s.x + 14; lblY = s.y - 1; subY = lblY + 9; anchor = 'start'; break;
        case 'tl':     lblX = s.x - 12; lblY = s.y - 13; subY = lblY - 9; anchor = 'end'; break;
        case 'tr':     lblX = s.x + 12; lblY = s.y - 13; subY = lblY - 9; anchor = 'start'; break;
        default:       lblY = s.y - 14; subY = lblY - 9; anchor = 'middle';
      }

      // Authentic pill-shaped interchange capsule vs crisp circular station node
      const isVertCapsule = s.id === 'pre' || s.id === 'mok' || s.id === 'ymt' || s.id === 'tsy' || s.id === 'kow';
      let nodeShape = '';
      if (!isStar && !isClickableStep) {
        if (s.interchange && secondColor) {
          if (isVertCapsule) {
            nodeShape = `
              <rect class="st-ring" x="${s.x - 10}" y="${s.y - 6.5}" width="20" height="13" rx="6.5" fill="#ffffff" stroke="${isSelected ? '#0b2545' : '#1e293b'}" stroke-width="${isSelected ? 3.5 : 2.6}"/>
              <circle cx="${s.x - 4}" cy="${s.y}" r="2.6" fill="${primaryColor}"/>
              <circle cx="${s.x + 4}" cy="${s.y}" r="2.6" fill="${secondColor}"/>
            `;
          } else {
            nodeShape = `
              <rect class="st-ring" x="${s.x - 6.5}" y="${s.y - 10}" width="13" height="20" rx="6.5" fill="#ffffff" stroke="${isSelected ? '#0b2545' : '#1e293b'}" stroke-width="${isSelected ? 3.5 : 2.6}"/>
              <circle cx="${s.x}" cy="${s.y - 4}" r="2.6" fill="${primaryColor}"/>
              <circle cx="${s.x}" cy="${s.y + 4}" r="2.6" fill="${secondColor}"/>
            `;
          }
        } else {
          nodeShape = `
            <circle class="st-ring" cx="${s.x}" cy="${s.y}" r="${s.interchange ? 8 : 6.2}"
                    fill="#ffffff"
                    stroke="${isSelected ? '#0b2545' : (s.interchange ? '#1e293b' : primaryColor)}"
                    stroke-width="${isSelected ? 3.5 : 2.6}"/>
          `;
        }
      }

      const starBadge = isStar && !isClickableStep ? `
        <circle cx="${s.x}" cy="${s.y}" r="22" fill="#fef08a" stroke="#eab308" stroke-width="3.2" class="star-pulse-ring"/>
        <text x="${s.x}" y="${s.y + 8}" text-anchor="middle" font-size="22">⭐</text>
      ` : '';

      const goalBadge = isGoal ? `
        <circle cx="${s.x}" cy="${s.y}" r="${isActiveGoal ? 21 : 16}" fill="${isActiveGoal ? '#fee2e2' : '#f1f5f9'}" stroke="${isActiveGoal ? '#dc2626' : '#0b2545'}" stroke-width="3" stroke-dasharray="5 3"/>
        <rect x="${s.x - 24}" y="${s.y - 36}" width="48" height="19" rx="9.5" fill="#dc2626" stroke="#ffffff" stroke-width="2"/>
        <text x="${s.x}" y="${s.y - 23}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#ffffff">🏁終點</text>
      ` : '';

      return `
        <g class="station-node" data-station-id="${s.id}">
          ${isTrail ? `<circle cx="${s.x}" cy="${s.y}" r="13" fill="#fde047" opacity="0.52"/>` : ''}
          ${goalBadge}
          ${starBadge}
          ${nodeShape}
          <text x="${lblX}" y="${lblY}" text-anchor="${anchor}" font-size="${s.interchange || isGoal || isStar ? 11.5 : 10}" font-weight="${s.interchange || isGoal || isStar ? 900 : 800}" fill="#0b2545">${esc(s.zh)}</text>
          <text x="${lblX}" y="${subY}" text-anchor="${anchor}" font-size="7.6" font-weight="700" fill="#475569">${esc(s.en)}</text>
        </g>
      `;
    }).join('');

    // 4. XL Animated Animal Character Pin Tokens — with SMART Anti-Overlap Offset during Step Selection!
    const byStation = {};
    state.players.forEach((p) => {
      byStation[p.stationId] = byStation[p.stationId] || [];
      byStation[p.stationId].push(p);
    });
    const fanOffsets = [[-36, 0], [36, 0], [0, -38], [0, 38]];
    const ordered = state.players.slice().sort((a, b) => ((a.id === active.id ? 1 : 0) - (b.id === active.id ? 1 : 0)));

    const tokensSvg = ordered.map((p) => {
      const theme = M.LINE_BY_ID[p.lineId];
      const stObj = M.STATION_BY_ID[p.stationId];
      if (!stObj) return '';
      const grp = byStation[p.stationId] || [p];
      const slot = grp.indexOf(p);
      const off = grp.length === 1 ? [0, 0] : fanOffsets[slot % fanOffsets.length];
      let tx = stObj.x + off[0];
      let ty = stObj.y + off[1];
      const isActive = p.id === active.id && state.phase !== 'game_over';
      const shortName = p.name.length > 7 ? p.name.slice(0, 7) : p.name;

      // During step selection, smoothly slide the active pin cleanly away from clickable neighbor directions
      // so the character avatar NEVER covers a single clickable station dot!
      let tetherSvg = '';
      let pinScale = 1;
      let tokenOpacity = 1;
      if (isStepPhase) {
        if (isActive && moveOptions.length) {
          let sumDx = 0, sumDy = 0;
          moveOptions.forEach((o) => {
            const dx = o.station.x - stObj.x;
            const dy = o.station.y - stObj.y;
            const d = Math.hypot(dx, dy) || 1;
            sumDx += dx / d;
            sumDy += dy / d;
          });
          // Lean cleanly away from neighbors (or gently to open upper-left if neighbors are balanced)
          let awayX = -sumDx;
          let awayY = -sumDy;
          const awayLen = Math.hypot(awayX, awayY);
          if (awayLen < 0.25) {
            awayX = -0.82;
            awayY = -0.57;
          } else {
            awayX /= awayLen;
            awayY /= awayLen;
          }
          const shiftX = Math.round(awayX * 48);
          const shiftY = Math.round(awayY * 42);
          tetherSvg = `
            <line x1="${stObj.x}" y1="${stObj.y}" x2="${tx + shiftX}" y2="${ty + shiftY}"
                  stroke="${theme.color}" stroke-width="3.5" stroke-dasharray="5 4" stroke-linecap="round"/>
            <circle cx="${stObj.x}" cy="${stObj.y}" r="8" fill="${theme.color}" stroke="#ffffff" stroke-width="2.5"/>
          `;
          tx += shiftX;
          ty += shiftY;
          pinScale = 0.84;
        } else if (!isActive) {
          // Slightly soften inactive players during step selection so clickable targets pop effortlessly
          tokenOpacity = moveOptById[p.stationId] ? 0.35 : 0.78;
          pinScale = 0.88;
        }
      }

      return `
        ${tetherSvg}
        <g class="train-token-g ${isActive ? 'is-active-token' : ''}" transform="translate(${tx}, ${ty})" opacity="${tokenOpacity}" style="pointer-events:none;">
          ${isActive && !isStepPhase ? `
            <circle cx="0" cy="0" r="48" fill="${theme.color}" opacity="0.16" class="radar-ring-outer"/>
            <circle cx="0" cy="0" r="34" fill="${theme.color}" opacity="0.28" class="radar-ring-inner"/>
          ` : ''}
          <g class="${isActive && !isStepPhase ? 'active-token-bounce' : ''}" transform="scale(${pinScale})" filter="url(#tokenShadow)">
            ${isActive && !isStepPhase ? `
              <rect x="-44" y="-96" width="88" height="24" rx="12" fill="#facc15" stroke="#0b2545" stroke-width="2.5"/>
              <text x="0" y="-80" text-anchor="middle" font-size="12.5" font-weight="900" fill="#0b2545">▼ ${ui.lang === 'en' ? 'YOU!' : '我喺度!'}</text>
            ` : ''}
            <path d="M 0 -2 L -15 -26 A 27 27 0 1 1 15 -26 Z"
                  fill="${theme.color}" stroke="#ffffff" stroke-width="4.2" stroke-linejoin="round"/>
            <circle cx="0" cy="-44" r="21.5" fill="#ffffff" opacity="0.96"/>
            <text x="0" y="-34" text-anchor="middle" font-size="29">${theme.charEmoji}</text>
            <rect x="-38" y="-13" width="76" height="20" rx="10" fill="#0b2545" stroke="#ffffff" stroke-width="2"/>
            <text x="0" y="0.5" text-anchor="middle" font-size="10.8" font-weight="900" fill="#ffffff">${esc(shortName)}</text>
          </g>
        </g>
      `;
    }).join('');

    // 5. DEDICATED TOP LAYER: Track-Aligned Directional Arrows + Unobstructed Clickable Step Buttons!
    const stepTargetsSvg = isStepPhase ? moveOptions.map((o) => {
      const s = o.station;
      const curSt = M.STATION_BY_ID[active.stationId];
      // Highlight the actual rail path from current station to this neighbor
      const segPts = M.getSegmentPoints ? M.getSegmentPoints(o.lineId, active.stationId, o.stationId) : [[curSt.x, curSt.y], [s.x, s.y]];
      const segPathD = buildRoundedPath(segPts, 18);
      const isTransfer = o.isTransfer;
      const ringCol = o.isGoal ? '#dc2626' : (o.hasStar ? '#ca8a04' : (isTransfer ? o.primaryLine.color : '#16a34a'));
      const fillBg = o.isGoal ? '#fecaca' : (o.hasStar ? '#fef08a' : (isTransfer ? '#ffffff' : '#dcfce7'));
      const arrowCol = o.isGoal ? '#991b1b' : (o.hasStar ? '#854d0e' : (isTransfer ? o.primaryLine.color : '#14532d'));

      // Arrival angle at destination station (points along the final segment into target!)
      const pPrev = segPts.length >= 2 ? segPts[segPts.length - 2] : [curSt.x, curSt.y];
      const pEnd = segPts[segPts.length - 1] || [s.x, s.y];
      const arrivalAngle = Math.atan2(pEnd[1] - pPrev[1], pEnd[0] - pPrev[0]) * 180 / Math.PI;

      // Extra mini tag for Star / Goal / Transfer right beside the directional target (auto-avoids other step buttons!)
      let pillY = s.y + 18;
      if (isTransfer && moveOptions.some((other) => other.stationId !== o.stationId && Math.abs(other.station.x - s.x) < 38 && other.station.y > s.y && other.station.y - s.y < 48)) {
        pillY = s.y - 34;
      }
      const miniBadge = o.isGoal
        ? `<circle cx="${s.x + 14}" cy="${s.y - 14}" r="10" fill="#dc2626" stroke="#ffffff" stroke-width="2"/><text x="${s.x + 14}" y="${s.y - 10.5}" text-anchor="middle" font-size="10.5">🏁</text>`
        : (o.hasStar
          ? `<circle cx="${s.x + 14}" cy="${s.y - 14}" r="10.5" fill="#facc15" stroke="#ffffff" stroke-width="2"/><text x="${s.x + 14}" y="${s.y - 10}" text-anchor="middle" font-size="11.5">⭐</text>`
          : (isTransfer
            ? `<rect x="${s.x - 19}" y="${pillY}" width="38" height="15" rx="7.5" fill="${o.primaryLine.color}" stroke="#ffffff" stroke-width="1.6"/><text class="pill-lbl" x="${s.x}" y="${pillY + 10.5}" text-anchor="middle" font-size="9" font-weight="900" fill="#ffffff">轉線</text>`
            : ''));

      return `
        <g class="station-node is-step-target" data-step-to="${s.id}" filter="url(#stepGlow)">
          <path d="${segPathD}" fill="none" stroke="${ringCol}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="0.34"/>
          <circle cx="${s.x}" cy="${s.y}" r="25" fill="${ringCol}" opacity="0.22" class="star-pulse-ring"/>
          <circle cx="${s.x}" cy="${s.y}" r="18" fill="${fillBg}" stroke="#ffffff" stroke-width="4.5"/>
          <circle cx="${s.x}" cy="${s.y}" r="16" fill="${fillBg}" stroke="${ringCol}" stroke-width="3.5"/>
          <g transform="translate(${s.x}, ${s.y}) rotate(${arrivalAngle.toFixed(1)})">
            <path d="M -7.5 0 L 6.5 0 M 1 -5.8 L 7.5 0 L 1 5.8" fill="none" stroke="${arrowCol}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
          </g>
          ${miniBadge}
        </g>
      `;
    }).join('') : '';

    // Smooth Curved Hong Kong Landmasses strictly aligned to Official HK MTR System Map (2000x1322 -> 1440x900)
    const shenzhenPath = buildRoundedClosedPath([
      [182, 54], [520, 54], [548, 108], [462, 166], [344, 152], [234, 106]
    ], 24);
    const ntKowloonPath = buildRoundedClosedPath([
      [96, 86], [236, 86], [338, 146], [490, 146], [568, 92], [858, 92],
      [918, 186], [964, 96], [1394, 96], [1394, 214], [1234, 246], [1234, 344],
      [1396, 344], [1396, 628], [1166, 628], [1082, 546], [1062, 494], [1096, 434],
      [1018, 492], [966, 594], [856, 632], [688, 634], [564, 588], [498, 444],
      [432, 408], [190, 408], [136, 322], [96, 322]
    ], 32);
    const lantauPath = buildRoundedClosedPath([
      [112, 518], [232, 438], [382, 424], [430, 474], [434, 588], [300, 646], [176, 650], [112, 592]
    ], 32);
    const hkIslandPath = buildRoundedClosedPath([
      [314, 666], [442, 652], [700, 650], [1038, 652], [1268, 652], [1392, 742],
      [1392, 884], [1252, 888], [1114, 836], [966, 878], [674, 884], [442, 882],
      [442, 792], [314, 748]
    ], 32);

    const starNames = (state.starStationIds || [])
      .map((id) => (M.STATION_BY_ID[id] ? M.STATION_BY_ID[id].zh : ''))
      .filter(Boolean)
      .join('・');
    const headerStatus = `第 ${state.round} 回合 · ⭐ 棋盤星星 (${state.starStationIds.length}粒)：${starNames || '無'}`;

    return `
      <svg viewBox="0 0 1440 900" class="mtr-board-svg ${ui.mapZoomed ? 'is-zoomed' : ''}" role="img" aria-label="Complete 98-Station Hong Kong MTR System Map">
        <defs>
          <linearGradient id="oceanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#c6e7fa"/>
            <stop offset="50%" stop-color="#b4def6"/>
            <stop offset="100%" stop-color="#a8d8f4"/>
          </linearGradient>
          <filter id="tokenShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="5" stdDeviation="4.5" flood-color="#0b2545" flood-opacity="0.34"/>
          </filter>
          <filter id="stepGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#15803d" flood-opacity="0.45"/>
          </filter>
          <filter id="landShadow" x="-5%" y="-5%" width="110%" height="110%">
            <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#0369a1" flood-opacity="0.12"/>
          </filter>
        </defs>

        <!-- Ocean Background -->
        <rect x="0" y="0" width="1440" height="900" fill="url(#oceanGrad)"/>

        <!-- Official HK MTR Navy Header -->
        <rect x="0" y="0" width="1440" height="54" fill="#0b2545"/>
        <text x="28" y="37" font-size="27" font-weight="900" fill="#ffffff" letter-spacing="3">港鐵路綫圖</text>
        <text x="206" y="36" font-size="22" font-weight="700" fill="#bae6fd">MTR system map · 98 站全圖</text>
        <rect x="760" y="9" width="656" height="36" rx="18" fill="#163a66" stroke="#facc15" stroke-width="2.2"/>
        <text x="1088" y="33" text-anchor="middle" font-size="15.5" font-weight="900" fill="#facc15">${esc(headerStatus)}</text>

        <!-- Smooth Curved Hong Kong Landmasses -->
        <path d="${shenzhenPath}" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="2"/>
        <text x="330" y="98" text-anchor="middle" font-size="17" font-weight="800" fill="#94a3b8">深圳 Shenzhen</text>

        <g filter="url(#landShadow)">
          <path d="${ntKowloonPath}" fill="#ffffff" stroke="#93c5fd" stroke-width="3"/>
          <path d="${lantauPath}" fill="#ffffff" stroke="#93c5fd" stroke-width="3"/>
          <path d="${hkIslandPath}" fill="#ffffff" stroke="#93c5fd" stroke-width="3"/>
        </g>

        <!-- Subtle Region Labels (Matching Official HK MTR Map) -->
        <text x="676" y="256" text-anchor="middle" font-size="21" font-weight="800" fill="#cbd5e1">新界 New Territories</text>
        <text x="954" y="458" text-anchor="middle" font-size="19" font-weight="800" fill="#cbd5e1">九龍 Kowloon</text>
        <text x="964" y="790" text-anchor="middle" font-size="20" font-weight="800" fill="#cbd5e1">港島 Hong Kong Island</text>
        <text x="166" y="638" text-anchor="middle" font-size="17" font-weight="800" fill="#94a3b8">大嶼山 Lantau Island</text>

        <!-- Light Rail (Tuen Mun / Tin Shui Wai), High Speed Rail (West Kowloon) & Iconic Badges -->
        <rect x="114" y="126" width="41" height="157" rx="12" fill="none" stroke="#d4a017" stroke-width="3.5" opacity="0.78"/>
        <line x1="114" y1="214" x2="155" y2="214" stroke="#d4a017" stroke-width="3.5" opacity="0.78"/>
        <path d="M 366 54 L 366 210 Q 366 236 392 236 L 574 236 Q 600 236 600 262 L 600 577"
              fill="none" stroke="#94a3b8" stroke-width="5" stroke-linecap="round" opacity="0.45"/>
        <circle cx="600" cy="577" r="6" fill="#ffffff" stroke="#94a3b8" stroke-width="2.5"/>
        <text x="600" y="600" text-anchor="middle" font-size="8.5" font-weight="800" fill="#64748b">香港西九龍</text>
        <text x="200" y="556" text-anchor="middle" font-size="15">✈️</text>
        <text x="252" y="608" text-anchor="middle" font-size="13">🚡</text>
        <text x="384" y="576" text-anchor="middle" font-size="15">🏰</text>

        <!-- Smooth Rounded 10 Official HK MTR Lines (White Casings + Colored Rails) -->
        ${trackCasings.join('')}
        ${trackStrokes.join('')}

        <!-- Active Turn Trail -->
        ${trailSvg}

        <!-- Official HK MTR Line Legend (Bottom-Left) -->
        <g transform="translate(22, 734)">
          <rect x="0" y="0" width="268" height="148" rx="16" fill="rgba(255,255,255,0.95)" stroke="#94a3b8" stroke-width="1.8"/>
          <text x="12" y="22" font-size="12" font-weight="900" fill="#0b2545">🗺️ 港鐵路綫圖例 MTR Lines</text>
          <g font-size="10.5" font-weight="800" fill="#334155">
            <rect x="12" y="34" width="16" height="6" rx="3" fill="#E2231A"/><text x="34" y="41">荃灣綫 TWL</text>
            <rect x="138" y="34" width="16" height="6" rx="3" fill="#00AB4E"/><text x="160" y="41">觀塘綫 KTL</text>
            <rect x="12" y="54" width="16" height="6" rx="3" fill="#0071CE"/><text x="34" y="61">港島綫 ISL</text>
            <rect x="138" y="54" width="16" height="6" rx="3" fill="#9A3B26"/><text x="160" y="61">屯馬綫 TML</text>
            <rect x="12" y="74" width="16" height="6" rx="3" fill="#53B7E8"/><text x="34" y="81">東鐵綫 ERL</text>
            <rect x="138" y="74" width="16" height="6" rx="3" fill="#7D499D"/><text x="160" y="81">將軍澳綫 TKO</text>
            <rect x="12" y="94" width="16" height="6" rx="3" fill="#F7943E"/><text x="34" y="101">東涌綫 TCL</text>
            <rect x="138" y="94" width="16" height="6" rx="3" fill="#00888A"/><text x="160" y="101">機場快綫 AEL</text>
            <rect x="12" y="114" width="16" height="6" rx="3" fill="#F173AC"/><text x="34" y="121">迪士尼綫 DRL</text>
            <rect x="138" y="114" width="16" height="6" rx="3" fill="#BAC429"/><text x="160" y="121">南港島綫 SIL</text>
            <text x="12" y="140" font-size="10" fill="#0f766e">⭐ 繞路星星 · 🏁 終點站 · 🟢 可點選前進</text>
          </g>
        </g>

        <!-- All 98 Real Stations -->
        ${stationsSvg}

        <!-- XL Animated Character Pins (Smart-offset during step picking) -->
        ${tokensSvg}

        <!-- TOP LAYER: Unobstructed Clickable Next-Station Step Buttons -->
        <g id="layer-step-targets">${stepTargetsSvg}</g>
      </svg>
    `;
  }

  // ==================== SETUP VIEW ====================
  function renderSetupView() {
    const s = ui.setup;
    const totalActive = countEnabledExercises();
    const starCountPreview = Math.max(1, s.playerCount - 1);

    const playersHtml = s.players.slice(0, s.playerCount).map((p, idx) => {
      const theme = M.LINE_BY_ID[p.lineId] || M.PLAYER_THEMES[idx];
      const dist = M.getDistance(p.startStationId, p.goalStationId);
      const canToggleAI = idx > 0;
      const startLocked = s.routeMode === 'same_route';
      const goalLocked = s.routeMode === 'same_route' || s.routeMode === 'corners_common_goal';
      return `
        <div class="player-route-card" style="border-color:${theme.border};background:${theme.softBg};">
          <div class="player-route-top">
            <div class="player-color-dot" style="background:${theme.color};font-size:1.4rem;">${theme.charEmoji}</div>
            <input type="text" class="input-field" data-p-name="${idx}" value="${esc(p.name)}" maxlength="14" aria-label="Player ${idx + 1} Name"/>
            <select class="select-field" style="width:110px;" data-p-diff="${idx}" aria-label="Difficulty">
              ${Object.values(G.DIFFICULTIES).map((d) => `<option value="${d.id}" ${p.difficulty === d.id ? 'selected' : ''}>${d.label}</option>`).join('')}
            </select>
            ${canToggleAI ? `
              <button type="button" class="mini-pill-btn" data-p-ai="${idx}">${p.isAI ? '🤖 AI' : '👧 人類'}</button>
            ` : `<span class="tag-pill" style="background:#dcfce7;color:#166534;">⭐ 先行</span>`}
          </div>
          <div class="player-route-stations">
            <label class="route-select-wrap">
              <span>🚉 ${bi('起點', 'Start')}</span>
              <select class="select-field" data-p-start="${idx}" ${startLocked ? 'disabled' : ''}>
                ${renderStationSelectOptions(p.startStationId)}
              </select>
            </label>
            <label class="route-select-wrap">
              <span>🏁 ${bi('終點', 'Goal')}</span>
              <select class="select-field" data-p-goal="${idx}" ${goalLocked ? 'disabled' : ''}>
                ${renderStationSelectOptions(p.goalStationId)}
              </select>
            </label>
            <div class="route-dist-badge">📏 ${dist} ${bi('站', 'stops')}</div>
          </div>
        </div>
      `;
    }).join('');

    const propKeys = ['mat', 'ball', 'cones', 'stones'];

    return `
      <section class="setup-hero">
        <div>
          <h2>🚆 ${bi('港鐵大肌肉派對（98 站真實全圖版）', 'MTR Motor Party · Full 98-Station HK Map', ' · ')}</h2>
          <p>${bi('擲骰做運動 ➔ 轉車站自由決定前行、後退或轉線 ➔ 繞路收集星星 ➔ 衝向終點！', 'Roll & Move → Free Forward / Backward / Line Transfers → Detour for Stars → Reach Destination!', ' — ')}</p>
        </div>
        <div class="mtr-line-ribbons">
          <span class="line-badge" style="background:#0f766e;">🗺️ 98 ${bi('個真實港鐵站', 'Real MTR Stations')}</span>
          <span class="line-badge" style="background:#d97706;">⭐ ${bi(`棋盤同時 ${starCountPreview} 粒繞路星星`, `${starCountPreview} Detour Star(s) on Board`)}</span>
          <span class="line-badge" style="background:#7c3aed;">🔀 ${bi('轉地鐵線會直接用完步數', 'Line Transfer Uses All Steps')}</span>
        </div>
      </section>

      <div class="setup-grid">
        <!-- Left: Mode, Players & Start/Goal Route Picker -->
        <div class="card">
          <h3 class="section-title">🎮 ${bi('1. 參加者與起點／終點路線', '1. Players & Start / Goal Routes')}</h3>

          <div class="option-row">
            <button type="button" class="choice-btn ${s.mode === 'vs' ? 'active' : ''}" data-set-mode="vs">
              <span>⚔️ ${bi('對戰派對', 'VS Mode')}</span>
              <small>${bi('比拼踏足站數・星星・抵達次序', 'Score by Stops, Stars & Finish')}</small>
            </button>
            <button type="button" class="choice-btn ${s.mode === 'coop' ? 'coop-active' : ''}" data-set-mode="coop">
              <span>🤝 ${bi('合作冒險', 'Cooperative')}</span>
              <small>${bi('齊心收集繞路星星抵達終點', 'Collect Stars & Arrive Together')}</small>
            </button>
          </div>

          <div class="option-row" style="align-items:center;">
            ${[1, 2, 3, 4].map((cnt) => `
              <button type="button" class="mini-pill-btn"
                      style="${s.playerCount === cnt ? 'background:#0b2545;color:#facc15;border-color:#0b2545;' : ''}"
                      data-set-pcount="${cnt}">${cnt}P</button>
            `).join('')}
            <button type="button" class="mini-pill-btn" data-quick-preset="1p_ai">👦 ${bi('1P + AI', '1P + AI')}</button>
            <button type="button" class="mini-pill-btn" data-quick-preset="2p_human">👧👦 ${bi('2P 雙人', '2P Kids')}</button>
          </div>

          <div class="option-row">
            <button type="button" class="choice-btn ${s.routeMode === 'corners_common_goal' ? 'active' : ''}" data-set-routemode="corners_common_goal">
              <span>✈️ ${bi('多角出發 → 共同終點（等距）', 'Corners → Shared Goal (Equal)')}</span>
              <small>${bi('參照飛行棋！不同起點相同距離', 'Aeroplane Chess equal-distance starts')}</small>
            </button>
            <button type="button" class="choice-btn ${s.routeMode === 'same_route' ? 'active' : ''}" data-set-routemode="same_route">
              <span>🚆 ${bi('同一起點 → 共同終點', 'Same Start → Same Goal')}</span>
              <small>${bi('如：寶琳 ➔ 太子（15 站）', 'e.g. Po Lam → Prince Edward')}</small>
            </button>
            <button type="button" class="choice-btn ${s.routeMode === 'custom' ? 'active' : ''}" data-set-routemode="custom">
              <span>🗺️ ${bi('各自自由選擇起點與終點', 'Custom per Player')}</span>
              <small>${bi('可一鍵對齊相同距離', 'Each child picks freely')}</small>
            </button>
          </div>

          ${s.routeMode === 'corners_common_goal' ? `
            <div class="route-toolbar">
              <label class="route-select-wrap" style="flex:1;">
                <span>🏁 ${bi('共同終點站', 'Common Destination')}</span>
                <select class="select-field" id="sel-common-goal">${renderStationSelectOptions(s.commonGoal)}</select>
              </label>
              <label class="route-select-wrap" style="width:125px;">
                <span>📏 ${bi('起點距離', 'Distance')}</span>
                <select class="select-field" id="sel-pref-dist">
                  ${[6, 8, 10, 12, 14].map((d) => `<option value="${d}" ${s.preferredDist === d ? 'selected' : ''}>${d} ${bi('站', 'stops')}</option>`).join('')}
                </select>
              </label>
              <button type="button" class="btn-helper" id="btn-auto-balance" style="align-self:flex-end;">⚖️ ${bi('自動配對角落起點', 'Auto Corners')}</button>
            </div>
          ` : s.routeMode === 'same_route' ? `
            <div class="route-toolbar">
              <label class="route-select-wrap" style="flex:1;">
                <span>🚉 ${bi('共同起點', 'Shared Start')}</span>
                <select class="select-field" id="sel-common-start">${renderStationSelectOptions(s.commonStart)}</select>
              </label>
              <label class="route-select-wrap" style="flex:1;">
                <span>🏁 ${bi('共同終點', 'Shared Goal')}</span>
                <select class="select-field" id="sel-common-goal">${renderStationSelectOptions(s.commonGoal)}</select>
              </label>
              <button type="button" class="mini-pill-btn" data-preset-route="poa:pre" style="align-self:flex-end;">寶琳➔太子</button>
              <button type="button" class="mini-pill-btn" data-preset-route="dis:adm" style="align-self:flex-end;">迪士尼➔金鐘</button>
            </div>
          ` : `
            <div class="route-toolbar" style="justify-content:space-between;">
              <span style="font-size:0.82rem;font-weight:700;color:#475569;">💡 ${bi('每位小朋友可任選全港 98 站作為起點與終點！', 'Each child can choose any of the 98 HK MTR stations!')}</span>
              <button type="button" class="mini-pill-btn" id="btn-equalize-custom">⚖️ ${bi('以 P1 距離對齊全員終點', 'Match P1 Distance')}</button>
            </div>
          `}

          <div class="players-list" style="margin-top:10px;">${playersHtml}</div>
        </div>

        <!-- Right: Rules Summary & Clinic Props -->
        <div class="card">
          <h3 class="section-title">🎲 ${bi('2. 簡明遊戲規則', '2. Simple Core Rules')}</h3>
          <div class="rules-summary-box">
            <div>🎲 <strong>${bi('擲骰決定運動難度', 'Dice = Motor Difficulty')}</strong>：1–2 ⭐簡單 · 3–4 ⭐⭐中等 · 5–6 ⭐⭐⭐困難</div>
            <div>💛 <strong>${bi('失敗規則', 'If Failed')}</strong>：${bi('動作未能完成則留在原地，下回合再試', 'Stay in place this turn')}</div>
            <div>🔀 <strong>${bi('自由路線', 'Free Navigation')}</strong>：${bi('每步可揀前行、後退，或喺轉車站轉線！', 'Go forward, backward, or transfer lines at interchanges!')}</div>
            <div>⭐ <strong>${bi('繞路星星', 'Detour Stars')}</strong>：${bi(`同時保持 ${starCountPreview} 粒（人數−1，最少 1 粒），專設於繞路位置；被收集後才生成新星星！`, `${starCountPreview} star(s) on board (N−1, min 1) strictly off shortest paths; respawns only when collected!`)}</div>
            <div>🏆 <strong>${bi('三項計分', '3-Metric Scoring')}</strong>：${bi('踏足站數 (×1) ＋ 收集星星 (×5) ＋ 抵達終點次序獎勵', 'Stations Stepped + Stars Collected + Arrival Order')}</div>
          </div>

          <hr style="border:none;border-top:1.5px dashed #cbd5e1;margin:14px 0;" />

          <h3 class="section-title">🧰 ${bi('3. 診所器材篩選', '3. Clinic Props Filter')} <span class="tag-pill" style="background:#dcfce7;color:#166534;">${totalActive} ${bi('項運動', 'Tasks')}</span></h3>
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
            🚆 ${bi('開始港鐵大肌肉之旅！', 'Start MTR Motor Journey!')}
          </button>
        </div>
      </div>
    `;
  }

  // ==================== ACTIVE PLAY VIEW ====================
  function getPlayViewParts(st) {
    const active = E.getActivePlayer(st);
    const activeTheme = M.LINE_BY_ID[active.lineId];
    const curSt = M.STATION_BY_ID[active.stationId];
    const goalSt = M.STATION_BY_ID[active.goalStationId];
    const remDist = M.getDistance(active.stationId, active.goalStationId);

    // 3-step visual schedule
    const s1 = st.phase === 'await_roll' ? 'active' : 'done';
    const s2 = st.phase === 'await_exercise' ? 'active' : (st.phase === 'await_step_move' || st.phase === 'turn_resolved' ? 'done' : '');
    const s3 = (st.phase === 'await_step_move' || st.phase === 'turn_resolved') ? 'active' : '';

    // Station inspector bar
    const inspId = ui.selectedStationId && M.STATION_BY_ID[ui.selectedStationId] ? ui.selectedStationId : active.stationId;
    const inspSt = M.STATION_BY_ID[inspId];
    const inspLinesHtml = inspSt.lines.map((lid) => {
      const ln = M.OFFICIAL_LINES[lid];
      return `<span class="line-badge" style="background:${ln.color};">${ln.zh}</span>`;
    }).join(' ');

    // Player Scorecards (3 Metrics: Steps, Stars, Distance/Arrival!)
    const cardsHtml = st.players.map((p) => {
      const theme = M.LINE_BY_ID[p.lineId];
      const diff = G.DIFFICULTIES[p.difficulty];
      const pSt = M.STATION_BY_ID[p.stationId];
      const pGoal = M.STATION_BY_ID[p.goalStationId];
      const distGoal = M.getDistance(p.stationId, p.goalStationId);
      const isTurn = p.id === active.id && st.phase !== 'game_over';
      return `
        <div class="player-card ${isTurn ? 'active-turn' : ''} ${p.arrived ? 'is-arrived' : ''}" style="border-color:${isTurn ? theme.color : '#e2e8f0'};">
          <div class="player-card-head">
            <span class="p-name">
              <span style="font-size:1.15rem;">${theme.charEmoji}</span>
              <span>${esc(p.name)}</span>
            </span>
            <span class="p-diff-tag" style="background:${diff.bg};color:${diff.color};border:1px solid ${diff.border};">${diff.id}</span>
          </div>
          <div class="p-metrics">
            <span title="Stars">⭐ ${p.stars}</span>
            <span title="Stations Stepped">👣 ${p.stationsStepped} ${bi('站', 'st')}</span>
            <span>${p.arrived ? `🏁 #${p.arrivalOrder}` : `📏 ${distGoal}`}</span>
          </div>
          <div class="p-station-sub">📍 ${esc(pSt.zh)} ➔ 🏁 ${esc(pGoal.zh)}</div>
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
      } else if (ui.rolledResult) {
        const rr = ui.rolledResult;
        const tierText = rr.intensity === 1
          ? bi('⭐ 簡單任務 (1–2)', 'Easy (1–2)')
          : (rr.intensity === 2 ? bi('⭐⭐ 中等任務 (3–4)', 'Medium (3–4)') : bi('⭐⭐⭐ 困難任務 (5–6)', 'Hard (5–6)'));
        actionHtml = `
          <div class="dice-stage">
            <div class="dice-cube revealed" id="dice-cube">${rr.rolled}</div>
            <div class="dice-result-banner" id="dice-result-banner">
              <div class="dice-result-num">🎲 ${bi(`擲出 ${rr.rolled} 點！`, `Rolled ${rr.rolled}!`)}</div>
              <div class="dice-result-sub">${tierText} · ${bi(`可走 ${rr.rolled} 步`, `${rr.rolled} Steps`)}</div>
              <button type="button" class="dice-result-btn" id="btn-open-rolled-ex">
                ▶️ ${bi('立即查看運動', 'Open Exercise')}
              </button>
            </div>
          </div>
        `;
      } else {
        actionHtml = `
          <div class="dice-stage">
            <div class="dice-cube ${ui.isRollingDice ? 'rolling' : ''}" id="dice-cube">${ui.diceFace}</div>
            <button type="button" class="btn-roll-big" id="btn-roll-dice" ${ui.isRollingDice ? 'disabled' : ''}>
              <span>🎲 ${bi('擲港鐵骰子出發！', 'Roll MTR Dice!')}</span>
              <small>${bi('1–2 簡單 · 3–4 中等 · 5–6 困難', '1–2 Easy · 3–4 Medium · 5–6 Hard')}</small>
            </button>
          </div>
        `;
      }
    } else if (st.phase === 'await_step_move') {
      const opts = E.getMoveOptions(st).slice().sort((a, b) => {
        const sa = (a.isGoal ? 100 : 0) + (a.hasStar ? 60 : 0) + (a.leadsToGoal ? 20 : 0) + (a.isTransfer ? 8 : 0) - (a.isBacktrack ? 15 : 0);
        const sb = (b.isGoal ? 100 : 0) + (b.hasStar ? 60 : 0) + (b.leadsToGoal ? 20 : 0) + (b.isTransfer ? 8 : 0) - (b.isBacktrack ? 15 : 0);
        return sb - sa;
      });
      const hasTransferOpt = opts.some((o) => o.isTransfer);
      actionHtml = `
        <div class="steps-left-pill">
          👣 ${bi(`仲有 ${st.stepsRemaining} 步`, `${st.stepsRemaining} Step(s) Left`)} — ${bi('點選地圖發光箭嘴，或按下方車站方向鍵！', 'Tap glowing map arrows or direction buttons below!')}
          ${hasTransferOpt && st.stepsRemaining > 1 ? `<div class="transfer-warn-note">🔀 ${bi('注意：轉乘其他地鐵線會直接用完餘下步數！', 'Note: Transferring to another line uses up all remaining steps!')}</div>` : ''}
        </div>
        <div class="step-options-grid">
          ${opts.map((o) => {
            const tags = [];
            if (o.isGoal) tags.push('🏁 ' + bi('到達終點！', 'GOAL!'));
            if (o.hasStar) tags.push('⭐ ' + bi('拎星星！', 'STAR!'));
            if (o.isTransfer) {
              tags.push(st.stepsRemaining > 1
                ? `🔀 ${bi('轉乘 ' + o.primaryLine.zh + '（直接用完步數）', 'Transfer → ' + o.primaryLine.en + ' (Ends Turn)')}`
                : `🔀 ${bi('轉乘 ' + o.primaryLine.zh + '（最後一步）', 'Transfer → ' + o.primaryLine.en + ' (Last Step)')}`);
            }
            else if (o.isBacktrack) tags.push(`${o.arrow} ${bi('往回走', 'Go Back')}`);
            else if (o.leadsToGoal) tags.push(`${o.arrow} ${bi('往終點方向', 'Toward Goal')}`);
            else tags.push(`${o.arrow} ${bi('沿綫前行', 'Continue')}`);
            if (!o.hasStar && o.leadsToStar) tags.push('✨ ' + bi('近星星', 'Near Star'));
            return `
              <button type="button" class="step-choice-btn ${o.hasStar ? 'has-star' : ''} ${o.isGoal ? 'is-goal' : ''} ${o.isTransfer ? 'is-transfer' : ''}"
                      style="border-left: 6px solid ${o.primaryLine.color};"
                      data-step-to="${o.stationId}">
                <div class="step-choice-row">
                  <span class="step-dir-badge" style="background:${o.primaryLine.color};" title="${o.arrow}">
                    ${renderArrowIconSvg(o.angle, '#ffffff', 22)}
                  </span>
                  <div class="step-choice-content">
                    <div class="step-choice-main">
                      <strong>${esc(o.station.zh)} <small>${esc(o.station.en)}</small></strong>
                      <span class="line-badge" style="background:${o.primaryLine.color};font-size:0.7rem;">${o.primaryLine.zh}</span>
                    </div>
                    <div class="step-choice-tags">${tags.join(' · ')}</div>
                  </div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (st.phase === 'turn_resolved') {
      actionHtml = `
        <div class="highlights-list">
          ${(st.lastHighlights || []).map((h) => `
            <div class="highlight-pill"><span>${h.icon}</span><span>${esc(bi(h.zh, h.en))}</span></div>
          `).join('')}
        </div>
        <button type="button" class="btn-next-turn" id="btn-next-turn">
          🚆 ${bi('下一位出發', 'Next Player Turn')} ➔
        </button>
      `;
    } else if (st.phase === 'game_over') {
      actionHtml = `
        <button type="button" class="btn-primary-launch" id="btn-open-ceremony" style="margin-top:0;">
          🏆 ${bi('查看最終計分板與臨床紀錄', 'View Scoreboard & Clinical Notes')}
        </button>
      `;
    } else {
      actionHtml = `
        <button type="button" class="btn-roll-big" style="width:100%;" id="btn-reopen-modal">
          📋 ${bi('打開大肌肉運動視窗', 'Re-open Exercise Modal')}
        </button>
      `;
    }

    const feedHtml = st.eventFeed.slice(0, 6).map((f) => `
      <div class="feed-row"><span>${f.icon}</span><span><strong>R${f.round}</strong> ${esc(bi(f.zh, f.en))}</span></div>
    `).join('');

    return {
      scheduleHtml: `
        <div class="sched-step ${s1}">① ${bi('擲骰子', 'Roll Dice')}</div>
        <div class="sched-step ${s2}">② ${bi('做大肌肉運動', 'Do Exercise')}</div>
        <div class="sched-step ${s3}">③ ${bi('揀路線行港鐵', 'Choose Route')}</div>
      `,
      spotlightBorder: activeTheme.color,
      spotlightBg: activeTheme.softBg,
      spotlightHtml: `
        <div class="loc-left">
          <span class="loc-avatar" style="background:${activeTheme.color};">${activeTheme.charEmoji}</span>
          <div>
            <div class="loc-title">${esc(active.name)} ${bi('現在位置', 'at')} <strong style="color:${activeTheme.dark};">【${esc(curSt.zh)} ${esc(curSt.en)}】</strong>${active.currentMtrLine && M.OFFICIAL_LINES[active.currentMtrLine] ? ` <span class="line-badge" style="background:${M.OFFICIAL_LINES[active.currentMtrLine].color};font-size:0.7rem;margin-left:4px;">${M.OFFICIAL_LINES[active.currentMtrLine].zh}</span>` : ''}</div>
            <div class="loc-sub">🏁 ${bi('終點', 'Goal')}: <strong>${esc(goalSt.zh)} ${esc(goalSt.en)}</strong> (${bi(`最短距離 ${remDist} 站`, `${remDist} stops away`)}) · ⭐ ${bi('棋盤星星', 'Stars')}: ${st.starStationIds.map((id) => M.STATION_BY_ID[id].zh).join('・')}</div>
          </div>
        </div>
        <div class="loc-actions">
          ${ui.mapZoomed ? `<button type="button" class="mini-pill-btn" id="btn-recenter-zoom">🎯 ${bi('置中', 'Center')}</button>` : ''}
          <button type="button" class="mini-pill-btn" id="btn-toggle-zoom">
            ${ui.mapZoomed ? '🗺️ ' + bi('全港地圖', 'Full Map') : '🔍 ' + bi('放大跟隨角色', 'Zoom to Me')}
          </button>
        </div>
      `,
      boardSvgHtml: renderMtrBoardSvg(st),
      tooltipHtml: `
        <span>${inspLinesHtml} <strong>${esc(inspSt.zh)} ${esc(inspSt.en)}</strong></span>
        <span>${inspSt.interchange ? '🔀 ' + bi('轉車站（可自由轉線！）', 'Interchange (Transfer lines here!)') : '🚉 ' + bi('港鐵車站（可前行或後退）', 'MTR Station (Go forward or back)')}</span>
      `,
      sidePanelHtml: `
        <div class="scoreboard-grid">${cardsHtml}</div>

        <div class="action-deck" style="border-color:${activeTheme.border};">
          <div class="turn-banner-box" style="border-left-color:${activeTheme.color};">
            ${esc(bi(st.turnBanner.zh, st.turnBanner.en))}
          </div>
          ${actionHtml}
        </div>

        <div class="feed-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:0.84rem;color:#0b2545;">📜 ${bi('港鐵行程日誌', 'MTR Journey Log')}</strong>
            <button type="button" class="mini-pill-btn" style="min-height:32px;padding:3px 10px;" id="btn-end-early">🏁 ${bi('結算成績', 'Finish & Score')}</button>
          </div>
          <div class="feed-list">${feedHtml || `<span style="color:#94a3b8;">${bi('準備出發！', 'Ready!')}</span>`}</div>
        </div>
      `
    };
  }

  function renderPlayView() {
    if (!ui.game) {
      return `
        <div class="card" style="text-align:center;padding:40px 20px;">
          <h2>🚆 ${bi('尚未開始遊戲', 'No Active Session')}</h2>
          <p style="color:#475569;">${bi('請先在設定頁選擇起點、終點與器材！', 'Pick Start/Goal stations and equipment on Setup first!')}</p>
          <button type="button" class="btn-primary-launch" style="max-width:300px;" data-tab="setup">🎛️ ${bi('前往設定', 'Go to Setup')}</button>
        </div>
      `;
    }

    const parts = getPlayViewParts(ui.game);
    return `
      <div id="play-view-root">
        <!-- Predictable 3-Step Visual Schedule -->
        <div class="schedule-bar" id="play-schedule-bar">${parts.scheduleHtml}</div>

        <div class="play-layout">
          <!-- Complete 98-Station HK MTR System Map -->
          <div class="board-card">
            <div class="location-spotlight" id="play-spotlight" style="border-color:${parts.spotlightBorder};background:${parts.spotlightBg};">${parts.spotlightHtml}</div>
            <div class="board-scroll-wrap ${ui.mapZoomed ? 'zoomed' : ''}" id="play-board-scroll">${parts.boardSvgHtml}</div>
            <div class="station-tooltip" id="play-station-tooltip">${parts.tooltipHtml}</div>
          </div>

          <!-- Right HUD & Action Deck -->
          <div class="side-panel" id="play-side-panel">${parts.sidePanelHtml}</div>
        </div>
      </div>
    `;
  }

  // ==================== LIBRARY VIEW ====================
  function renderLibraryView() {
    const f = ui.libFilter;
    const list = (G.EXERCISES || []).filter((e) => {
      if (f.diff !== 'ALL' && e.difficulty !== f.diff) return false;
      if (f.prop !== 'ALL' && (e.prop || 'none') !== f.prop) return false;
      if (f.domain !== 'ALL' && e.domain !== f.domain) return false;
      return true;
    });

    const photoCount = P ? P.getPhotoCount() : 0;
    const artCount = G.getArtCoverageCount ? G.getArtCoverageCount(ui.gender) : 0;
    return `
      <div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <div>
            <h2 class="section-title" style="margin:0;">📚 ${bi('160 項大肌肉運動資料庫', '160-Exercise Gross Motor Library')}</h2>
            <p style="margin:4px 0 0;font-size:0.82rem;color:#475569;">
              ${bi(`已載入 ${artCount}/160 標準${ui.gender === 'girl' ? '女孩' : '男孩'}插畫（120 無器材 + 40 診所器材）· 本機已上傳 ${photoCount} 張診所示範照`, `${artCount}/160 standardized ${ui.gender} illustrations (120 Prop-Free + 40 Clinic Props) · ${photoCount} local clinic photos`)}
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
                <div style="font-size:0.78rem;color:#475569;">🎯 ${esc(bi(ex.baseText, ex.baseTextEn))}</div>
                <div style="font-size:0.76rem;color:#92400e;background:#fefce8;padding:6px 8px;border-radius:10px;">💬 ${esc(bi(ex.cue, ex.cueEn))}</div>
                <div class="lib-card-actions">
                  <button type="button" class="mini-pill-btn" style="flex:1;" data-upload-photo="${ex.id}">📷 ${hasPhoto ? bi('更換照片', 'Replace') : bi('上傳診所照', 'Upload Photo')}</button>
                  ${hasPhoto ? `<button type="button" class="mini-pill-btn" data-delete-photo="${ex.id}">🗑️</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // ==================== 3-METRIC SCOREBOARD & CLINICAL SUMMARY VIEW ====================
  function renderSummaryView() {
    if (!ui.game) {
      return `
        <div class="card" style="text-align:center;padding:40px 20px;">
          <h2>📋 ${bi('尚無治療紀錄', 'No Session Notes Yet')}</h2>
          <p style="color:#475569;">${bi('開始遊戲並完成運動後，系統會自動計算三項成績及臨床紀錄。', 'Start a game to view the 3-metric scoreboard and clinical notes.')}</p>
        </div>
      `;
    }

    const st = ui.game;
    const rows = E.computeScoreboard(st);
    const summaryText = E.formatClinicalSummary(st);

    return `
      <div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
          <h2 class="section-title" style="margin:0;">🏆 ${bi('三項計分榜與臨床治療紀錄', '3-Metric Scoreboard & Clinical Notes')}</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-helper" id="btn-copy-summary">📋 ${bi('一鍵複製臨床紀錄', 'Copy Clinical Notes')}</button>
            <button type="button" class="btn-secondary" data-tab="setup">🔄 ${bi('開新局', 'New Session')}</button>
          </div>
        </div>

        <div class="score-table-wrap">
          <table class="score-table">
            <thead>
              <tr>
                <th>#</th>
                <th>${bi('角色與路線', 'Player & Route')}</th>
                <th>👣 ${bi('踏足站數', 'Stops')}</th>
                <th>⭐ ${bi('收集星星', 'Stars')}</th>
                <th>🏁 ${bi('抵達次序', 'Finish')}</th>
                <th>🏆 ${bi('總分', 'Total')}</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => {
                const theme = M.LINE_BY_ID[r.lineId];
                const sSt = M.STATION_BY_ID[r.startStationId];
                const gSt = M.STATION_BY_ID[r.goalStationId];
                const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `${i + 1}`));
                return `
                  <tr>
                    <td><strong>${medal}</strong></td>
                    <td>
                      <div style="font-weight:900;color:${theme.dark};">${theme.charEmoji} ${esc(r.name)} <span class="tag-pill">${r.difficulty}</span></div>
                      <div style="font-size:0.75rem;color:#64748b;">${esc(sSt.zh)} ➔ ${esc(gSt.zh)}</div>
                    </td>
                    <td><strong>${r.stationsStepped}</strong> ${bi('站', 'st')}</td>
                    <td><strong>⭐ ${r.stars}</strong> <small>(+${r.starPoints})</small></td>
                    <td>${r.arrivalOrder ? `<strong>第 ${r.arrivalOrder} 名</strong> <small>(+${r.arrivalBonus})</small>` : bi('進行中', 'Active')}</td>
                    <td><strong style="font-size:1.05rem;color:#0b2545;">${r.totalScore}</strong></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <p style="font-size:0.76rem;color:#64748b;margin:8px 0 14px;">
          💡 ${bi('計分公式：踏足站數 × 1 分 ＋ 收集星星 × 5 分 ＋ 抵達順序獎勵（第1名 +10 / 第2名 +7 / 第3名 +5 / 第4名 +3）', 'Formula: Stations Stepped (×1) + Stars Collected (×5) + Arrival Order Bonus (#1 +10 / #2 +7 / #3 +5 / #4 +3)')}
        </p>

        <h3 class="section-title">📝 ${bi('純文字臨床治療摘要', 'Plain-Text Clinical Note')}</h3>
        <pre class="summary-pre" id="summary-text-pre">${esc(summaryText)}</pre>
      </div>
    `;
  }

  // ==================== EXERCISE MODAL ====================
  function renderActiveModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    const st = ui.game;

    if (!st || ui.tab !== 'play' || st.phase !== 'await_exercise' || !st.pendingMove) {
      root.classList.add('hidden');
      root.innerHTML = '';
      return;
    }

    const pm = st.pendingMove;
    const ex = pm.exercise;
    const player = E.getActivePlayer(st);
    const theme = M.LINE_BY_ID[player.lineId];
    const diff = G.DIFFICULTIES[ex.difficulty];
    const dom = G.DOMAINS[ex.domain];
    const pr = G.PROPS[ex.prop || 'none'];
    const diceTierLabel = pm.intensity === 1
      ? bi('簡單任務 (1–2點)', 'Easy (1–2)')
      : (pm.intensity === 2 ? bi('中等任務 (3–4點)', 'Medium (3–4)') : bi('困難任務 (5–6點)', 'Hard (5–6)'));

    const helperHtml = ex.unit === '秒' ? `
      <div class="helper-box">
        <div>
          <div style="font-size:0.76rem;font-weight:700;color:#0369a1;">⏱️ ${bi('姿勢倒數計時器', 'Posture Timer')}</div>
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
          <div style="font-size:0.76rem;font-weight:700;color:#0369a1;">🔢 ${bi('次數計數器', 'Rep Counter')} (${bi('目標', 'Target')}: ${ex.baseNum} ${ex.unit})</div>
          <div class="helper-readout" id="rep-display">${ui.repCount} / ${ex.baseNum} ${ex.unit}</div>
        </div>
        <div class="helper-actions">
          <button type="button" class="btn-helper" id="btn-rep-plus">+1 ${ex.unit}</button>
          <button type="button" class="btn-helper secondary" id="btn-rep-reset">🔄</button>
        </div>
      </div>
    `;

    const artInfo = G.getExerciseArt ? G.getExerciseArt(ex.id, ui.gender) : null;
    const isWideArt = !ui.modalForceStick && !(P && P.getPhotoSync(ex.id)) && artInfo && artInfo.layout === 'wide';

    root.innerHTML = `
      <div class="modal-sheet">
        <div class="sheet-handle"></div>
        <div class="modal-header" style="background:${theme.softBg};">
          <div>
            <span class="line-badge" style="background:${theme.color};">${theme.charEmoji} ${esc(player.name)}</span>
            <span class="modal-dice-badge">🎲 ${pm.rolled}</span>
            <span class="tag-pill" style="margin-left:4px;background:#fef08a;color:#854d0e;">${bi(`擲出 ${pm.rolled} 點 · 可走 ${pm.rolled} 步`, `Rolled ${pm.rolled} · ${pm.rolled} Steps`)} · ${diceTierLabel}</span>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="mini-pill-btn" id="btn-swap-ex">🔄 ${bi('換題', 'Swap')}</button>
            <button type="button" class="mini-pill-btn" id="btn-toggle-stick" title="Stick Figure">🤸</button>
            <button type="button" class="mini-pill-btn" data-upload-photo="${ex.id}" title="Upload Photo">📷</button>
          </div>
        </div>

        <div class="modal-body">
          <div class="ex-top-grid ${isWideArt ? 'is-wide-art' : ''}">
            <div>${S.renderExerciseVisual(ex, { forceStick: ui.modalForceStick, gender: ui.gender })}</div>
            <div>
              <div class="ex-badges">
                <span class="tag-pill" style="background:${diff.bg};color:${diff.color};">${diff.id}</span>
                <span class="tag-pill">${dom.icon} ${ex.posture}</span>
                <span class="tag-pill" style="background:${pr.bg};color:${pr.color};">${pr.icon} ${bi(pr.label, pr.labelEn)}</span>
              </div>
              <h3 style="margin:4px 0 6px;font-size:1.05rem;color:#0b2545;">${esc(bi(ex.name, ex.nameEn, ' · '))}</h3>
              <div style="font-size:0.88rem;font-weight:800;color:#0284c7;">🎯 ${bi('基本目標', 'Goal')}: ${esc(bi(ex.baseText, ex.baseTextEn))}</div>
              <div class="cue-bubble">💬 「${esc(bi(ex.cue, ex.cueEn))}」</div>
            </div>
          </div>
          ${helperHtml}
        </div>

        <div class="modal-footer-sticky">
          <div class="judge-row">
            <button type="button" class="btn-judge fail" data-judge-move="failed">
              <span>❌ ${bi('失敗', 'Failed')}</span>
              <small>${bi('留在原地 (0 步)', 'Stay in place')}</small>
            </button>
            <button type="button" class="btn-judge indep" data-judge-move="independent">
              <span>✅ ${bi('成功完成', 'Completed')}</span>
              <small>${bi(`可走 ${pm.rolled} 步`, `Move ${pm.rolled} steps`)}</small>
            </button>
          </div>
        </div>
      </div>
    `;
    root.classList.remove('hidden');
  }

  // ==================== MASTER RENDER ====================
  function render() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === ui.tab);
    });

    const langBtn = document.getElementById('btn-lang');
    if (langBtn) langBtn.textContent = ui.lang === 'bi' ? '雙語' : (ui.lang === 'zh' ? '中文' : 'EN');
    const genderBtn = document.getElementById('btn-gender');
    if (genderBtn) genderBtn.textContent = ui.gender === 'girl' ? '👧' : '👦';
    const sfxBtn = document.getElementById('btn-sfx');
    if (sfxBtn) { sfxBtn.textContent = A.isSfxOn() ? '🔊' : '🔇'; sfxBtn.classList.toggle('active', A.isSfxOn()); }
    const bgmBtn = document.getElementById('btn-bgm');
    if (bgmBtn) { bgmBtn.textContent = A.isBgmOn() ? '🎵' : '🔕'; bgmBtn.classList.toggle('active', A.isBgmOn()); }

    const main = document.getElementById('main-content');
    if (!main) return;
    if (ui.tab === 'setup') {
      main.innerHTML = renderSetupView();
    } else if (ui.tab === 'play') {
      if (!ui.game) {
        main.innerHTML = renderPlayView();
        ui.lastFollowedKey = null;
      } else {
        const active = E.getActivePlayer(ui.game);
        const followKey = active ? `${active.id}:${active.stationId}` : null;
        const existingRoot = document.getElementById('play-view-root');
        const wrap = document.getElementById('play-board-scroll');

        if (existingRoot && wrap) {
          const prevLeft = wrap.scrollLeft;
          const prevTop = wrap.scrollTop;
          const wasZoomed = wrap.classList.contains('zoomed');
          const parts = getPlayViewParts(ui.game);

          const schedEl = document.getElementById('play-schedule-bar');
          if (schedEl) schedEl.innerHTML = parts.scheduleHtml;

          const spotEl = document.getElementById('play-spotlight');
          if (spotEl) {
            spotEl.style.borderColor = parts.spotlightBorder;
            spotEl.style.background = parts.spotlightBg;
            spotEl.innerHTML = parts.spotlightHtml;
          }

          const tipEl = document.getElementById('play-station-tooltip');
          if (tipEl) tipEl.innerHTML = parts.tooltipHtml;

          const sideEl = document.getElementById('play-side-panel');
          if (sideEl) sideEl.innerHTML = parts.sidePanelHtml;

          wrap.classList.toggle('zoomed', ui.mapZoomed);
          wrap.innerHTML = parts.boardSvgHtml;

          if (wasZoomed && ui.mapZoomed) {
            wrap.scrollLeft = prevLeft;
            wrap.scrollTop = prevTop;
          }

          if (!ui.mapZoomed) {
            ui.lastFollowedKey = null;
          } else if (!wasZoomed) {
            scrollMapToActivePlayer(false);
            ui.lastFollowedKey = followKey;
          } else if (followKey !== ui.lastFollowedKey) {
            ui.lastFollowedKey = followKey;
            requestAnimationFrame(() => scrollMapToActivePlayer(true));
          }
        } else {
          main.innerHTML = renderPlayView();
          if (ui.mapZoomed) {
            scrollMapToActivePlayer(false);
            ui.lastFollowedKey = followKey;
          } else {
            ui.lastFollowedKey = null;
          }
        }
      }
    } else if (ui.tab === 'library') {
      main.innerHTML = renderLibraryView();
    } else if (ui.tab === 'summary') {
      main.innerHTML = renderSummaryView();
    }

    renderActiveModal();
  }

  // ==================== TIMERS & DICE ====================
  function toggleCountdownTimer(defaultSecs) {
    if (ui.timerRunning) { stopTimer(); renderActiveModal(); return; }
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

  function openRolledExerciseModal() {
    if (!ui.game || !ui.rolledResult) return;
    if (ui.diceRevealTimer) {
      clearTimeout(ui.diceRevealTimer);
      ui.diceRevealTimer = null;
    }
    const rolled = ui.rolledResult.rolled;
    ui.rolledResult = null;
    const res = E.rollDice(ui.game, rolled);
    if (res.ok && res.pending) {
      initExerciseHelpers(res.pending.exercise);
    }
    render();
  }

  function handleRollDice() {
    if (!ui.game || ui.isRollingDice || ui.rolledResult) return;
    stopDiceRoll();
    ui.isRollingDice = true;
    let ticks = 0;
    const faces = ['1', '2', '3', '4', '5', '6'];
    render();

    ui.diceInterval = setInterval(() => {
      ticks += 1;
      ui.diceFace = faces[Math.floor(Math.random() * 6)];
      A.playDiceTick();
      const cube = document.getElementById('dice-cube');
      if (cube) cube.textContent = ui.diceFace;

      if (ticks >= 7) {
        clearInterval(ui.diceInterval);
        ui.diceInterval = null;
        ui.isRollingDice = false;
        const rolled = 1 + Math.floor(Math.random() * 6);
        const intensity = rolled <= 2 ? 1 : (rolled <= 4 ? 2 : 3);
        ui.diceFace = String(rolled);
        ui.rolledResult = { rolled, intensity };
        A.playMtrChime();
        render();
        ui.diceRevealTimer = setTimeout(openRolledExerciseModal, 1200);
      }
    }, 80);
  }

  // ==================== EVENTS ====================
  function bindGlobalEvents() {
    const fileInput = document.getElementById('clinic-photo-input');
    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || !ui.uploadTargetId) return;
        try {
          const dataUrl = await P.processImageFile(file);
          await P.savePhoto(ui.uploadTargetId, dataUrl);
          ui.modalForceStick = false;
          showToast(bi('已保存診所示範照於本機！', 'Clinic photo saved locally!'));
          render();
        } catch (_) {
          showToast(bi('照片讀取失敗', 'Failed to load photo'));
        } finally {
          fileInput.value = '';
          ui.uploadTargetId = null;
        }
      });
    }

    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.pName != null) {
        const idx = Number(t.dataset.pName);
        if (ui.setup.players[idx]) ui.setup.players[idx].name = t.value;
      }
    });

    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.pDiff != null) { ui.setup.players[Number(t.dataset.pDiff)].difficulty = t.value; return; }
      if (t.dataset && t.dataset.pStart != null) { ui.setup.players[Number(t.dataset.pStart)].startStationId = t.value; render(); return; }
      if (t.dataset && t.dataset.pGoal != null) { ui.setup.players[Number(t.dataset.pGoal)].goalStationId = t.value; render(); return; }
      if (t.id === 'sel-common-start') { ui.setup.commonStart = t.value; applyRouteModeSync(); render(); return; }
      if (t.id === 'sel-common-goal') { ui.setup.commonGoal = t.value; applyRouteModeSync(); render(); return; }
      if (t.id === 'sel-pref-dist') { ui.setup.preferredDist = Number(t.value); applyRouteModeSync(); render(); return; }
      if (t.id === 'lib-filter-diff') { ui.libFilter.diff = t.value; render(); return; }
      if (t.id === 'lib-filter-prop') { ui.libFilter.prop = t.value; render(); return; }
      if (t.id === 'lib-filter-domain') { ui.libFilter.domain = t.value; render(); return; }
    });

    document.addEventListener('click', async (e) => {
      const target = e.target.closest('button, .station-node');
      if (!target) return;

      // Interactive Step Move (click glowing station on SVG map OR step choice button!)
      if (target.dataset.stepTo && ui.game && ui.game.phase === 'await_step_move') {
        const res = E.stepToStation(ui.game, target.dataset.stepTo);
        if (res.ok) {
          if (res.arrivedNow || res.collectedStar) A.playStarFanfare();
          else if (res.transferred) A.playShortcutZoom();
          else A.playStepHop(ui.game.turnPath.length);
          render();
        }
        return;
      }

      // Station info tap on SVG map
      if (target.classList.contains('station-node') && target.dataset.stationId) {
        ui.selectedStationId = target.dataset.stationId;
        A.playOctopusBeep();
        render();
        return;
      }

      // Tabs
      if (target.dataset.tab) { stopTimer(); stopDiceRoll(); ui.tab = target.dataset.tab; render(); return; }

      // Header Controls
      if (target.id === 'btn-lang') { ui.lang = ui.lang === 'bi' ? 'zh' : (ui.lang === 'zh' ? 'en' : 'bi'); render(); return; }
      if (target.id === 'btn-gender' || target.id === 'btn-lib-gender') {
        ui.gender = ui.gender === 'boy' ? 'girl' : 'boy';
        window.PT_DEMO_GENDER = ui.gender;
        try { localStorage.setItem('mtr_pt_demo_gender', ui.gender); } catch (_) {}
        render();
        return;
      }
      if (target.id === 'btn-sfx') { A.toggleSfx(); render(); return; }
      if (target.id === 'btn-bgm') { A.toggleBgm(); render(); return; }
      if (target.id === 'btn-toggle-zoom') {
        ui.mapZoomed = !ui.mapZoomed;
        A.playOctopusBeep();
        render();
        return;
      }
      if (target.id === 'btn-recenter-zoom') {
        A.playOctopusBeep();
        const active = ui.game && E.getActivePlayer(ui.game);
        if (active) ui.lastFollowedKey = `${active.id}:${active.stationId}`;
        scrollMapToActivePlayer(true);
        return;
      }

      // Setup Actions
      if (target.dataset.setMode) { ui.setup.mode = target.dataset.setMode; render(); return; }
      if (target.dataset.setPcount) {
        ui.setup.playerCount = Number(target.dataset.setPcount);
        applyRouteModeSync();
        render();
        return;
      }
      if (target.dataset.setRoutemode) {
        ui.setup.routeMode = target.dataset.setRoutemode;
        applyRouteModeSync();
        render();
        return;
      }
      if (target.id === 'btn-auto-balance') {
        applyRouteModeSync();
        A.playOctopusBeep();
        showToast(bi('已自動配對各角落等距起點！', 'Balanced equal-distance corner starts!'));
        render();
        return;
      }
      if (target.dataset.presetRoute) {
        const [stId, glId] = target.dataset.presetRoute.split(':');
        ui.setup.commonStart = stId;
        ui.setup.commonGoal = glId;
        applyRouteModeSync();
        A.playOctopusBeep();
        render();
        return;
      }
      if (target.id === 'btn-equalize-custom') {
        const p1 = ui.setup.players[0];
        const targetDist = Math.max(4, M.getDistance(p1.startStationId, p1.goalStationId));
        for (let i = 1; i < ui.setup.playerCount; i++) {
          const p = ui.setup.players[i];
          p.goalStationId = M.findGoalAtDistance(p.startStationId, targetDist, [p.startStationId]);
        }
        A.playOctopusBeep();
        showToast(bi(`已將所有人的路線對齊為 ${targetDist} 站距離！`, `Matched all players to ${targetDist}-stop routes!`));
        render();
        return;
      }
      if (target.dataset.quickPreset === '1p_ai') {
        ui.setup.playerCount = 2;
        ui.setup.players[0].isAI = false;
        ui.setup.players[1].isAI = true;
        ui.setup.players[1].name = '港鐵車長 AI';
        applyRouteModeSync();
        render();
        return;
      }
      if (target.dataset.quickPreset === '2p_human') {
        ui.setup.playerCount = 2;
        ui.setup.players[0].isAI = false;
        ui.setup.players[1].isAI = false;
        ui.setup.players[1].name = '小晴 P2';
        applyRouteModeSync();
        render();
        return;
      }
      if (target.dataset.pAi != null) {
        const idx = Number(target.dataset.pAi);
        const p = ui.setup.players[idx];
        if (p) {
          p.isAI = !p.isAI;
          if (p.isAI && !p.name.includes('AI')) p.name = `車長 AI ${idx + 1}`;
          if (!p.isAI && p.name.includes('AI')) p.name = `小車長 P${idx + 1}`;
        }
        render();
        return;
      }
      if (target.dataset.propPreset === 'home') { ui.setup.enabledProps = ['none']; render(); return; }
      if (target.dataset.propPreset === 'all') { ui.setup.enabledProps = ['none', 'mat', 'ball', 'cones', 'stones']; render(); return; }
      if (target.dataset.toggleProp) {
        const k = target.dataset.toggleProp;
        const arr = ui.setup.enabledProps;
        const i = arr.indexOf(k);
        if (i === -1) arr.push(k); else arr.splice(i, 1);
        if (!arr.includes('none')) arr.unshift('none');
        render();
        return;
      }

      // Start Game
      if (target.id === 'btn-start-game') {
        stopTimer();
        stopDiceRoll();
        const activePlayers = ui.setup.players.slice(0, ui.setup.playerCount).map((p) => ({ ...p }));
        ui.game = E.createGame({
          mode: ui.setup.mode,
          enabledProps: ui.setup.enabledProps.slice(),
          players: activePlayers
        });
        ui.selectedStationId = null;
        ui.lastFollowedKey = null;
        ui.diceFace = '🎲';
        ui.tab = 'play';
        A.playMtrChime();
        render();
        return;
      }

      // Roll Dice / AI Turn
      if (target.id === 'btn-roll-dice') { handleRollDice(); return; }
      if (target.id === 'btn-open-rolled-ex') { openRolledExerciseModal(); return; }
      if (target.id === 'btn-run-ai' && ui.game) {
        const res = E.resolveAITurn(ui.game);
        if (res.ok) { A.playStepHop(2); render(); }
        return;
      }

      // Exercise Modal Controls
      if (target.id === 'btn-swap-ex' && ui.game) {
        const res = E.swapPendingExercise(ui.game);
        if (res.ok && res.exercise) { initExerciseHelpers(res.exercise); A.playOctopusBeep(); renderActiveModal(); }
        return;
      }
      if (target.id === 'btn-toggle-stick') { ui.modalForceStick = !ui.modalForceStick; renderActiveModal(); return; }
      if (target.id === 'btn-timer-toggle') {
        const defSec = ui.game && ui.game.pendingMove ? ui.game.pendingMove.exercise.baseNum : 5;
        toggleCountdownTimer(defSec);
        return;
      }
      if (target.id === 'btn-timer-reset') {
        stopTimer();
        if (ui.game && ui.game.pendingMove) ui.timerRemaining = ui.game.pendingMove.exercise.baseNum;
        renderActiveModal();
        return;
      }
      if (target.id === 'btn-rep-plus') {
        ui.repCount += 1;
        const pm = ui.game && ui.game.pendingMove;
        if (pm && ui.repCount === pm.exercise.baseNum) {
          A.playSuccess();
        } else {
          A.playOctopusBeep();
        }
        const d = document.getElementById('rep-display');
        if (d && pm) d.textContent = `${ui.repCount} / ${pm.exercise.baseNum} ${pm.exercise.unit}`;
        return;
      }
      if (target.id === 'btn-rep-reset') { ui.repCount = 0; renderActiveModal(); return; }

      // Judge Exercise
      if (target.dataset.judgeMove && ui.game) {
        stopTimer();
        const out = target.dataset.judgeMove;
        const res = E.judgeExercise(ui.game, out);
        if (res.ok) {
          if (out === 'failed') A.playGentleTry();
          else A.playSuccess();
          render();
        }
        return;
      }

      // Next Turn
      if (target.id === 'btn-next-turn' && ui.game) {
        const res = E.advanceTurn(ui.game);
        if (res.ok) {
          ui.diceFace = '🎲';
          ui.rolledResult = null;
          if (res.phase === 'game_over') { A.playStarFanfare(); ui.tab = 'summary'; }
          else A.playOctopusBeep();
          render();
        }
        return;
      }

      if (target.id === 'btn-reopen-modal') { renderActiveModal(); return; }
      if (target.id === 'btn-end-early' && ui.game) {
        stopTimer();
        E.finalizeGame(ui.game);
        A.playStarFanfare();
        ui.tab = 'summary';
        render();
        return;
      }
      if (target.id === 'btn-open-ceremony') { ui.tab = 'summary'; render(); return; }

      // Copy Summary
      if (target.id === 'btn-copy-summary' && ui.game) {
        try {
          await navigator.clipboard.writeText(E.formatClinicalSummary(ui.game));
          A.playOctopusBeep();
          showToast(bi('已複製臨床治療紀錄！', 'Clinical notes copied!'));
        } catch (_) {
          showToast(bi('請長按下方文字框手動複製', 'Copy from the box below'));
        }
        return;
      }

      // Local Clinic Photo Upload / Delete
      if (target.dataset.uploadPhoto) {
        ui.uploadTargetId = target.dataset.uploadPhoto;
        const inp = document.getElementById('clinic-photo-input');
        if (inp) inp.click();
        return;
      }
      if (target.dataset.deletePhoto) {
        await P.deletePhoto(target.dataset.deletePhoto);
        showToast(bi('已移除本機照片', 'Removed local photo'));
        render();
        return;
      }
    });
  }

  async function boot() {
    if (P && P.loadAllPhotos) await P.loadAllPhotos();
    bindGlobalEvents();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
