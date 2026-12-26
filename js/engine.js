// 港鐵大肌肉派對 MTR Motor Party — Streamlined Real HK MTR Graph Engine
// Pure DOM-free state machine:
// - All 98 real HK MTR stations as playable graph nodes
// - Free forward/backward/interchange step-by-step routing
// - Roll 1-2 (Easy) / 3-4 (Medium) / 5-6 (Hard); Failed = stay in place
// - Zero coins/items/events/minigames
// - Detour-only persistent Stars: count = max(1, players.length - 1), respawn only when collected
// - 3-Metric Scoring: Stations Stepped + Stars Collected + Arrival Order
(function (root) {
  function getExerciseData() { return root.PT_GAME_DATA || {}; }
  function getMtrData() { return root.MTR_DATA || {}; }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function mapRollToIntensity(roll) {
    if (roll <= 2) return 1; // 1-2: 簡單
    if (roll <= 4) return 2; // 3-4: 中等
    return 3;                // 5-6: 困難
  }

  function getFilteredPool(difficulty, intensity, enabledProps) {
    const G = getExerciseData();
    const all = G.EXERCISES || [];
    const propSet = new Set(enabledProps && enabledProps.length ? enabledProps : ['none']);
    propSet.add('none');

    let candidates = all.filter((e) =>
      e.difficulty === difficulty &&
      e.intensity === intensity &&
      propSet.has(e.prop || 'none')
    );
    if (!candidates.length) {
      candidates = all.filter((e) => e.difficulty === difficulty && propSet.has(e.prop || 'none'));
    }
    if (!candidates.length) {
      candidates = all.filter((e) => e.difficulty === difficulty);
    }
    return candidates;
  }

  function drawExerciseForPlayer(state, player, intensity) {
    const tier = intensity || 1;
    const enabledProps = state.config.enabledProps || ['none'];
    const hasClinicProps = enabledProps.some((p) => p !== 'none');

    if (!player.moveBags) player.moveBags = { 1: [], 2: [], 3: [] };
    let bag = player.moveBags[tier] || [];
    if (!bag.length) {
      const pool = getFilteredPool(player.difficulty, tier, enabledProps);
      bag = shuffle(pool.map((e) => e.id));
      player.moveBags[tier] = bag;
    }

    const G = getExerciseData();
    const byId = {};
    (G.EXERCISES || []).forEach((e) => { byId[e.id] = e; });

    let bestIdx = 0;
    let bestScore = -999;
    const recentIds = player.recentExerciseIds || [];
    const lastPosture = player.lastPosture || null;
    const lastDomain = player.lastDomain || null;
    const lastWasProp = !!player.lastWasProp;

    for (let i = 0; i < bag.length; i++) {
      const ex = byId[bag[i]];
      if (!ex) continue;
      let score = Math.random() * 2;
      if (!recentIds.includes(ex.id)) score += 10;
      if (ex.posture !== lastPosture) score += 6;
      if (ex.domain !== lastDomain) score += 4;
      if (hasClinicProps && ((ex.prop || 'none') !== 'none') !== lastWasProp) score += 3;
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }

    const chosenId = bag.splice(bestIdx, 1)[0];
    const rawEx = byId[chosenId] || getFilteredPool(player.difficulty, tier, enabledProps)[0];

    player.recentExerciseIds = [rawEx.id].concat(recentIds).slice(0, 6);
    player.lastPosture = rawEx.posture;
    player.lastDomain = rawEx.domain;
    player.lastWasProp = (rawEx.prop || 'none') !== 'none';

    return G.getScaledExercise ? G.getScaledExercise(rawEx, tier) : { ...rawEx };
  }

  // Requirement #6, #7, #8: Spawn a Detour Star strictly OFF active players' shortest paths
  function spawnDetourStar(state) {
    const M = getMtrData();
    const activePlayers = state.players.filter((p) => !p.arrived);
    const checkPlayers = activePlayers.length ? activePlayers : state.players;

    const forbidden = new Set(state.starStationIds || []);
    state.players.forEach((p) => {
      forbidden.add(p.stationId);
      forbidden.add(p.goalStationId);
    });

    const candidates = [];
    M.STATIONS.forEach((s) => {
      if (forbidden.has(s.id)) return;

      let onAnyShortest = false;
      let minDetour = 999;
      let minDistFromPlayer = 999;
      let maxDetour = 0;

      for (let i = 0; i < checkPlayers.length; i++) {
        const p = checkPlayers[i];
        const extra = M.getDetourExtra(p.stationId, p.goalStationId, s.id);
        const distP = M.getDistance(p.stationId, s.id);
        if (extra <= 0) onAnyShortest = true;
        if (extra < minDetour) minDetour = extra;
        if (extra > maxDetour) maxDetour = extra;
        if (distP < minDistFromPlayer) minDistFromPlayer = distP;
      }

      // Avoid placing two stars right next to each other
      let minDistFromStar = 999;
      (state.starStationIds || []).forEach((sid) => {
        const ds = M.getDistance(sid, s.id);
        if (ds < minDistFromStar) minDistFromStar = ds;
      });

      candidates.push({
        id: s.id,
        onAnyShortest,
        minDetour,
        maxDetour,
        minDistFromPlayer,
        minDistFromStar
      });
    });

    if (!candidates.length) return null;

    // Tier 1 (Ideal): Strictly OFF every active player's shortest path (detour >= 2 hops), reachable within 2..8 hops, and not right on top of another star
    let pool = candidates.filter((c) =>
      !c.onAnyShortest &&
      c.minDetour >= 2 &&
      c.minDetour <= 8 &&
      c.minDistFromPlayer >= 2 &&
      c.minDistFromPlayer <= 9 &&
      c.minDistFromStar >= 3
    );

    // Tier 2: Strictly OFF shortest path (detour >= 2 hops), wider reachability
    if (!pool.length) {
      pool = candidates.filter((c) => !c.onAnyShortest && c.minDetour >= 2 && c.minDistFromPlayer >= 2 && c.minDistFromPlayer <= 13);
    }

    // Tier 3: Strictly OFF shortest path (detour >= 1 hop) anywhere
    if (!pool.length) {
      pool = candidates.filter((c) => !c.onAnyShortest && c.minDetour >= 1);
    }

    // Tier 4: Fallback any unoccupied non-goal station
    if (!pool.length) pool = candidates;

    // Score to prefer fun medium-detour stations (extra 2..5 hops, distance 3..6 hops)
    pool.sort((a, b) => {
      const scoreA = -Math.abs(a.minDetour - 3.5) * 2 - Math.abs(a.minDistFromPlayer - 4.5) + Math.random() * 2.5;
      const scoreB = -Math.abs(b.minDetour - 3.5) * 2 - Math.abs(b.minDistFromPlayer - 4.5) + Math.random() * 2.5;
      return scoreB - scoreA;
    });

    const chosen = pool[0].id;
    state.starStationIds.push(chosen);
    return chosen;
  }

  function ensureTargetStars(state) {
    const targetCount = Math.max(1, state.players.length - 1);
    let safety = 0;
    while (state.starStationIds.length < targetCount && safety++ < 10) {
      if (!spawnDetourStar(state)) break;
    }
  }

  function pushFeed(state, icon, zh, en) {
    state.eventFeed.unshift({ id: Date.now() + Math.random(), round: state.round, icon, zh, en });
    if (state.eventFeed.length > 40) state.eventFeed.length = 40;
  }

  function createGame(userConfig) {
    const M = getMtrData();
    const cfg = Object.assign({
      mode: 'vs', // 'vs' | 'coop'
      enabledProps: ['none', 'mat', 'ball', 'cones', 'stones'],
      players: [
        { name: '小明 P1', lineId: 'red', difficulty: 'L2', isAI: false, startStationId: 'poa', goalStationId: 'pre' },
        { name: '小晴 P2', lineId: 'blue', difficulty: 'L2', isAI: false, startStationId: 'chw', goalStationId: 'pre' }
      ]
    }, userConfig || {});

    const players = cfg.players.slice(0, 4).map((p, idx) => {
      const theme = M.LINE_BY_ID[p.lineId] || M.PLAYER_THEMES[idx % M.PLAYER_THEMES.length];
      const startId = (p.startStationId && M.STATION_BY_ID[p.startStationId]) ? p.startStationId : 'poa';
      let goalId = (p.goalStationId && M.STATION_BY_ID[p.goalStationId]) ? p.goalStationId : 'pre';
      if (goalId === startId) goalId = startId === 'pre' ? 'poa' : 'pre';
      const startSt = M.STATION_BY_ID[startId];

      return {
        id: `P${idx + 1}`,
        index: idx,
        name: p.name || `${theme.charNameZh} P${idx + 1}`,
        lineId: theme.id,
        color: theme.color,
        difficulty: p.difficulty || 'L2',
        isAI: !!p.isAI,
        startStationId: startId,
        goalStationId: goalId,
        initialDistance: M.getDistance(startId, goalId),
        stationId: startId,
        previousStationId: null,
        currentMtrLine: startSt.lines.length === 1 ? startSt.lines[0] : null,
        visitedPath: [startId],
        stationsStepped: 0, // Metric 1: stations stepped on from start to finish
        stars: 0,           // Metric 2: stars collected
        arrived: false,
        arrivalOrder: null, // Metric 3: 1, 2, 3, 4
        moveBags: { 1: [], 2: [], 3: [] },
        recentExerciseIds: [],
        lastPosture: null,
        lastDomain: null,
        lastWasProp: false,
        stats: {
          independent: 0,
          assisted: 0,
          failed: 0,
          bonus: 0
        }
      };
    });

    const targetStarCount = Math.max(1, players.length - 1);

    const state = {
      config: {
        ...cfg,
        targetStarCount
      },
      round: 1,
      currentPlayerIndex: 0,
      phase: 'await_roll', // 'await_roll' | 'await_exercise' | 'await_step_move' | 'turn_resolved' | 'game_over'
      players,
      starStationIds: [],
      arrivalList: [],
      teamStars: 0,
      pendingMove: null,
      stepsRemaining: 0,
      turnPath: [],
      lastHighlights: [],
      turnBanner: {
        zh: `輪到 ${players[0].name} 擲骰出發！`,
        en: `${players[0].name}'s turn! Roll the dice to start!`
      },
      sessionLog: [],
      eventFeed: [],
      scoreboard: []
    };

    ensureTargetStars(state);
    return state;
  }

  function getActivePlayer(state) {
    return state.players[state.currentPlayerIndex];
  }

  function logAttempt(state, player, exercise, outcome, bonusAchieved, rolled) {
    state.sessionLog.push({
      timestamp: Date.now(),
      round: state.round,
      playerId: player.id,
      playerName: player.name,
      difficulty: player.difficulty,
      rolled: rolled || 0,
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      exerciseNameEn: exercise.nameEn || exercise.name,
      posture: exercise.posture,
      domain: exercise.domain,
      prop: exercise.prop || 'none',
      type: exercise.type,
      outcome,
      bonusAchieved: !!bonusAchieved
    });

    if (outcome === 'independent') player.stats.independent += 1;
    else if (outcome === 'assisted') player.stats.assisted += 1;
    else player.stats.failed += 1;
    if (bonusAchieved && outcome !== 'failed') player.stats.bonus += 1;
  }

  function rollDice(state, forcedRoll) {
    if (state.phase !== 'await_roll') return { ok: false, reason: 'wrong_phase' };
    const player = getActivePlayer(state);
    if (player.arrived) return { ok: false, reason: 'already_arrived' };
    if (player.isAI) return resolveAITurn(state, forcedRoll);

    const rolled = (forcedRoll >= 1 && forcedRoll <= 6) ? forcedRoll : (1 + Math.floor(Math.random() * 6));
    const intensity = mapRollToIntensity(rolled);
    const exercise = drawExerciseForPlayer(state, player, intensity);

    state.pendingMove = {
      playerId: player.id,
      rolled,
      intensity,
      exercise
    };
    state.phase = 'await_exercise';
    return { ok: true, pending: state.pendingMove };
  }

  function swapPendingExercise(state) {
    if (state.phase !== 'await_exercise' || !state.pendingMove) return { ok: false };
    const player = getActivePlayer(state);
    state.pendingMove.exercise = drawExerciseForPlayer(state, player, state.pendingMove.intensity);
    return { ok: true, exercise: state.pendingMove.exercise };
  }

  function judgeExercise(state, outcome, bonusAchieved) {
    if (state.phase !== 'await_exercise' || !state.pendingMove) {
      return { ok: false, reason: 'wrong_phase' };
    }
    const M = getMtrData();
    const player = getActivePlayer(state);
    const pm = state.pendingMove;
    const isBonus = !!bonusAchieved && outcome !== 'failed';

    logAttempt(state, player, pm.exercise, outcome, isBonus, pm.rolled);
    state.pendingMove = null;
    state.lastHighlights = [];

    if (outcome === 'failed') {
      const curSt = M.STATION_BY_ID[player.stationId];
      state.stepsRemaining = 0;
      state.turnPath = [player.stationId];
      state.lastHighlights.push({
        icon: '💛',
        zh: `動作未完成，留在「${curSt.zh}」休息一下，下回合再出發！`,
        en: `Stay at ${curSt.en} this turn—great try, ready for next round!`
      });
      pushFeed(state, '💛', `${player.name}（${pm.exercise.name}）留在「${curSt.zh}」`, `${player.name} stayed at ${curSt.en}`);
      state.phase = 'turn_resolved';
      state.turnBanner = {
        zh: `${player.name} 留在「${curSt.zh}」，按「下一位出發」繼續！`,
        en: `${player.name} stays at ${curSt.en}. Tap Next Turn!`
      };
      return { ok: true, phase: 'turn_resolved' };
    }

    // Completed: child gets full rolled steps and freely chooses path (forward/backward/transfer)!
    state.stepsRemaining = pm.rolled;
    state.turnPath = [player.stationId];
    state.lastHighlights.push({
      icon: '✅',
      zh: `成功完成！可以自由選擇前行、後退或轉線走 ${pm.rolled} 站！`,
      en: `Completed! Choose your route for ${pm.rolled} stations!`
    });
    state.phase = 'await_step_move';
    state.turnBanner = {
      zh: `${player.name} 仲有 ${state.stepsRemaining} 步！請在地圖點選相鄰車站（可前行、後退或轉線）！`,
      en: `${player.name} has ${state.stepsRemaining} steps left! Tap an adjacent station (forward, back, or transfer)!`
    };
    return { ok: true, phase: 'await_step_move', stepsRemaining: state.stepsRemaining };
  }

  function getMoveOptions(state) {
    if (state.phase !== 'await_step_move' || state.stepsRemaining <= 0) return [];
    const M = getMtrData();
    const player = getActivePlayer(state);
    const curId = player.stationId;
    const curDistGoal = M.getDistance(curId, player.goalStationId);
    const nbrs = M.ADJ[curId] || [];

    return nbrs.map((edge) => {
      const st = M.STATION_BY_ID[edge.to];
      const nextDistGoal = M.getDistance(edge.to, player.goalStationId);
      const isBacktrack = edge.to === player.previousStationId;
      const isTransfer = Boolean(player.currentMtrLine && !edge.lines.includes(player.currentMtrLine));
      const hasStar = state.starStationIds.includes(edge.to);
      const isGoal = edge.to === player.goalStationId;

      let leadsToStar = false;
      for (let i = 0; i < state.starStationIds.length; i++) {
        const sid = state.starStationIds[i];
        if (M.getDistance(edge.to, sid) < M.getDistance(curId, sid)) {
          leadsToStar = true;
          break;
        }
      }

      const useLine = (player.currentMtrLine && edge.lines.includes(player.currentMtrLine)) ? player.currentMtrLine : edge.lines[0];
      const dep = M.getDepartureVector ? M.getDepartureVector(curId, edge.to, useLine) : { angle: 0 };
      return {
        stationId: edge.to,
        station: st,
        lineIds: edge.lines,
        lineId: useLine,
        angle: dep.angle,
        arrow: M.arrowForAngle ? M.arrowForAngle(dep.angle) : '➔',
        primaryLine: M.OFFICIAL_LINES[useLine] || M.OFFICIAL_LINES.twl,
        isBacktrack,
        isTransfer,
        isGoal,
        hasStar,
        leadsToGoal: nextDistGoal < curDistGoal,
        leadsToStar
      };
    });
  }

  function stepToStation(state, targetStationId) {
    if (state.phase !== 'await_step_move' || state.stepsRemaining <= 0) {
      return { ok: false, reason: 'wrong_phase' };
    }
    const M = getMtrData();
    const player = getActivePlayer(state);
    const edge = (M.ADJ[player.stationId] || []).find((e) => e.to === targetStationId);
    if (!edge) return { ok: false, reason: 'not_adjacent' };

    const fromSt = M.STATION_BY_ID[player.stationId];
    const toSt = M.STATION_BY_ID[targetStationId];
    const switchedLine = Boolean(player.currentMtrLine && !edge.lines.includes(player.currentMtrLine));

    player.previousStationId = player.stationId;
    player.stationId = targetStationId;
    if (edge.lines[0] === 'walk') {
      player.currentMtrLine = toSt.lines.length === 1 ? toSt.lines[0] : null;
    } else if (player.currentMtrLine && edge.lines.includes(player.currentMtrLine)) {
      // Staying on the same MTR line
    } else {
      player.currentMtrLine = edge.lines.length === 1 ? edge.lines[0] : (switchedLine ? edge.lines[0] : null);
    }

    player.stationsStepped += 1;
    player.visitedPath.push(targetStationId);
    state.turnPath.push(targetStationId);
    state.stepsRemaining -= 1;

    let forfeitedSteps = 0;
    if (switchedLine) {
      forfeitedSteps = state.stepsRemaining;
      state.stepsRemaining = 0;
      const targetLn = edge.lines[0] === 'walk'
        ? M.OFFICIAL_LINES.walk
        : M.OFFICIAL_LINES[player.currentMtrLine || edge.lines[0]];
      if (forfeitedSteps > 0) {
        state.lastHighlights.push({
          icon: '🔀',
          zh: `在「${fromSt.zh}」轉乘${targetLn ? targetLn.zh : '其他路綫'}前往「${toSt.zh}」（轉線已用完餘下 ${forfeitedSteps} 步，本回合結束）！`,
          en: `Transferred at ${fromSt.en} onto ${targetLn ? targetLn.en : 'new line'} → ${toSt.en} (transfer used all ${forfeitedSteps} remaining step(s))!`
        });
      } else {
        state.lastHighlights.push({
          icon: '🔀',
          zh: `在「${fromSt.zh}」轉乘${targetLn ? targetLn.zh : '其他路綫'}前往「${toSt.zh}」（剛好最後一步轉線成功）！`,
          en: `Transferred at ${fromSt.en} onto ${targetLn ? targetLn.en : 'new line'} → ${toSt.en} (timed on your final step)!`
        });
      }
    }

    let collectedStar = false;
    let newStarId = null;
    const starIdx = state.starStationIds.indexOf(targetStationId);
    if (starIdx !== -1) {
      state.starStationIds.splice(starIdx, 1);
      player.stars += 1;
      state.teamStars += 1;
      collectedStar = true;
      newStarId = spawnDetourStar(state);
      const newSt = newStarId ? M.STATION_BY_ID[newStarId] : null;
      state.lastHighlights.push({
        icon: '⭐',
        zh: `繞路成功！在「${toSt.zh}」收集到 1 顆星星！${newSt ? `新星星出現於「${newSt.zh}」！` : ''}`,
        en: `Detour Star collected at ${toSt.en}! ${newSt ? `New Star spawned at ${newSt.en}!` : ''}`
      });
      pushFeed(state, '⭐', `${player.name} 在「${toSt.zh}」收集星星 ⭐！`, `${player.name} collected a Star ⭐ at ${toSt.en}!`);
    }

    let arrivedNow = false;
    if (targetStationId === player.goalStationId) {
      player.arrived = true;
      state.arrivalList.push(player.id);
      player.arrivalOrder = state.arrivalList.length;
      state.stepsRemaining = 0;
      arrivedNow = true;
      state.lastHighlights.push({
        icon: '🏁',
        zh: `恭喜 ${player.name} 抵達終點「${toSt.zh}」（第 ${player.arrivalOrder} 名抵達）！`,
        en: `${player.name} reached destination ${toSt.en} (Arrival #${player.arrivalOrder})!`
      });
      pushFeed(state, '🏁', `${player.name} 抵達終點「${toSt.zh}」（第 ${player.arrivalOrder} 名 · ⭐${player.stars} · 👣${player.stationsStepped}站）`, `${player.name} reached ${toSt.en} (#${player.arrivalOrder})`);
    }

    if (state.stepsRemaining <= 0) {
      state.phase = 'turn_resolved';
      if (!arrivedNow && switchedLine) {
        pushFeed(state, '🔀', `${player.name} 轉線前往「${toSt.zh}」（用完本回合步數 · 累計 ${player.stationsStepped} 站）`, `${player.name} transferred to ${toSt.en} (turn ended · ${player.stationsStepped} stops)`);
      } else if (!arrivedNow) {
        pushFeed(state, '🚆', `${player.name} 抵達「${toSt.zh}」（累計 ${player.stationsStepped} 站 · ⭐${player.stars}）`, `${player.name} moved to ${toSt.en} (${player.stationsStepped} stops, ⭐${player.stars})`);
      }
      state.turnBanner = arrivedNow
        ? { zh: `🎉 ${player.name} 成功抵達終點「${toSt.zh}」！按「繼續」前進！`, en: `🎉 ${player.name} reached ${toSt.en}! Tap Continue!` }
        : (switchedLine
          ? { zh: `🔀 ${player.name} 已轉線到達「${toSt.zh}」（轉地鐵線會直接用完步數），按「下一位出發」繼續！`, en: `🔀 ${player.name} transferred to ${toSt.en} (transferring lines ends turn). Tap Next Turn!` }
          : { zh: `${player.name} 停在「${toSt.zh}」，按「下一位出發」繼續！`, en: `${player.name} stopped at ${toSt.en}. Tap Next Turn!` });
    } else {
      state.turnBanner = {
        zh: `${player.name} 到達「${toSt.zh}」，仲有 ${state.stepsRemaining} 步！揀下一個車站：`,
        en: `${player.name} at ${toSt.en} — ${state.stepsRemaining} steps left! Pick next station:`
      };
    }

    return { ok: true, collectedStar, newStarId, arrivedNow, transferred: switchedLine, forfeitedSteps, stepsRemaining: state.stepsRemaining };
  }

  // AI plays smoothly by stepping toward a nearby Detour Star (if <=3 hops away) or toward Destination
  function resolveAITurn(state, forcedRoll) {
    const M = getMtrData();
    const player = getActivePlayer(state);
    if (!player.isAI || state.phase !== 'await_roll') return { ok: false, reason: 'not_ai_turn' };

    const rolled = (forcedRoll >= 1 && forcedRoll <= 6) ? forcedRoll : (1 + Math.floor(Math.random() * 6));
    state.stepsRemaining = rolled;
    state.turnPath = [player.stationId];
    state.lastHighlights = [{
      icon: '🤖',
      zh: `${player.name} 擲出 ${rolled} 點，出發前進！`,
      en: `${player.name} rolled ${rolled} and departed!`
    }];
    state.phase = 'await_step_move';

    // Pick AI target: nearby Star if within 3 hops, else goalStationId
    while (state.stepsRemaining > 0 && state.phase === 'await_step_move') {
      let target = player.goalStationId;
      let bestStarDist = 4; // only detour if star is <= 3 hops away
      state.starStationIds.forEach((sid) => {
        const d = M.getDistance(player.stationId, sid);
        if (d < bestStarDist) { bestStarDist = d; target = sid; }
      });

      const opts = getMoveOptions(state);
      if (!opts.length) break;
      opts.sort((a, b) => {
        const da = M.getDistance(a.stationId, target);
        const db = M.getDistance(b.stationId, target);
        if (da !== db) return da - db;
        return (a.isBacktrack ? 1 : 0) - (b.isBacktrack ? 1 : 0);
      });
      stepToStation(state, opts[0].stationId);
    }

    return { ok: true, rolled };
  }

  function computeScoreboard(state) {
    const arrivalBonusTable = { 1: 10, 2: 7, 3: 5, 4: 3 };
    const rows = state.players.map((p) => {
      const arrivalBonus = p.arrivalOrder ? (arrivalBonusTable[p.arrivalOrder] || 2) : 0;
      const starPoints = p.stars * 5;
      const stepPoints = p.stationsStepped * 1;
      const totalScore = arrivalBonus + starPoints + stepPoints;
      return {
        playerId: p.id,
        name: p.name,
        lineId: p.lineId,
        difficulty: p.difficulty,
        startStationId: p.startStationId,
        goalStationId: p.goalStationId,
        stationsStepped: p.stationsStepped,
        stars: p.stars,
        arrivalOrder: p.arrivalOrder,
        arrived: p.arrived,
        arrivalBonus,
        starPoints,
        stepPoints,
        totalScore
      };
    });

    rows.sort((a, b) =>
      (b.totalScore - a.totalScore) ||
      (b.stars - a.stars) ||
      ((a.arrivalOrder || 99) - (b.arrivalOrder || 99)) ||
      (b.stationsStepped - a.stationsStepped)
    );
    return rows;
  }

  function finalizeGame(state) {
    state.phase = 'game_over';
    state.scoreboard = computeScoreboard(state);
    if (state.config.mode === 'coop') {
      const totalSteps = state.players.reduce((acc, p) => acc + p.stationsStepped, 0);
      const arrivedCount = state.players.filter((p) => p.arrived).length;
      state.turnBanner = {
        zh: `🎉 合作港鐵旅程完成！全隊共踏足 ${totalSteps} 站・收集 ${state.teamStars} 顆星星（${arrivedCount}/${state.players.length} 抵達終點）！`,
        en: `🎉 Team Journey Complete! ${totalSteps} stops · ${state.teamStars} Stars (${arrivedCount}/${state.players.length} arrived)!`
      };
    } else {
      const top = state.scoreboard[0];
      state.turnBanner = {
        zh: `🏆 港鐵大肌肉派對結算完成！冠軍：${top.name}（總分 ${top.totalScore}：👣${top.stationsStepped}站 + ⭐${top.stars}星 + 🏁第${top.arrivalOrder || '-'}名）！`,
        en: `🏆 Party Complete! Champion: ${top.name} (${top.totalScore} pts: 👣${top.stationsStepped} stops, ⭐${top.stars} Stars, 🏁#${top.arrivalOrder || '-'})!`
      };
    }
    return state;
  }

  function advanceTurn(state) {
    if (state.phase !== 'turn_resolved') return { ok: false, reason: 'wrong_phase' };

    // End game if all players have arrived at their destination!
    const allArrived = state.players.every((p) => p.arrived);
    if (allArrived) {
      finalizeGame(state);
      return { ok: true, phase: 'game_over' };
    }

    // Find next player who hasn't arrived yet
    let nextIdx = state.currentPlayerIndex;
    let wrapped = false;
    for (let i = 0; i < state.players.length; i++) {
      nextIdx = (nextIdx + 1) % state.players.length;
      if (nextIdx === 0) wrapped = true;
      if (!state.players[nextIdx].arrived) break;
    }

    if (wrapped) state.round += 1;
    state.currentPlayerIndex = nextIdx;
    state.phase = 'await_roll';
    state.turnPath = [];
    const nextPlayer = getActivePlayer(state);
    state.turnBanner = nextPlayer.isAI
      ? { zh: `準備好啦！按按鈕讓「${nextPlayer.name}」出發！`, en: `Ready! Tap to start ${nextPlayer.name}'s turn!` }
      : { zh: `第 ${state.round} 回合・輪到 ${nextPlayer.name} 擲骰子！`, en: `Round ${state.round} · ${nextPlayer.name}'s turn to roll!` };
    return { ok: true, phase: 'await_roll' };
  }

  function formatClinicalSummary(state) {
    const G = getExerciseData();
    const M = getMtrData();
    const board = state.scoreboard && state.scoreboard.length ? state.scoreboard : computeScoreboard(state);
    const lines = [];
    const dateStr = new Date().toISOString().slice(0, 10);

    lines.push(`=== 港鐵大肌肉派對 MTR Motor Party — 物理治療臨床紀錄 / Clinical Session Note ===`);
    lines.push(`日期 Date: ${dateStr} | 模式 Mode: ${state.config.mode === 'coop' ? '合作團隊 Cooperative' : '對戰派對 VS'} | 回合 Rounds: ${state.round}`);
    const propsText = (state.config.enabledProps || ['none']).map((k) => {
      const pr = G.PROPS && G.PROPS[k];
      return pr ? `${pr.label}(${pr.labelEn})` : k;
    }).join(', ');
    lines.push(`器材 Equipment: ${propsText}`);
    lines.push('');

    lines.push('--- 計分與路線結果 / Route & Score Breakdown ---');
    board.forEach((r, idx) => {
      const sSt = M.STATION_BY_ID[r.startStationId];
      const gSt = M.STATION_BY_ID[r.goalStationId];
      lines.push(`${idx + 1}. ${r.name} (${r.difficulty}) | 路線: ${sSt.zh}→${gSt.zh} | 踏足站數: ${r.stationsStepped} | 星星: ${r.stars} | 抵達順序: ${r.arrivalOrder ? '第' + r.arrivalOrder + '名' : '進行中'} | 總分: ${r.totalScore}`);
    });
    lines.push('');

    state.players.filter((p) => !p.isAI).forEach((p) => {
      const pLogs = state.sessionLog.filter((l) => l.playerId === p.id);
      const doneCount = pLogs.filter((l) => l.outcome !== 'failed').length;
      const fld = pLogs.filter((l) => l.outcome === 'failed').length;
      lines.push(`[${p.name}] 難度: ${p.difficulty} | 總任務: ${pLogs.length} (完成 ${doneCount} / 失敗 ${fld})`);
      pLogs.forEach((l, i) => {
        const tag = l.outcome === 'failed' ? '❌失敗' : '✅完成';
        const propObj = G.PROPS && G.PROPS[l.prop];
        const propTag = l.prop && l.prop !== 'none' && propObj ? ` [${propObj.label}]` : '';
        lines.push(`  ${i + 1}. R${l.round} (🎲${l.rolled}) [${l.exerciseId}] ${l.exerciseName} (${l.posture})${propTag} -> ${tag}`);
      });
      lines.push('');
    });

    return lines.join('\n');
  }

  root.MTR_ENGINE = {
    createGame,
    getActivePlayer,
    rollDice,
    swapPendingExercise,
    judgeExercise,
    getMoveOptions,
    stepToStation,
    resolveAITurn,
    advanceTurn,
    computeScoreboard,
    finalizeGame,
    formatClinicalSummary,
    spawnDetourStar,
    getFilteredPool
  };
})(typeof window !== 'undefined' ? window : globalThis);
