// 港鐵大肌肉派對 MTR Motor Party — Pure DOM-Free Game Engine & Tier-Matched Shuffle-Bag
// Fully testable in Node.js (supports VS 1P–4P + Cooperative Team Mode + Clinic Props Filter)
(function (root) {
  function getExerciseData() {
    return root.PT_GAME_DATA || {};
  }
  function getMtrData() {
    return root.MTR_DATA || {};
  }

  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function pickRandom(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function mapRollToIntensity(roll) {
    if (roll <= 2) return 1;
    if (roll <= 4) return 2;
    return 3;
  }

  function getFilteredPool(difficulty, intensity, enabledProps, postureOnly) {
    const G = getExerciseData();
    const all = G.EXERCISES || [];
    const propSet = new Set(enabledProps && enabledProps.length ? enabledProps : ['none']);
    propSet.add('none');

    let candidates = all.filter((e) =>
      e.difficulty === difficulty &&
      e.intensity === intensity &&
      propSet.has(e.prop || 'none') &&
      (!postureOnly || e.type === 'posture')
    );

    if (!candidates.length && postureOnly) {
      candidates = all.filter((e) =>
        e.difficulty === difficulty &&
        propSet.has(e.prop || 'none') &&
        e.type === 'posture'
      );
    }
    if (!candidates.length) {
      candidates = all.filter((e) => e.difficulty === difficulty && propSet.has(e.prop || 'none'));
    }
    if (!candidates.length) {
      candidates = all.filter((e) => e.difficulty === difficulty);
    }
    return candidates;
  }

  function drawExerciseForPlayer(state, player, intensity, opts) {
    const postureOnly = !!(opts && opts.postureOnly);
    const bagKey = postureOnly ? 'postureBags' : 'moveBags';
    const tier = intensity || 1;
    const enabledProps = state.config.enabledProps || ['none'];
    const hasClinicProps = enabledProps.some((p) => p !== 'none');

    if (!player[bagKey]) player[bagKey] = { 1: [], 2: [], 3: [] };
    let bag = player[bagKey][tier] || [];

    if (!bag.length) {
      const pool = getFilteredPool(player.difficulty, tier, enabledProps, postureOnly);
      bag = shuffle(pool.map((e) => e.id));
      player[bagKey][tier] = bag;
    }

    const G = getExerciseData();
    const byId = {};
    (G.EXERCISES || []).forEach((e) => { byId[e.id] = e; });

    // Score candidates to maximize posture & domain variety and blend clinic props naturally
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
      // Gently encourage mixing clinic props with prop-free tasks when props are enabled
      if (hasClinicProps) {
        const isProp = (ex.prop || 'none') !== 'none';
        if (isProp !== lastWasProp) score += 3;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const chosenId = bag.splice(bestIdx, 1)[0];
    const rawEx = byId[chosenId] || getFilteredPool(player.difficulty, tier, enabledProps, postureOnly)[0];

    player.recentExerciseIds = [rawEx.id].concat(recentIds).slice(0, 6);
    player.lastPosture = rawEx.posture;
    player.lastDomain = rawEx.domain;
    player.lastWasProp = (rawEx.prop || 'none') !== 'none';

    return G.getScaledExercise ? G.getScaledExercise(rawEx, tier) : { ...rawEx };
  }

  function pickNextStarStation(currentId, occupiedIds) {
    const M = getMtrData();
    const candidates = (M.STAR_CANDIDATES || [2, 5, 12, 17, 23, 26]).filter((id) => id !== currentId);
    const unoccupied = candidates.filter((id) => !(occupiedIds || []).includes(id));
    return pickRandom(unoccupied.length ? unoccupied : candidates) || 5;
  }

  function createGame(userConfig) {
    const M = getMtrData();
    const cfg = Object.assign({
      mode: 'vs',              // 'vs' | 'coop'
      winPreset: 'short',      // 'short' (5r) | 'standard' (8r) | 'race' (3 stars / full lap)
      moveInput: 'dice',       // 'dice' | 'tickets'
      starCost: 8,             // 8 coins (standard) | 0 (free preschool mode)
      minigameFreq: 1,         // 1 = every round, 2 = every 2 rounds, 0 = off
      enabledProps: ['none', 'mat', 'ball', 'cones', 'stones'],
      players: [
        { name: '小明 (P1)', lineId: 'red', difficulty: 'L2', isAI: false },
        { name: '港鐵車長 AI', lineId: 'blue', difficulty: 'L2', isAI: true }
      ]
    }, userConfig || {});

    const maxRounds = cfg.winPreset === 'standard' ? 8 : (cfg.winPreset === 'short' ? 5 : 12);
    const coopStarGoal = cfg.winPreset === 'standard' ? 8 : 5;
    const raceStarGoal = 3;

    const players = cfg.players.slice(0, 4).map((p, idx) => {
      const line = M.LINE_BY_ID[p.lineId] || M.LINES[idx % M.LINES.length];
      return {
        id: `P${idx + 1}`,
        index: idx,
        name: p.name || `${line.shortZh} P${idx + 1}`,
        lineId: line.id,
        color: line.color,
        difficulty: p.difficulty || 'L2',
        isAI: !!p.isAI,
        stationId: line.startStation,
        inDepot: false,
        stepsOnLoop: 0,
        lapsCompleted: 0,
        coins: cfg.mode === 'coop' ? 0 : 4, // Start with 4 friendly Octopus Coins
        stars: 0,
        items: [],
        activeItem: null,
        moveBags: { 1: [], 2: [], 3: [] },
        postureBags: { 1: [], 2: [], 3: [] },
        recentExerciseIds: [],
        lastPosture: null,
        lastDomain: null,
        lastWasProp: false,
        stats: {
          independent: 0,
          assisted: 0,
          failed: 0,
          bonus: 0,
          balanceCount: 0,
          lowerCount: 0,
          minigameBest: 0,
          shortcutsTaken: 0
        }
      };
    });

    const occupied = players.map((p) => p.stationId);
    const initialStar = pickNextStarStation(-1, occupied);

    const state = {
      config: {
        ...cfg,
        maxRounds,
        coopStarGoal,
        raceStarGoal
      },
      round: 1,
      currentPlayerIndex: 0,
      phase: 'await_roll', // 'await_roll' | 'await_exercise' | 'await_star_claim' | 'await_signal_recovery' | 'turn_resolved' | 'await_minigame' | 'game_over'
      players,
      starStationId: initialStar,
      teamCoins: cfg.mode === 'coop' ? 6 : 0,
      teamStars: 0,
      rainbowMeter: 0, // 0..100 in Coop Mode
      pendingMove: null,
      pendingStar: null,
      pendingSignal: null,
      pendingMinigame: null,
      usedMinigameIds: [],
      lastEvent: null,
      lastPath: [],
      turnBanner: {
        zh: `輪到 ${players[0].name} 出發！擲骰子開動港鐵列車吧！`,
        en: `${players[0].name}'s turn! Roll the MTR Dice to depart!`
      },
      sessionLog: [],
      eventFeed: [],
      bonusStarsAwarded: [],
      winners: [],
      coopVictory: false
    };

    return state;
  }

  function getActivePlayer(state) {
    return state.players[state.currentPlayerIndex];
  }

  function addCoins(state, player, delta) {
    if (state.config.mode === 'coop') {
      state.teamCoins = Math.max(0, state.teamCoins + delta);
      return state.teamCoins;
    }
    player.coins = Math.max(0, player.coins + delta);
    return player.coins;
  }

  function getSpendableCoins(state, player) {
    return state.config.mode === 'coop' ? state.teamCoins : player.coins;
  }

  function addStars(state, player, delta) {
    player.stars += delta;
    if (state.config.mode === 'coop') {
      state.teamStars += delta;
    }
  }

  function pushFeed(state, icon, zh, en) {
    state.eventFeed.unshift({ id: Date.now() + Math.random(), round: state.round, icon, zh, en });
    if (state.eventFeed.length > 30) state.eventFeed.length = 30;
  }

  function useItem(state, itemId) {
    if (state.phase !== 'await_roll') return { ok: false, reason: 'wrong_phase' };
    const player = getActivePlayer(state);
    if (player.isAI) return { ok: false, reason: 'ai_player' };
    const idx = player.items.indexOf(itemId);
    if (idx === -1) return { ok: false, reason: 'no_item' };
    if (itemId === 'safe_shield' || itemId === 'star_discount') {
      return { ok: false, reason: 'passive_item' };
    }
    if (player.activeItem) return { ok: false, reason: 'already_active' };

    player.items.splice(idx, 1);
    player.activeItem = itemId;
    const item = getMtrData().ITEM_BY_ID[itemId];
    pushFeed(state, item.icon, `${player.name} 使用了「${item.nameZh}」！`, `${player.name} used ${item.nameEn}!`);
    return { ok: true, item };
  }

  function computeJudgePreview(state, rolled, bonusSteps, activeItem) {
    const total = rolled + bonusSteps;
    const mult = activeItem === 'double_coins' ? 2 : 1;
    const assistedSteps = total <= 2 ? total : Math.max(1, total - 1);
    const sixBonus = rolled === 6 ? 3 : 0;
    return {
      independent: {
        steps: total,
        coins: (3 + sixBonus) * mult,
        bonusExtraCoins: 3 * mult
      },
      assisted: {
        steps: assistedSteps,
        coins: (2 + sixBonus) * mult,
        bonusExtraCoins: 3 * mult
      },
      failed: {
        steps: 0,
        coins: 1,
        bonusExtraCoins: 0
      }
    };
  }

  function startMoveWithRoll(state, rolled, ticketId) {
    const player = getActivePlayer(state);
    const bonusSteps = player.activeItem === 'express_boost' ? 2 : 0;
    const totalRoll = rolled + bonusSteps;
    const intensity = mapRollToIntensity(rolled);
    const exercise = drawExerciseForPlayer(state, player, intensity, { postureOnly: false });
    const preview = computeJudgePreview(state, rolled, bonusSteps, player.activeItem);

    state.pendingMove = {
      playerId: player.id,
      rolled,
      bonusSteps,
      totalRoll,
      ticketId: ticketId || null,
      intensity,
      isSixBonus: rolled === 6,
      activeItem: player.activeItem,
      exercise,
      preview
    };
    state.phase = 'await_exercise';
    return state.pendingMove;
  }

  function rollMove(state, forcedRoll) {
    if (state.phase !== 'await_roll') return { ok: false, reason: 'wrong_phase' };
    const player = getActivePlayer(state);
    if (player.isAI) return resolveAITurn(state);
    const rolled = (forcedRoll >= 1 && forcedRoll <= 6) ? forcedRoll : (1 + Math.floor(Math.random() * 6));
    const pending = startMoveWithRoll(state, rolled, null);
    return { ok: true, pending };
  }

  function chooseTicket(state, ticketId) {
    if (state.phase !== 'await_roll') return { ok: false, reason: 'wrong_phase' };
    const player = getActivePlayer(state);
    if (player.isAI) return resolveAITurn(state);
    const M = getMtrData();
    const ticket = (M.TICKETS || []).find((t) => t.id === ticketId) || M.TICKETS[0];
    const rolled = ticket.min + Math.floor(Math.random() * (ticket.max - ticket.min + 1));
    const pending = startMoveWithRoll(state, rolled, ticket.id);
    return { ok: true, pending };
  }

  // Reroll exercise if therapist wants another task at the same intensity (e.g. child preference)
  function swapPendingExercise(state) {
    if (state.phase === 'await_exercise' && state.pendingMove) {
      const player = getActivePlayer(state);
      state.pendingMove.exercise = drawExerciseForPlayer(state, player, state.pendingMove.intensity, { postureOnly: false });
      return { ok: true, exercise: state.pendingMove.exercise };
    }
    if (state.phase === 'await_signal_recovery' && state.pendingSignal) {
      const player = getActivePlayer(state);
      state.pendingSignal.exercise = drawExerciseForPlayer(state, player, 1, { postureOnly: true });
      return { ok: true, exercise: state.pendingSignal.exercise };
    }
    return { ok: false };
  }

  function logAttempt(state, player, exercise, outcome, bonusAchieved, context) {
    const entry = {
      timestamp: Date.now(),
      round: state.round,
      playerId: player.id,
      playerName: player.name,
      difficulty: player.difficulty,
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      exerciseNameEn: exercise.nameEn || exercise.name,
      posture: exercise.posture,
      domain: exercise.domain,
      prop: exercise.prop || 'none',
      type: exercise.type,
      outcome, // 'independent' | 'assisted' | 'failed'
      bonusAchieved: !!bonusAchieved,
      context: context || 'move'
    };
    state.sessionLog.push(entry);

    if (outcome === 'independent') player.stats.independent += 1;
    else if (outcome === 'assisted') player.stats.assisted += 1;
    else player.stats.failed += 1;

    if (bonusAchieved && outcome !== 'failed') player.stats.bonus += 1;
    if (outcome !== 'failed') {
      if (exercise.domain === 'balance') player.stats.balanceCount += 1;
      if (exercise.domain === 'lower') player.stats.lowerCount += 1;
    }
  }

  function stepTrainForward(state, player, steps) {
    const M = getMtrData();
    const totalStations = M.STATIONS.length; // 28
    const path = [player.stationId];
    let passedStar = false;
    let completedLap = false;

    if (steps > 0) {
      player.inDepot = false;
    }

    for (let s = 0; s < steps; s++) {
      player.stationId = (player.stationId + 1) % totalStations;
      player.stepsOnLoop += 1;
      path.push(player.stationId);
      if (player.stationId === state.starStationId) {
        passedStar = true;
      }
      if (player.stepsOnLoop >= totalStations) {
        player.stepsOnLoop -= totalStations;
        player.lapsCompleted += 1;
        completedLap = true;
      }
    }

    return { path, passedStar, completedLap };
  }

  function resolveLandingEffects(state, player, outcome, bonusAchieved, moveReport) {
    const M = getMtrData();
    const station = M.STATIONS[player.stationId];
    const line = M.LINE_BY_ID[player.lineId];

    // 1. Check Encounter with Other Trains (M5 Non-Punitive)
    const othersHere = state.players.filter((p) => p.id !== player.id && !p.inDepot && p.stationId === player.stationId);
    if (othersHere.length > 0 && moveReport.stepsMoved > 0) {
      addCoins(state, player, 3);
      if (state.config.mode === 'coop') {
        moveReport.highlights.push({
          icon: '🙌',
          zh: `與隊友在「${station.zh}」拍手加油！全隊 +3 金幣！`,
          en: `Team High-Five at ${station.en}! +3 Team Coins!`
        });
      } else {
        moveReport.highlights.push({
          icon: '🤝',
          zh: `在「${station.zh}」友善超車！獲得 +3 八達通金幣！`,
          en: `Friendly Platform Pass at ${station.en}! +3 Octopus Coins!`
        });
      }
    }

    // 2. Aeroplane Chess Same-Color Jump & Cross-Harbour Shortcut (M4)
    const canSpecialJump = !player.isAI
      ? (outcome === 'independent' || (outcome === 'assisted' && bonusAchieved))
      : (Math.random() < 0.65);

    if (moveReport.stepsMoved > 0 && station.lineId === player.lineId && canSpecialJump) {
      if (station.type === 'shortcut' && station.shortcutLine === player.lineId) {
        const dest = M.STATIONS[station.shortcutTo];
        const jumpDist = (station.shortcutTo - player.stationId + M.STATIONS.length) % M.STATIONS.length;
        player.stationId = station.shortcutTo;
        player.stepsOnLoop += jumpDist;
        if (player.stepsOnLoop >= M.STATIONS.length) {
          player.stepsOnLoop -= M.STATIONS.length;
          player.lapsCompleted += 1;
          addStars(state, player, 1);
          addCoins(state, player, 5);
          moveReport.highlights.push({
            icon: '🏆',
            zh: '完成港鐵環線一圈！獲得 +1 星星 ⭐ & +5 金幣！',
            en: 'Full MTR Lap Bonus! +1 Star ⭐ & +5 Coins!'
          });
        }
        player.stats.shortcutsTaken += 1;
        moveReport.path.push(dest.id);
        moveReport.didShortcut = true;
        moveReport.highlights.push({
          icon: '✈️',
          zh: `過海特快飛越！「${station.zh}」直達「${dest.zh}」！`,
          en: `Cross-Harbour Express! Zoomed from ${station.en} to ${dest.en}!`
        });
        if (dest.id === state.starStationId) moveReport.passedStar = true;
      } else {
        // Classic Aeroplane Chess +4 Same-Color Jump!
        const hopRes = stepTrainForward(state, player, 4);
        moveReport.path = moveReport.path.concat(hopRes.path.slice(1));
        moveReport.didColorJump = true;
        if (hopRes.passedStar) moveReport.passedStar = true;
        if (hopRes.completedLap) {
          addStars(state, player, 1);
          addCoins(state, player, 5);
          moveReport.highlights.push({
            icon: '🏆',
            zh: '完成港鐵環線一圈！獲得 +1 星星 ⭐ & +5 金幣！',
            en: 'Full MTR Lap Bonus! +1 Star ⭐ & +5 Coins!'
          });
        }
        const newSt = M.STATIONS[player.stationId];
        moveReport.highlights.push({
          icon: '🚀',
          zh: `飛行棋同色跳站（${line.shortZh}）！特快跳 +4 站到「${newSt.zh}」！`,
          en: `Same-Color Express Jump (+4) to ${newSt.en}!`
        });
      }
    }

    // 3. Evaluate final station space type (M6)
    const finalStation = M.STATIONS[player.stationId];
    let triggerSignalRecovery = false;

    if (moveReport.stepsMoved > 0) {
      if (finalStation.type === 'item') {
        if (player.items.length < 3) {
          const item = pickRandom(M.ITEMS);
          player.items.push(item.id);
          moveReport.highlights.push({
            icon: item.icon,
            zh: `售票機驚喜！獲得道具「${item.nameZh}」！`,
            en: `MTR Item Shop! Received ${item.nameEn}!`
          });
        } else {
          addCoins(state, player, 2);
          moveReport.highlights.push({
            icon: '🪙',
            zh: '道具袋滿啦，換成 +2 八達通金幣！',
            en: 'Item pouch full! Converted to +2 Octopus Coins!'
          });
        }
      } else if (finalStation.type === 'happening') {
        const ev = pickRandom(M.HAPPENINGS);
        moveReport.happening = ev;
        if (ev.effect === 'coins_4') {
          addCoins(state, player, 4);
        } else if (ev.effect === 'coins_3') {
          addCoins(state, player, 3);
        } else if (ev.effect === 'all_coins_2') {
          if (state.config.mode === 'coop') {
            addCoins(state, player, 4);
          } else {
            state.players.forEach((p) => addCoins(state, p, 2));
          }
        } else if (ev.effect === 'free_item') {
          if (player.items.length < 3) {
            const it = pickRandom(M.ITEMS);
            player.items.push(it.id);
          } else {
            addCoins(state, player, 3);
          }
        } else if (ev.effect === 'forward_2') {
          const glide = stepTrainForward(state, player, 2);
          moveReport.path = moveReport.path.concat(glide.path.slice(1));
          if (glide.passedStar) moveReport.passedStar = true;
          if (glide.completedLap) {
            addStars(state, player, 1);
            addCoins(state, player, 5);
          }
        } else if (ev.effect === 'relocate_star') {
          addCoins(state, player, 2);
          state.starStationId = pickNextStarStation(state.starStationId, state.players.map((p) => p.stationId));
        }
        moveReport.highlights.push({
          icon: ev.icon,
          zh: `港鐵奇遇：${ev.titleZh}（${ev.descZh}）`,
          en: `MTR Event: ${ev.titleEn} (${ev.descEn})`
        });
      } else if (finalStation.type === 'signal') {
        const shieldIdx = player.items.indexOf('safe_shield');
        if (shieldIdx !== -1) {
          player.items.splice(shieldIdx, 1);
          addCoins(state, player, 2);
          moveReport.highlights.push({
            icon: '🛡️',
            zh: '「港鐵安全盾」自動啟動！順利通過訊號檢查並獲 +2 金幣！',
            en: 'MTR Safety Shield activated! Cleared Signal Check +2 Coins!'
          });
        } else if (player.isAI) {
          moveReport.highlights.push({
            icon: '🛠️',
            zh: `電腦列車在「${finalStation.zh}」完成訊號平衡檢查！`,
            en: `AI Train completed Signal Check at ${finalStation.en}!`
          });
        } else {
          triggerSignalRecovery = true;
        }
      }
    }

    // 4. Star Interchange Check (Mario Party Star!)
    const starDiscountIdx = player.items.indexOf('star_discount');
    const baseCost = state.config.starCost;
    const effectiveCost = baseCost === 0 ? 0 : (starDiscountIdx !== -1 ? Math.floor(baseCost / 2) : baseCost);
    const canAffordStar = getSpendableCoins(state, player) >= effectiveCost;

    state.lastPath = moveReport.path;
    state.lastEvent = moveReport;

    if (moveReport.passedStar && canAffordStar) {
      if (player.isAI) {
        if (starDiscountIdx !== -1 && baseCost > 0) player.items.splice(starDiscountIdx, 1);
        addCoins(state, player, -effectiveCost);
        addStars(state, player, 1);
        const starSt = M.STATIONS[state.starStationId];
        state.starStationId = pickNextStarStation(state.starStationId, state.players.map((p) => p.stationId));
        moveReport.highlights.push({
          icon: '⭐',
          zh: `${player.name} 在「${starSt.zh}」奪得 1 顆港鐵星星！`,
          en: `${player.name} claimed 1 MTR Star at ${starSt.en}!`
        });
      } else {
        state.pendingStar = {
          playerId: player.id,
          stationId: state.starStationId,
          cost: effectiveCost,
          usesDiscount: starDiscountIdx !== -1 && baseCost > 0,
          followUpSignal: triggerSignalRecovery
        };
        state.phase = 'await_star_claim';
        return moveReport;
      }
    } else if (moveReport.passedStar && !canAffordStar) {
      moveReport.highlights.push({
        icon: '⭐',
        zh: `經過星星站！需要 ${effectiveCost} 金幣才能領取星星，再加油儲金幣！`,
        en: `Passed Star Station! Need ${effectiveCost} Coins to claim—keep going!`
      });
    }

    if (triggerSignalRecovery) {
      const recoveryEx = drawExerciseForPlayer(state, player, 1, { postureOnly: true });
      state.pendingSignal = {
        playerId: player.id,
        stationId: finalStation.id,
        exercise: recoveryEx
      };
      state.phase = 'await_signal_recovery';
      return moveReport;
    }

    state.phase = 'turn_resolved';
    const destSt = M.STATIONS[player.stationId];
    state.turnBanner = {
      zh: `${player.name} 到達「${destSt.zh}」！按「下一位出發」繼續。`,
      en: `${player.name} arrived at ${destSt.en}! Tap Next Turn when ready.`
    };
    return moveReport;
  }

  function judgeMoveExercise(state, outcome, bonusAchieved) {
    if (state.phase !== 'await_exercise' || !state.pendingMove) {
      return { ok: false, reason: 'wrong_phase' };
    }
    const M = getMtrData();
    const player = getActivePlayer(state);
    const pm = state.pendingMove;
    const isBonus = !!bonusAchieved && outcome !== 'failed';

    logAttempt(state, player, pm.exercise, outcome, isBonus, 'move');

    const prev = pm.preview[outcome] || pm.preview.failed;
    const stepsMoved = prev.steps;
    const coinsEarned = prev.coins + (isBonus ? prev.bonusExtraCoins : 0);

    player.activeItem = null;
    addCoins(state, player, coinsEarned);

    const moveReport = {
      playerId: player.id,
      playerName: player.name,
      outcome,
      bonusAchieved: isBonus,
      rolled: pm.rolled,
      stepsMoved,
      coinsEarned,
      path: [player.stationId],
      passedStar: false,
      didColorJump: false,
      didShortcut: false,
      highlights: []
    };

    if (outcome === 'independent') {
      moveReport.highlights.push({
        icon: '⭐',
        zh: `獨立完成！列車前進 ${stepsMoved} 站，獲得 +${coinsEarned} 金幣！`,
        en: `Independent! Train moves ${stepsMoved} stations & +${coinsEarned} Coins!`
      });
    } else if (outcome === 'assisted') {
      moveReport.highlights.push({
        icon: '🤝',
        zh: `協助完成！列車前進 ${stepsMoved} 站，獲得 +${coinsEarned} 金幣！`,
        en: `Assisted! Train moves ${stepsMoved} stations & +${coinsEarned} Coins!`
      });
    } else {
      moveReport.highlights.push({
        icon: '💛',
        zh: '休息一下再試！獲得 +1 努力金幣！',
        en: 'Good try! +1 Effort Coin—ready for next turn!'
      });
    }

    if (pm.isSixBonus && outcome !== 'failed') {
      moveReport.highlights.push({
        icon: '🎲',
        zh: '擲出幸運 6 點！額外獲得 +3 八達通金幣！',
        en: 'Lucky 6 Roll! Extra +3 Octopus Coins!'
      });
    }

    if (stepsMoved > 0) {
      const stepRes = stepTrainForward(state, player, stepsMoved);
      moveReport.path = stepRes.path;
      moveReport.passedStar = stepRes.passedStar;
      if (stepRes.completedLap) {
        addStars(state, player, 1);
        addCoins(state, player, 5);
        moveReport.highlights.push({
          icon: '🏆',
          zh: '完成港鐵環線一圈！獲得 +1 星星 ⭐ & +5 金幣！',
          en: 'Full MTR Lap Bonus! +1 Star ⭐ & +5 Coins!'
        });
      }
    }

    state.pendingMove = null;
    resolveLandingEffects(state, player, outcome, isBonus, moveReport);

    const finalSt = M.STATIONS[player.stationId];
    pushFeed(
      state,
      outcome === 'independent' ? '⭐' : (outcome === 'assisted' ? '🤝' : '💛'),
      `${player.name}（${pm.exercise.name}）→ ${finalSt.zh}（+${coinsEarned} 幣）`,
      `${player.name} (${pm.exercise.nameEn || pm.exercise.name}) → ${finalSt.en} (+${coinsEarned} Coins)`
    );

    return { ok: true, report: moveReport };
  }

  function resolveStarClaim(state, claim) {
    if (state.phase !== 'await_star_claim' || !state.pendingStar) {
      return { ok: false, reason: 'wrong_phase' };
    }
    const M = getMtrData();
    const player = getActivePlayer(state);
    const ps = state.pendingStar;
    const starSt = M.STATIONS[ps.stationId];

    if (claim && getSpendableCoins(state, player) >= ps.cost) {
      if (ps.usesDiscount) {
        const idx = player.items.indexOf('star_discount');
        if (idx !== -1) player.items.splice(idx, 1);
      }
      addCoins(state, player, -ps.cost);
      addStars(state, player, 1);
      state.starStationId = pickNextStarStation(state.starStationId, state.players.map((p) => p.stationId));
      const newStarSt = M.STATIONS[state.starStationId];
      if (state.lastEvent) {
        state.lastEvent.highlights.push({
          icon: '⭐',
          zh: `太棒了！在「${starSt.zh}」領取 1 顆港鐵星星！新星星站移至「${newStarSt.zh}」！`,
          en: `Awesome! Claimed 1 MTR Star at ${starSt.en}! Next Star moves to ${newStarSt.en}!`
        });
      }
      pushFeed(state, '⭐', `${player.name} 在「${starSt.zh}」領取了港鐵星星 ⭐！`, `${player.name} claimed an MTR Star ⭐ at ${starSt.en}!`);
    }

    const needSignal = ps.followUpSignal;
    state.pendingStar = null;

    if (needSignal) {
      const recoveryEx = drawExerciseForPlayer(state, player, 1, { postureOnly: true });
      state.pendingSignal = {
        playerId: player.id,
        stationId: player.stationId,
        exercise: recoveryEx
      };
      state.phase = 'await_signal_recovery';
      return { ok: true, nextPhase: 'await_signal_recovery' };
    }

    state.phase = 'turn_resolved';
    const destSt = M.STATIONS[player.stationId];
    state.turnBanner = {
      zh: `${player.name} 到達「${destSt.zh}」！按「下一位出發」繼續。`,
      en: `${player.name} arrived at ${destSt.en}! Tap Next Turn when ready.`
    };
    return { ok: true, nextPhase: 'turn_resolved' };
  }

  function judgeSignalRecovery(state, outcome) {
    if (state.phase !== 'await_signal_recovery' || !state.pendingSignal) {
      return { ok: false, reason: 'wrong_phase' };
    }
    const M = getMtrData();
    const player = getActivePlayer(state);
    const ps = state.pendingSignal;
    logAttempt(state, player, ps.exercise, outcome, false, 'signal');

    if (outcome === 'independent') {
      addCoins(state, player, 1);
      if (state.lastEvent) {
        state.lastEvent.highlights.push({
          icon: '🛠️',
          zh: '訊號修復成功（獨立完成）！守護全部金幣並獲 +1 獎賞金幣！',
          en: 'Signal Cleared (Independent)! Kept all Coins +1 Bonus Coin!'
        });
      }
    } else if (outcome === 'assisted') {
      if (state.lastEvent) {
        state.lastEvent.highlights.push({
          icon: '🛠️',
          zh: '訊號修復完成（協助完成）！成功守護全部八達通金幣！',
          en: 'Signal Cleared (Assisted)! All Octopus Coins protected!'
        });
      }
    } else {
      addCoins(state, player, -2);
      if (state.lastEvent) {
        state.lastEvent.highlights.push({
          icon: '🛠️',
          zh: '訊號小維修（-2 金幣），下次企穩就過關啦！',
          en: 'Minor signal delay (-2 Coins)—you will ace it next time!'
        });
      }
    }

    state.pendingSignal = null;
    state.phase = 'turn_resolved';
    const destSt = M.STATIONS[player.stationId];
    state.turnBanner = {
      zh: `${player.name} 完成訊號檢查！按「下一位出發」繼續。`,
      en: `${player.name} cleared Signal Check at ${destSt.en}! Tap Next Turn.`
    };
    return { ok: true };
  }

  function resolveAITurn(state) {
    const M = getMtrData();
    const player = getActivePlayer(state);
    if (!player.isAI || state.phase !== 'await_roll') return { ok: false, reason: 'not_ai_turn' };

    // AI may use an active boost item if available
    const usableIdx = player.items.findIndex((id) => id === 'express_boost' || id === 'double_coins');
    if (usableIdx !== -1 && Math.random() < 0.65) {
      player.activeItem = player.items.splice(usableIdx, 1)[0];
    }

    const rolled = 1 + Math.floor(Math.random() * 6);
    const bonusSteps = player.activeItem === 'express_boost' ? 2 : 0;
    const totalSteps = rolled + bonusSteps;
    const mult = player.activeItem === 'double_coins' ? 2 : 1;
    const coinsEarned = (2 + (rolled === 6 ? 3 : 0)) * mult;

    player.activeItem = null;
    addCoins(state, player, coinsEarned);

    const stepRes = stepTrainForward(state, player, totalSteps);
    const moveReport = {
      playerId: player.id,
      playerName: player.name,
      outcome: 'ai',
      bonusAchieved: false,
      rolled,
      stepsMoved: totalSteps,
      coinsEarned,
      path: stepRes.path,
      passedStar: stepRes.passedStar,
      didColorJump: false,
      didShortcut: false,
      highlights: [
        {
          icon: '🤖',
          zh: `${player.name} 擲出 ${rolled} 點，前進 ${totalSteps} 站（+${coinsEarned} 金幣）！`,
          en: `${player.name} rolled ${rolled} and moved ${totalSteps} stations (+${coinsEarned} Coins)!`
        }
      ]
    };

    if (stepRes.completedLap) {
      addStars(state, player, 1);
      addCoins(state, player, 5);
      moveReport.highlights.push({
        icon: '🏆',
        zh: `${player.name} 完成港鐵環線一圈！+1 星星 ⭐ & +5 金幣！`,
        en: `${player.name} completed an MTR Lap! +1 Star ⭐ & +5 Coins!`
      });
    }

    resolveLandingEffects(state, player, 'independent', false, moveReport);
    const destSt = M.STATIONS[player.stationId];
    pushFeed(state, '🤖', `${player.name} 前進 ${totalSteps} 站到達「${destSt.zh}」`, `${player.name} moved ${totalSteps} stations to ${destSt.en}`);
    return { ok: true, report: moveReport };
  }

  function checkGameOver(state, isEndOfRound) {
    if (state.config.mode === 'coop') {
      if (state.teamStars >= state.config.coopStarGoal) {
        state.coopVictory = true;
        return true;
      }
      if (isEndOfRound && state.round >= state.config.maxRounds) {
        state.coopVictory = state.teamStars >= Math.ceil(state.config.coopStarGoal * 0.7);
        return true;
      }
      return false;
    }

    // VS Mode
    if (state.config.winPreset === 'race') {
      const raceWinner = state.players.find((p) => p.stars >= state.config.raceStarGoal || p.lapsCompleted >= 1);
      if (raceWinner) return true;
    }
    if (isEndOfRound && state.round >= state.config.maxRounds) {
      return true;
    }
    return false;
  }

  function finalizeGame(state) {
    const M = getMtrData();
    state.phase = 'game_over';

    // Mario Party Bonus Stars Ceremony — celebrate every child's effort!
    const humans = state.players.filter((p) => !p.isAI);
    const pool = humans.length ? humans : state.players;
    const bonusAwards = [];

    if (pool.length) {
      const topIndep = pool.slice().sort((a, b) => b.stats.independent - a.stats.independent)[0];
      if (topIndep && topIndep.stats.independent > 0) {
        bonusAwards.push({ ...M.BONUS_STARS[2], playerId: topIndep.id, playerName: topIndep.name, metricZh: `${topIndep.stats.independent} 次獨立完成`, metricEn: `${topIndep.stats.independent} Independent` });
        if (state.config.mode === 'vs') topIndep.stars += 1;
      }
      const topBalance = pool.slice().sort((a, b) => b.stats.balanceCount - a.stats.balanceCount)[0];
      if (topBalance && topBalance.stats.balanceCount > 0) {
        bonusAwards.push({ ...M.BONUS_STARS[0], playerId: topBalance.id, playerName: topBalance.name, metricZh: `${topBalance.stats.balanceCount} 次平衡任務`, metricEn: `${topBalance.stats.balanceCount} Balance tasks` });
      }
      const topBonus = pool.slice().sort((a, b) => b.stats.bonus - a.stats.bonus)[0];
      if (topBonus && topBonus.stats.bonus > 0) {
        bonusAwards.push({ ...M.BONUS_STARS[3], playerId: topBonus.id, playerName: topBonus.name, metricZh: `${topBonus.stats.bonus} 次加碼成功`, metricEn: `${topBonus.stats.bonus} Bonus challenges` });
      }
      // Guarantee every human child who didn't get a star yet receives Super Conductor Star!
      pool.forEach((p) => {
        if (!bonusAwards.some((a) => a.playerId === p.id)) {
          bonusAwards.push({ ...M.BONUS_STARS[4], playerId: p.id, playerName: p.name, metricZh: '全程投入最棒小車長！', metricEn: 'Awesome MTR Junior Conductor!' });
        }
      });
    }

    state.bonusStarsAwarded = bonusAwards;

    if (state.config.mode === 'coop') {
      state.winners = state.players.map((p) => p.id);
      state.turnBanner = {
        zh: `🎉 合作大冒險完成！全隊共收集 ${state.teamStars} 顆港鐵星星！`,
        en: `🎉 Team Adventure Complete! ${state.teamStars} MTR Stars collected together!`
      };
    } else {
      const sorted = state.players.slice().sort((a, b) => (b.stars - a.stars) || (b.coins - a.coins));
      const best = sorted[0];
      state.winners = sorted.filter((p) => p.stars === best.stars && p.coins === best.coins).map((p) => p.id);
      const winNames = state.players.filter((p) => state.winners.includes(p.id)).map((p) => p.name).join(' & ');
      state.turnBanner = {
        zh: `🏆 派對大冠軍：${winNames}（${best.stars} ⭐・${best.coins} 🪙）！`,
        en: `🏆 Party Champion: ${winNames} (${best.stars} ⭐ · ${best.coins} 🪙)!`
      };
    }

    return state;
  }

  function pickMinigame(state) {
    const M = getMtrData();
    const enabled = new Set(state.config.enabledProps || ['none']);
    enabled.add('none');
    const eligible = (M.MINIGAMES || []).filter((mg) => enabled.has(mg.prop || 'none'));
    const unused = eligible.filter((mg) => !state.usedMinigameIds.includes(mg.id));
    const chosen = pickRandom(unused.length ? unused : eligible) || M.MINIGAMES[0];
    state.usedMinigameIds.push(chosen.id);
    if (state.usedMinigameIds.length >= eligible.length) state.usedMinigameIds = [chosen.id];
    return chosen;
  }

  function advanceTurn(state) {
    if (state.phase !== 'turn_resolved') return { ok: false, reason: 'wrong_phase' };

    const isLastInRound = state.currentPlayerIndex === state.players.length - 1;

    if (checkGameOver(state, isLastInRound)) {
      finalizeGame(state);
      return { ok: true, phase: 'game_over' };
    }

    if (isLastInRound) {
      const freq = state.config.minigameFreq;
      if (freq > 0 && state.round % freq === 0) {
        const mg = pickMinigame(state);
        state.pendingMinigame = {
          minigame: mg,
          ratings: {}
        };
        state.phase = 'await_minigame';
        state.turnBanner = {
          zh: `🎉 第 ${state.round} 回合大派對小遊戲：${mg.nameZh}！`,
          en: `🎉 Round ${state.round} Party Minigame: ${mg.nameEn}!`
        };
        return { ok: true, phase: 'await_minigame', minigame: mg };
      }

      state.round += 1;
      state.currentPlayerIndex = 0;
    } else {
      state.currentPlayerIndex += 1;
    }

    const nextPlayer = getActivePlayer(state);
    state.phase = 'await_roll';
    state.turnBanner = nextPlayer.isAI
      ? { zh: `準備好啦！按按鈕讓「${nextPlayer.name}」出發！`, en: `Ready! Tap to start ${nextPlayer.name}'s turn!` }
      : { zh: `輪到 ${nextPlayer.name} 出發！擲骰子開動列車！`, en: `${nextPlayer.name}'s turn! Roll to launch your MTR train!` };
    return { ok: true, phase: 'await_roll' };
  }

  function resolveMinigame(state, ratings) {
    if (state.phase !== 'await_minigame' || !state.pendingMinigame) {
      return { ok: false, reason: 'wrong_phase' };
    }
    const mg = state.pendingMinigame.minigame;
    const summaryPartsZh = [];
    const summaryPartsEn = [];

    state.players.forEach((p) => {
      if (p.isAI) {
        if (state.config.mode === 'vs') {
          const aiGain = 3;
          addCoins(state, p, aiGain);
        }
        return;
      }
      const outcome = (ratings && ratings[p.id]) || 'independent';
      const gain = outcome === 'independent' ? 5 : (outcome === 'assisted' ? 3 : 1);
      addCoins(state, p, gain);
      if (outcome === 'independent') p.stats.minigameBest += 1;
      logAttempt(state, p, {
        id: mg.id,
        name: `[小遊戲] ${mg.nameZh}`,
        nameEn: `[Minigame] ${mg.nameEn}`,
        posture: mg.posture,
        domain: mg.domain,
        prop: mg.prop || 'none',
        type: 'repeat'
      }, outcome, false, 'minigame');
      summaryPartsZh.push(`${p.name} +${gain} 幣`);
      summaryPartsEn.push(`${p.name} +${gain} Coins`);
    });

    // Cooperative Rainbow Express Meter!
    if (state.config.mode === 'coop') {
      state.rainbowMeter = Math.min(100, state.rainbowMeter + 50);
      if (state.rainbowMeter >= 100) {
        state.rainbowMeter = 0;
        state.teamStars += 1;
        state.players.forEach((p) => stepTrainForward(state, p, 2));
        pushFeed(state, '🌈', '彩虹特快能量滿載！全員前進 +2 站並獲 +1 團隊星星 ⭐！', 'Rainbow Express Full! All trains zoom +2 & +1 Team Star ⭐!');
      }
    }

    pushFeed(state, mg.icon, `完成小遊戲「${mg.nameZh}」：${summaryPartsZh.join('・')}`, `Finished ${mg.nameEn}: ${summaryPartsEn.join(' · ')}`);

    state.pendingMinigame = null;
    if (checkGameOver(state, false)) {
      finalizeGame(state);
      return { ok: true, phase: 'game_over' };
    }

    state.round += 1;
    state.currentPlayerIndex = 0;
    const nextPlayer = getActivePlayer(state);
    state.phase = 'await_roll';
    state.turnBanner = {
      zh: `第 ${state.round} 回合開始！輪到 ${nextPlayer.name} 出發！`,
      en: `Round ${state.round} begins! ${nextPlayer.name}'s turn!`
    };
    return { ok: true, phase: 'await_roll' };
  }

  function formatClinicalSummary(state) {
    const G = getExerciseData();
    const lines = [];
    const dateStr = new Date().toISOString().slice(0, 10);
    lines.push(`=== 港鐵大肌肉派對 MTR Motor Party — 物理治療臨床紀錄 / Clinical Session Note ===`);
    lines.push(`日期 Date: ${dateStr} | 模式 Mode: ${state.config.mode === 'coop' ? '合作團隊 Cooperative' : '對戰派對 VS Party'} | 回合 Rounds: ${state.round}`);
    const propsText = (state.config.enabledProps || ['none']).map((k) => {
      const p = G.PROPS && G.PROPS[k];
      return p ? `${p.label}(${p.labelEn})` : k;
    }).join(', ');
    lines.push(`器材 Equipment: ${propsText}`);
    lines.push('');

    state.players.filter((p) => !p.isAI).forEach((p) => {
      const pLogs = state.sessionLog.filter((l) => l.playerId === p.id);
      const total = pLogs.length;
      const ind = pLogs.filter((l) => l.outcome === 'independent').length;
      const ast = pLogs.filter((l) => l.outcome === 'assisted').length;
      const fld = pLogs.filter((l) => l.outcome === 'failed').length;
      const bon = pLogs.filter((l) => l.bonusAchieved).length;
      lines.push(`[${p.name}] 難度 Difficulty: ${p.difficulty} | 星星 Stars: ${p.stars} | 總任務 Total: ${total}`);
      lines.push(`  表現 Performance: 獨立 Independent ${ind} / 協助 Assisted ${ast} / 未能完成 Failed ${fld} | 加碼 Bonus ${bon}`);

      // Domain breakdown
      const domCounts = {};
      const posCounts = {};
      pLogs.forEach((l) => {
        domCounts[l.domain] = (domCounts[l.domain] || 0) + 1;
        posCounts[l.posture] = (posCounts[l.posture] || 0) + 1;
      });
      const domStr = Object.keys(domCounts).map((k) => `${(G.DOMAINS[k] && G.DOMAINS[k].label) || k}:${domCounts[k]}`).join(' | ');
      const posStr = Object.keys(posCounts).map((k) => `${k}:${posCounts[k]}`).join(' | ');
      if (domStr) lines.push(`  領域 Domains: ${domStr}`);
      if (posStr) lines.push(`  姿勢 Postures: ${posStr}`);

      pLogs.forEach((l, i) => {
        const tag = l.outcome === 'independent' ? '⭐獨立/Indep' : (l.outcome === 'assisted' ? '🤝協助/Assist' : '❌未完成/Fail');
        const bonTag = l.bonusAchieved ? ' +✨加碼/Bonus' : '';
        const propObj = G.PROPS && G.PROPS[l.prop];
        const propTag = l.prop && l.prop !== 'none' && propObj ? ` [${propObj.label}]` : '';
        lines.push(`  ${i + 1}. R${l.round} [${l.exerciseId}] ${l.exerciseName} (${l.posture})${propTag} -> ${tag}${bonTag}`);
      });
      lines.push('');
    });

    if (state.config.mode === 'coop') {
      lines.push(`團隊成果 Team Result: ${state.teamStars} / ${state.config.coopStarGoal} 星星 Stars (${state.teamCoins} 八達通金幣 Coins)`);
    }
    return lines.join('\n');
  }

  root.MTR_ENGINE = {
    createGame,
    getActivePlayer,
    useItem,
    rollMove,
    chooseTicket,
    swapPendingExercise,
    judgeMoveExercise,
    resolveStarClaim,
    judgeSignalRecovery,
    resolveAITurn,
    advanceTurn,
    resolveMinigame,
    finalizeGame,
    formatClinicalSummary,
    getFilteredPool
  };
})(typeof window !== 'undefined' ? window : globalThis);
