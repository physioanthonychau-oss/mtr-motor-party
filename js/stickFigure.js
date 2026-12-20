// 可愛火柴人向量動畫渲染器模板（涵蓋站／跪／坐／俯臥／仰臥／側臥／轉換 7 種姿勢＋自訂照片整合）
window.PT_STICK_FIGURE = (function () {
  function drawPose(p, opts) {
    const stroke = (opts && opts.stroke) || '#1e293b';
    const armAccent = (opts && opts.armAccent) || '#0284c7';
    const legAccent = (opts && opts.legAccent) || '#ea580c';
    const r = p.headR || 15;
    const hx = p.head[0], hy = p.head[1];
    const [nx, ny] = p.neck;
    const [px, py] = p.hip;
    const [leX, leY] = p.lElbow, [lhX, lhY] = p.lHand;
    const [reX, reY] = p.rElbow, [rhX, rhY] = p.rHand;
    const [lkX, lkY] = p.lKnee, [lfX, lfY] = p.lFoot;
    const [rkX, rkY] = p.rKnee, [rfX, rfY] = p.rFoot;

    const faceDir = p.faceDir || 'front';
    let faceSvg = '';
    if (faceDir === 'front') {
      faceSvg = `
        <circle cx="${hx - 5}" cy="${hy - 2}" r="2.2" fill="#1e293b"/>
        <circle cx="${hx + 5}" cy="${hy - 2}" r="2.2" fill="#1e293b"/>
        <circle cx="${hx - 8.5}" cy="${hy + 2.5}" r="2.8" fill="#fb7185" opacity="0.7"/>
        <circle cx="${hx + 8.5}" cy="${hy + 2.5}" r="2.8" fill="#fb7185" opacity="0.7"/>
        <path d="M${hx - 4.5} ${hy + 4} Q${hx} ${hy + 8.5} ${hx + 4.5} ${hy + 4}" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>
      `;
    } else if (faceDir === 'right') {
      faceSvg = `
        <circle cx="${hx + 5}" cy="${hy - 2}" r="2.2" fill="#1e293b"/>
        <circle cx="${hx + 7}" cy="${hy + 2.5}" r="2.6" fill="#fb7185" opacity="0.7"/>
        <path d="M${hx + 2} ${hy + 5} Q${hx + 6} ${hy + 7.5} ${hx + 9} ${hy + 4}" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      `;
    } else if (faceDir === 'left') {
      faceSvg = `
        <circle cx="${hx - 5}" cy="${hy - 2}" r="2.2" fill="#1e293b"/>
        <circle cx="${hx - 7}" cy="${hy + 2.5}" r="2.6" fill="#fb7185" opacity="0.7"/>
        <path d="M${hx - 9} ${hy + 4} Q${hx - 6} ${hy + 7.5} ${hx - 2} ${hy + 5}" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      `;
    } else {
      faceSvg = `
        <circle cx="${hx - 3}" cy="${hy - 4}" r="2" fill="#1e293b"/>
        <circle cx="${hx + 3}" cy="${hy - 4}" r="2" fill="#1e293b"/>
        <path d="M${hx - 3} ${hy + 2} Q${hx} ${hy + 5} ${hx + 3} ${hy + 2}" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      `;
    }

    return `
      <polyline points="${px},${py} ${lkX},${lkY} ${lfX},${lfY}" fill="none" stroke="${stroke}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${lfX}" cy="${lfY}" r="5.5" fill="${legAccent}" stroke="${stroke}" stroke-width="2"/>
      <polyline points="${nx},${ny} ${leX},${leY} ${lhX},${lhY}" fill="none" stroke="${stroke}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${lhX}" cy="${lhY}" r="5" fill="${armAccent}" stroke="${stroke}" stroke-width="2"/>
      <line x1="${nx}" y1="${ny}" x2="${px}" y2="${py}" stroke="#38bdf8" stroke-width="14" stroke-linecap="round"/>
      <line x1="${nx}" y1="${ny}" x2="${px}" y2="${py}" stroke="${stroke}" stroke-width="3.5" stroke-linecap="round" opacity="0.25"/>
      <polyline points="${px},${py} ${rkX},${rkY} ${rfX},${rfY}" fill="none" stroke="${stroke}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${rfX}" cy="${rfY}" r="5.5" fill="#facc15" stroke="${stroke}" stroke-width="2"/>
      <polyline points="${nx},${ny} ${reX},${reY} ${rhX},${rhY}" fill="none" stroke="${stroke}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${rhX}" cy="${rhY}" r="5" fill="#fb7185" stroke="${stroke}" stroke-width="2"/>
      <circle cx="${hx}" cy="${hy}" r="${r}" fill="#fef3c7" stroke="${stroke}" stroke-width="3.5"/>
      ${faceSvg}
      ${p.arrows || ''}
    `;
  }

  const POSES = {
    stand_tree: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[84,82], lHand:[84,100], rElbow:[116,82], rHand:[116,100], lKnee:[94,132], lFoot:[94,160], rKnee:[106,132], rFoot:[106,160], arrows:'<path d="M72 45 Q100 22 128 45" fill="none" stroke="#22c55e" stroke-width="3" stroke-dasharray="5,4"/>' },
      b: { head:[100,40], neck:[100,60], hip:[100,102], lElbow:[78,56], lHand:[84,32], rElbow:[122,56], rHand:[116,32], lKnee:[94,132], lFoot:[94,160], rKnee:[106,132], rFoot:[106,160], arrows:'<text x="140" y="45" font-size="18">🌳</text>' }
    },
    stand_tiptoe: {
      a: { head:[100,46], neck:[100,66], hip:[100,108], lElbow:[80,82], lHand:[76,102], rElbow:[120,82], rHand:[124,102], lKnee:[92,134], lFoot:[92,160], rKnee:[108,134], rFoot:[108,160] },
      b: { head:[100,32], neck:[100,52], hip:[100,94], lElbow:[82,42], lHand:[88,18], rElbow:[118,42], rHand:[112,18], lKnee:[94,126], lFoot:[94,156], rKnee:[106,126], rFoot:[106,156], arrows:'<path d="M55 152 L55 128 M50 134 L55 126 L60 134" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    stand_oneleg: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[74,64], lHand:[54,60], rElbow:[126,64], rHand:[146,60], lKnee:[94,134], lFoot:[94,160], rKnee:[122,118], rFoot:[112,136], arrows:'<path d="M132 146 Q142 132 132 118" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' },
      b: { head:[100,40], neck:[100,60], hip:[100,102], lElbow:[74,60], lHand:[54,54], rElbow:[126,60], rHand:[146,54], lKnee:[94,132], lFoot:[94,160], rKnee:[124,114], rFoot:[114,132], arrows:'<text x="142" y="128" font-size="16">🦩</text>' }
    },
    stand_airplane: {
      a: { head:[66,76], neck:[84,82], hip:[114,96], lElbow:[84,64], lHand:[72,44], rElbow:[92,102], rHand:[82,120], lKnee:[112,128], lFoot:[110,160], rKnee:[144,92], rFoot:[170,86], faceDir:'left', arrows:'<text x="32" y="60" font-size="18">✈️</text>' },
      b: { head:[64,74], neck:[82,80], hip:[114,96], lElbow:[82,60], lHand:[68,40], rElbow:[90,100], rHand:[80,118], lKnee:[112,128], lFoot:[110,160], rKnee:[146,88], rFoot:[172,80], faceDir:'left', arrows:'<text x="32" y="56" font-size="18">✈️</text>' }
    },
    stand_march: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[78,76], lHand:[66,62], rElbow:[122,80], rHand:[130,96], lKnee:[94,134], lFoot:[94,160], rKnee:[124,108], rFoot:[124,132] },
      b: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[78,80], lHand:[70,96], rElbow:[122,76], rHand:[134,62], lKnee:[76,108], lFoot:[76,132], rKnee:[106,134], rFoot:[106,160] }
    },
    stand_run: {
      a: { head:[104,42], neck:[102,62], hip:[96,104], lElbow:[76,72], lHand:[66,56], rElbow:[122,74], rHand:[138,66], lKnee:[76,130], lFoot:[62,150], rKnee:[122,110], rFoot:[118,136], faceDir:'right' },
      b: { head:[104,40], neck:[102,60], hip:[96,102], lElbow:[122,72], lHand:[136,58], rElbow:[78,76], rHand:[66,86], lKnee:[124,112], lFoot:[120,136], rKnee:[76,132], rFoot:[60,152], faceDir:'right' }
    },
    stand_squat: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[78,52], lHand:[76,26], rElbow:[122,52], rHand:[124,26], lKnee:[92,134], lFoot:[90,160], rKnee:[108,134], rFoot:[110,160] },
      b: { head:[100,76], neck:[100,94], hip:[100,128], lElbow:[78,108], lHand:[84,126], rElbow:[122,108], rHand:[116,126], lKnee:[78,134], lFoot:[86,160], rKnee:[122,134], rFoot:[114,160], arrows:'<path d="M150 90 L150 124 M144 118 L150 126 L156 118" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    stand_sway: {
      a: { head:[86,44], neck:[90,64], hip:[94,106], lElbow:[64,68], lHand:[48,74], rElbow:[116,66], rHand:[134,62], lKnee:[88,134], lFoot:[88,160], rKnee:[114,130], rFoot:[122,150] },
      b: { head:[114,44], neck:[110,64], hip:[106,106], lElbow:[84,66], lHand:[66,62], rElbow:[136,68], rHand:[152,74], lKnee:[86,130], lFoot:[78,150], rKnee:[112,134], rFoot:[112,160] }
    },
    stand_jump: {
      a: { head:[100,56], neck:[100,74], hip:[100,114], lElbow:[78,94], lHand:[70,110], rElbow:[122,94], rHand:[130,110], lKnee:[88,138], lFoot:[92,160], rKnee:[112,138], rFoot:[108,160] },
      b: { head:[100,26], neck:[100,44], hip:[100,84], lElbow:[76,34], lHand:[68,16], rElbow:[124,34], rHand:[132,16], lKnee:[92,112], lFoot:[92,134], rKnee:[108,112], rFoot:[108,134], arrows:'<path d="M52 132 L52 96 M46 104 L52 94 L58 104" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    stand_hop: {
      a: { head:[100,52], neck:[100,70], hip:[100,110], lElbow:[76,82], lHand:[64,76], rElbow:[124,82], rHand:[136,76], lKnee:[94,136], lFoot:[94,160], rKnee:[124,122], rFoot:[114,140] },
      b: { head:[100,28], neck:[100,46], hip:[100,86], lElbow:[74,52], lHand:[60,40], rElbow:[126,52], rHand:[140,40], lKnee:[94,114], lFoot:[94,136], rKnee:[124,98], rFoot:[114,116], arrows:'<path d="M54 134 L54 100 M48 108 L54 98 L60 108" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    stand_frog: {
      a: { head:[100,92], neck:[100,108], hip:[100,136], lElbow:[80,130], lHand:[84,158], rElbow:[120,130], rHand:[116,158], lKnee:[72,134], lFoot:[82,160], rKnee:[128,134], rFoot:[118,160] },
      b: { head:[100,26], neck:[100,44], hip:[100,84], lElbow:[76,30], lHand:[72,12], rElbow:[124,30], rHand:[128,12], lKnee:[90,110], lFoot:[90,132], rKnee:[110,110], rFoot:[110,132], arrows:'<text x="142" y="54" font-size="18">🐸</text>' }
    },
    stand_duck: {
      a: { head:[100,88], neck:[100,106], hip:[100,134], lElbow:[74,108], lHand:[86,118], rElbow:[126,108], rHand:[114,118], lKnee:[78,136], lFoot:[84,160], rKnee:[124,134], rFoot:[118,154] },
      b: { head:[104,88], neck:[104,106], hip:[104,134], lElbow:[78,108], lHand:[90,118], rElbow:[130,108], rHand:[118,118], lKnee:[80,134], lFoot:[86,154], rKnee:[126,136], rFoot:[122,160] }
    },
    stand_jack: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[84,82], lHand:[84,104], rElbow:[116,82], rHand:[116,104], lKnee:[94,132], lFoot:[94,160], rKnee:[106,132], rFoot:[106,160] },
      b: { head:[100,32], neck:[100,52], hip:[100,94], lElbow:[74,38], lHand:[88,16], rElbow:[126,38], rHand:[112,16], lKnee:[78,124], lFoot:[68,152], rKnee:[122,124], rFoot:[132,152], arrows:'<text x="144" y="42" font-size="18">⭐</text>' }
    },
    stand_starjump: {
      a: { head:[100,88], neck:[100,106], hip:[100,134], lElbow:[82,118], lHand:[90,132], rElbow:[118,118], rHand:[110,132], lKnee:[82,138], lFoot:[88,160], rKnee:[118,138], rFoot:[112,160] },
      b: { head:[100,28], neck:[100,48], hip:[100,88], lElbow:[68,40], lHand:[44,24], rElbow:[132,40], rHand:[156,24], lKnee:[72,112], lFoot:[54,134], rKnee:[128,112], rFoot:[146,134], arrows:'<text x="148" y="64" font-size="18">💥</text>' }
    },
    stand_sidejump: {
      a: { head:[72,42], neck:[72,62], hip:[72,104], lElbow:[54,78], lHand:[50,96], rElbow:[90,78], rHand:[94,96], lKnee:[66,132], lFoot:[66,160], rKnee:[78,132], rFoot:[78,160], arrows:'<line x1="100" y1="145" x2="100" y2="168" stroke="#f43f5e" stroke-width="3" stroke-dasharray="4,3"/>' },
      b: { head:[128,34], neck:[128,54], hip:[128,96], lElbow:[110,66], lHand:[102,80], rElbow:[146,66], rHand:[154,80], lKnee:[122,124], lFoot:[122,148], rKnee:[134,124], rFoot:[134,148], arrows:'<path d="M80 76 Q100 54 120 76" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/><line x1="100" y1="145" x2="100" y2="168" stroke="#f43f5e" stroke-width="3" stroke-dasharray="4,3"/>' }
    },
    stand_scissor: {
      a: { head:[100,40], neck:[100,60], hip:[100,102], lElbow:[76,72], lHand:[62,62], rElbow:[124,78], rHand:[136,92], lKnee:[82,130], lFoot:[72,160], rKnee:[118,130], rFoot:[128,160], faceDir:'right' },
      b: { head:[100,34], neck:[100,54], hip:[100,96], lElbow:[124,72], lHand:[138,62], rElbow:[76,78], rHand:[64,92], lKnee:[118,126], lFoot:[128,154], rKnee:[82,126], rFoot:[72,154], faceDir:'right' }
    },
    stand_tandem: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[70,66], lHand:[48,66], rElbow:[130,66], rHand:[152,66], lKnee:[92,132], lFoot:[86,160], rKnee:[108,132], rFoot:[114,160], arrows:'<line x1="40" y1="165" x2="160" y2="165" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>' },
      b: { head:[104,42], neck:[104,62], hip:[104,104], lElbow:[74,62], lHand:[52,58], rElbow:[134,68], rHand:[156,70], lKnee:[96,132], lFoot:[94,160], rKnee:[118,128], rFoot:[124,156], arrows:'<line x1="40" y1="165" x2="160" y2="165" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>' }
    },
    stand_clap_high: {
      a: { head:[100,44], neck:[100,64], hip:[100,106], lElbow:[72,72], lHand:[56,56], rElbow:[128,72], rHand:[144,56], lKnee:[92,134], lFoot:[92,160], rKnee:[108,134], rFoot:[108,160] },
      b: { head:[100,44], neck:[100,64], hip:[100,106], lElbow:[80,44], lHand:[96,20], rElbow:[120,44], rHand:[104,20], lKnee:[92,134], lFoot:[92,160], rKnee:[108,134], rFoot:[108,160], arrows:'<text x="90" y="16" font-size="16">👏</text>' }
    },
    stand_flap: {
      a: { head:[100,44], neck:[100,64], hip:[100,106], lElbow:[72,84], lHand:[52,96], rElbow:[128,84], rHand:[148,96], lKnee:[92,134], lFoot:[92,160], rKnee:[108,134], rFoot:[108,160] },
      b: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[72,48], lHand:[52,32], rElbow:[128,48], rHand:[148,32], lKnee:[92,134], lFoot:[92,160], rKnee:[108,134], rFoot:[108,160], arrows:'<text x="148" y="42" font-size="18">🦋</text>' }
    },
    stand_wiper: {
      a: { head:[96,44], neck:[98,64], hip:[100,106], lElbow:[78,42], lHand:[64,22], rElbow:[102,42], rHand:[86,20], lKnee:[90,134], lFoot:[88,160], rKnee:[110,134], rFoot:[112,160] },
      b: { head:[104,44], neck:[102,64], hip:[100,106], lElbow:[98,42], lHand:[114,20], rElbow:[122,42], rHand:[136,22], lKnee:[90,134], lFoot:[88,160], rKnee:[110,134], rFoot:[112,160], arrows:'<path d="M64 16 Q100 4 136 16" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' }
    },
    stand_cross_knee: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[86,86], lHand:[114,108], rElbow:[126,64], rHand:[140,50], lKnee:[92,134], lFoot:[92,160], rKnee:[118,110], rFoot:[118,136] },
      b: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[74,64], lHand:[60,50], rElbow:[114,86], rHand:[86,108], lKnee:[82,110], lFoot:[82,136], rKnee:[108,134], rFoot:[108,160] }
    },
    stand_cross_ankle: {
      a: { head:[106,74], neck:[104,90], hip:[98,108], lElbow:[94,122], lHand:[112,150], rElbow:[128,74], rHand:[146,56], lKnee:[86,134], lFoot:[80,160], rKnee:[112,134], rFoot:[118,160] },
      b: { head:[94,74], neck:[96,90], hip:[102,108], lElbow:[72,74], lHand:[54,56], rElbow:[106,122], rHand:[88,150], lKnee:[86,134], lFoot:[80,160], rKnee:[112,134], rFoot:[118,160] }
    },
    stand_punch: {
      a: { head:[100,44], neck:[100,64], hip:[100,106], lElbow:[84,78], lHand:[92,76], rElbow:[128,68], rHand:[156,64], lKnee:[90,134], lFoot:[86,160], rKnee:[110,134], rFoot:[114,160], faceDir:'right', arrows:'<text x="158" y="68" font-size="16">👊</text>' },
      b: { head:[100,44], neck:[100,64], hip:[100,106], lElbow:[128,68], lHand:[156,64], rElbow:[84,78], rHand:[92,76], lKnee:[90,134], lFoot:[86,160], rKnee:[110,134], rFoot:[114,160], faceDir:'right' }
    },
    stand_gorilla: {
      a: { head:[100,46], neck:[100,66], hip:[100,108], lElbow:[76,78], lHand:[92,80], rElbow:[124,78], rHand:[108,80], lKnee:[88,134], lFoot:[84,160], rKnee:[112,134], rFoot:[116,160] },
      b: { head:[100,38], neck:[100,58], hip:[100,100], lElbow:[72,42], lHand:[64,18], rElbow:[128,42], rHand:[136,18], lKnee:[90,130], lFoot:[86,154], rKnee:[110,130], rFoot:[114,154], arrows:'<text x="142" y="34" font-size="18">🦍</text>' }
    },

    quadruped_hold: {
      a: { head:[144,98], neck:[128,108], hip:[78,108], lElbow:[126,134], lHand:[126,160], rElbow:[134,134], rHand:[134,160], lKnee:[76,158], lFoot:[50,158], rKnee:[84,158], rFoot:[58,158], faceDir:'right' },
      b: { head:[144,96], neck:[128,106], hip:[78,106], lElbow:[126,134], lHand:[126,160], rElbow:[134,134], rHand:[134,160], lKnee:[76,158], lFoot:[50,158], rKnee:[84,158], rFoot:[58,158], faceDir:'right', arrows:'<text x="154" y="84" font-size="16">🐶</text>' }
    },
    quadruped_tap: {
      a: { head:[144,98], neck:[128,108], hip:[78,108], lElbow:[126,134], lHand:[126,160], rElbow:[142,126], rHand:[150,144], lKnee:[76,158], lFoot:[50,158], rKnee:[84,158], rFoot:[58,158], faceDir:'right' },
      b: { head:[144,98], neck:[128,108], hip:[78,108], lElbow:[126,134], lHand:[126,160], rElbow:[136,136], rHand:[142,160], lKnee:[76,158], lFoot:[50,158], rKnee:[84,158], rFoot:[58,158], faceDir:'right', arrows:'<text x="142" y="156" font-size="14">💥</text>' }
    },
    quadruped_crawl: {
      a: { head:[144,98], neck:[128,108], hip:[78,108], lElbow:[118,134], lHand:[116,160], rElbow:[138,132], rHand:[146,158], lKnee:[84,158], lFoot:[58,158], rKnee:[68,158], rFoot:[44,158], faceDir:'right' },
      b: { head:[148,98], neck:[132,108], hip:[82,108], lElbow:[140,132], lHand:[148,158], rElbow:[122,134], rHand:[120,160], lKnee:[72,158], lFoot:[48,158], rKnee:[88,158], rFoot:[62,158], faceDir:'right' }
    },
    quadruped_wave: {
      a: { head:[140,96], neck:[124,106], hip:[74,106], lElbow:[122,134], lHand:[122,160], rElbow:[146,96], rHand:[168,86], lKnee:[72,158], lFoot:[46,158], rKnee:[80,158], rFoot:[54,158], faceDir:'right' },
      b: { head:[140,96], neck:[124,106], hip:[74,106], lElbow:[122,134], lHand:[122,160], rElbow:[146,88], rHand:[166,72], lKnee:[72,158], lFoot:[46,158], rKnee:[80,158], rFoot:[54,158], faceDir:'right', arrows:'<text x="166" y="66" font-size="16">👋</text>' }
    },
    quadruped_birddog: {
      a: { head:[136,96], neck:[120,106], hip:[76,106], lElbow:[118,134], lHand:[118,160], rElbow:[144,102], rHand:[170,98], lKnee:[76,158], lFoot:[52,158], rKnee:[48,104], rFoot:[22,102], faceDir:'right' },
      b: { head:[136,94], neck:[120,104], hip:[76,104], lElbow:[118,134], lHand:[118,160], rElbow:[146,98], rHand:[172,94], lKnee:[76,158], lFoot:[52,158], rKnee:[48,100], rFoot:[22,96], faceDir:'right', arrows:'<text x="86" y="84" font-size="16">✨</text>' }
    },
    kneel_hug: {
      a: { head:[100,64], neck:[100,82], hip:[100,124], lElbow:[80,98], lHand:[108,88], rElbow:[120,98], rHand:[92,88], lKnee:[92,158], lFoot:[72,158], rKnee:[108,158], rFoot:[128,158] },
      b: { head:[100,62], neck:[100,80], hip:[100,122], lElbow:[82,96], lHand:[110,86], rElbow:[118,96], rHand:[90,86], lKnee:[92,158], lFoot:[72,158], rKnee:[108,158], rFoot:[128,158], arrows:'<text x="132" y="76" font-size="18">🤗</text>' }
    },
    kneel_drum: {
      a: { head:[100,64], neck:[100,82], hip:[100,124], lElbow:[76,94], lHand:[84,114], rElbow:[124,94], rHand:[116,114], lKnee:[90,158], lFoot:[72,158], rKnee:[110,158], rFoot:[128,158] },
      b: { head:[100,64], neck:[100,82], hip:[100,124], lElbow:[74,104], lHand:[88,130], rElbow:[126,104], rHand:[112,130], lKnee:[90,158], lFoot:[72,158], rKnee:[110,158], rFoot:[128,158], arrows:'<text x="134" y="130" font-size="16">🥁</text>' }
    },
    kneel_airplane: {
      a: { head:[100,62], neck:[100,80], hip:[100,124], lElbow:[70,82], lHand:[44,82], rElbow:[130,82], rHand:[156,82], lKnee:[92,158], lFoot:[74,158], rKnee:[108,158], rFoot:[126,158] },
      b: { head:[100,60], neck:[100,78], hip:[100,122], lElbow:[70,74], lHand:[44,68], rElbow:[130,88], rHand:[156,94], lKnee:[92,158], lFoot:[74,158], rKnee:[108,158], rFoot:[126,158] }
    },
    kneel_twist: {
      a: { head:[92,64], neck:[96,82], hip:[100,124], lElbow:[74,84], lHand:[54,74], rElbow:[86,88], rHand:[66,76], lKnee:[92,158], lFoot:[74,158], rKnee:[112,140], rFoot:[122,160] },
      b: { head:[108,64], neck:[104,82], hip:[100,124], lElbow:[114,88], lHand:[134,76], rElbow:[126,84], rHand:[146,74], lKnee:[92,158], lFoot:[74,158], rKnee:[112,140], rFoot:[122,160] }
    },
    kneel_half_stand: {
      a: { head:[100,66], neck:[100,84], hip:[96,124], lElbow:[78,98], lHand:[76,116], rElbow:[120,98], rHand:[122,116], lKnee:[86,158], lFoot:[62,158], rKnee:[122,130], rFoot:[122,160], faceDir:'right' },
      b: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[78,76], lHand:[76,94], rElbow:[122,76], rHand:[124,94], lKnee:[92,132], lFoot:[92,160], rKnee:[110,132], rFoot:[110,160], faceDir:'right' }
    },
    kneel_childpose: {
      a: { head:[116,134], neck:[102,132], hip:[64,136], lElbow:[136,150], lHand:[166,158], rElbow:[134,156], rHand:[164,160], lKnee:[84,158], lFoot:[54,158], rKnee:[88,158], rFoot:[58,158], faceDir:'right' },
      b: { head:[118,136], neck:[104,134], hip:[62,138], lElbow:[140,152], lHand:[174,158], rElbow:[138,156], rHand:[172,160], lKnee:[84,158], lFoot:[54,158], rKnee:[88,158], rFoot:[58,158], faceDir:'right', arrows:'<text x="150" y="138" font-size="16">🐱</text>' }
    },
    kneel_pushup: {
      a: { head:[148,96], neck:[132,106], hip:[84,126], lElbow:[132,134], lHand:[134,160], rElbow:[140,134], rHand:[142,160], lKnee:[66,158], lFoot:[42,148], rKnee:[72,158], rFoot:[48,148], faceDir:'right' },
      b: { head:[152,116], neck:[136,124], hip:[86,134], lElbow:[122,144], lHand:[134,160], rElbow:[128,144], rHand:[142,160], lKnee:[66,158], lFoot:[42,148], rKnee:[72,158], rFoot:[48,148], faceDir:'right' }
    },

    prone_cobra: {
      a: { head:[144,108], neck:[128,124], hip:[82,152], lElbow:[132,158], lHand:[152,158], rElbow:[138,158], rHand:[158,158], lKnee:[56,156], lFoot:[30,158], rKnee:[60,158], rFoot:[34,158], faceDir:'right' },
      b: { head:[146,102], neck:[130,118], hip:[82,152], lElbow:[132,158], lHand:[152,158], rElbow:[138,158], rHand:[158,158], lKnee:[56,156], lFoot:[30,158], rKnee:[60,158], rFoot:[34,158], faceDir:'right', arrows:'<text x="154" y="92" font-size="16">🦭</text>' }
    },
    prone_reach: {
      a: { head:[136,118], neck:[120,134], hip:[78,152], lElbow:[124,158], lHand:[142,158], rElbow:[148,148], rHand:[174,156], lKnee:[54,156], lFoot:[28,158], rKnee:[58,158], rFoot:[32,158], faceDir:'right' },
      b: { head:[136,118], neck:[120,134], hip:[78,152], lElbow:[146,148], lHand:[172,156], rElbow:[126,158], rHand:[144,158], lKnee:[54,156], lFoot:[28,158], rKnee:[58,158], rFoot:[32,158], faceDir:'right', arrows:'<text x="168" y="144" font-size="14">⭐</text>' }
    },
    prone_superman: {
      a: { head:[138,118], neck:[122,134], hip:[84,150], lElbow:[146,122], lHand:[172,114], rElbow:[144,132], rHand:[170,124], lKnee:[56,142], lFoot:[28,132], rKnee:[60,148], rFoot:[32,140], faceDir:'right' },
      b: { head:[140,112], neck:[124,128], hip:[84,150], lElbow:[148,114], lHand:[174,104], rElbow:[146,124], rHand:[172,116], lKnee:[56,136], lFoot:[26,122], rKnee:[60,142], rFoot:[30,132], faceDir:'right', arrows:'<text x="86" y="106" font-size="18">🦸</text>' }
    },
    prone_swim: {
      a: { head:[138,118], neck:[122,134], hip:[82,152], lElbow:[148,128], lHand:[172,126], rElbow:[146,136], rHand:[170,136], lKnee:[56,156], lFoot:[30,158], rKnee:[60,158], rFoot:[34,158], faceDir:'right' },
      b: { head:[138,116], neck:[122,132], hip:[82,152], lElbow:[118,116], lHand:[102,132], rElbow:[122,144], rHand:[108,154], lKnee:[56,156], lFoot:[30,158], rKnee:[60,158], rFoot:[34,158], faceDir:'right' }
    },
    prone_bear: {
      a: { head:[146,96], neck:[130,104], hip:[84,96], lElbow:[128,132], lHand:[126,160], rElbow:[140,132], rHand:[144,158], lKnee:[66,128], lFoot:[58,160], rKnee:[80,126], rFoot:[74,156], faceDir:'right' },
      b: { head:[150,96], neck:[134,104], hip:[88,96], lElbow:[142,132], lHand:[146,158], rElbow:[130,132], rHand:[128,160], lKnee:[82,126], lFoot:[76,156], rKnee:[68,128], rFoot:[60,160], faceDir:'right' }
    },
    prone_downdog: {
      a: { head:[124,116], neck:[116,102], hip:[94,70], lElbow:[134,132], lHand:[150,160], rElbow:[138,132], rHand:[154,160], lKnee:[70,116], lFoot:[48,160], rKnee:[74,116], rFoot:[54,160], faceDir:'down' },
      b: { head:[124,114], neck:[116,100], hip:[94,66], lElbow:[134,130], lHand:[150,160], rElbow:[138,130], rHand:[154,160], lKnee:[70,114], lFoot:[48,160], rKnee:[74,114], rFoot:[54,160], faceDir:'down', arrows:'<text x="86" y="54" font-size="16">⛺</text>' }
    },
    prone_downdog_leg: {
      a: { head:[124,116], neck:[116,102], hip:[94,70], lElbow:[134,132], lHand:[150,160], rElbow:[138,132], rHand:[154,160], lKnee:[72,116], lFoot:[52,160], rKnee:[66,54], rFoot:[38,38], faceDir:'down' },
      b: { head:[124,116], neck:[116,102], hip:[94,70], lElbow:[134,132], lHand:[150,160], rElbow:[138,132], rHand:[154,160], lKnee:[72,116], lFoot:[52,160], rKnee:[64,48], rFoot:[34,28], faceDir:'down' }
    },
    prone_plank: {
      a: { head:[154,106], neck:[138,114], hip:[88,128], lElbow:[138,138], lHand:[138,160], rElbow:[144,138], rHand:[144,160], lKnee:[62,142], lFoot:[36,158], rKnee:[66,144], rFoot:[40,158], faceDir:'right' },
      b: { head:[154,106], neck:[138,114], hip:[88,128], lElbow:[138,138], lHand:[138,160], rElbow:[130,132], rHand:[138,116], lKnee:[62,142], lFoot:[36,158], rKnee:[66,144], rFoot:[40,158], faceDir:'right' }
    },
    prone_climber: {
      a: { head:[154,106], neck:[138,114], hip:[88,126], lElbow:[138,138], lHand:[138,160], rElbow:[144,138], rHand:[144,160], lKnee:[62,142], lFoot:[36,158], rKnee:[112,136], rFoot:[96,156], faceDir:'right' },
      b: { head:[154,106], neck:[138,114], hip:[88,126], lElbow:[138,138], lHand:[138,160], rElbow:[144,138], rHand:[144,160], lKnee:[112,136], lFoot:[96,156], rKnee:[62,142], rFoot:[36,158], faceDir:'right' }
    },
    prone_burpee: {
      a: { head:[152,108], neck:[136,116], hip:[86,128], lElbow:[136,138], lHand:[136,160], rElbow:[142,138], rHand:[142,160], lKnee:[60,144], lFoot:[36,158], rKnee:[64,144], rFoot:[40,158], faceDir:'right' },
      b: { head:[100,26], neck:[100,44], hip:[100,84], lElbow:[76,30], lHand:[72,12], rElbow:[124,30], rHand:[128,12], lKnee:[92,110], lFoot:[92,132], rKnee:[108,110], rFoot:[108,132], arrows:'<text x="142" y="42" font-size="18">🚀</text>' }
    },

    supine_tuck: {
      a: { head:[54,144], neck:[72,150], hip:[110,152], lElbow:[94,134], lHand:[112,118], rElbow:[96,138], rHand:[116,122], lKnee:[110,114], lFoot:[130,136], rKnee:[116,118], rFoot:[136,140], faceDir:'up' },
      b: { head:[58,136], neck:[74,146], hip:[110,152], lElbow:[96,130], lHand:[110,114], rElbow:[98,134], rHand:[114,118], lKnee:[108,110], lFoot:[128,132], rKnee:[114,114], rFoot:[134,136], faceDir:'up', arrows:'<text x="140" y="114" font-size="16">🦔</text>' }
    },
    supine_kick: {
      a: { head:[48,144], neck:[66,152], hip:[108,154], lElbow:[72,156], lHand:[94,158], rElbow:[74,158], rHand:[96,158], lKnee:[134,154], lFoot:[164,156], rKnee:[136,134], rFoot:[164,116], faceDir:'up' },
      b: { head:[48,144], neck:[66,152], hip:[108,154], lElbow:[72,156], lHand:[94,158], rElbow:[74,158], rHand:[96,158], lKnee:[136,134], lFoot:[164,116], rKnee:[134,154], rFoot:[164,156], faceDir:'up' }
    },
    supine_reach: {
      a: { head:[50,144], neck:[68,152], hip:[112,154], lElbow:[72,126], lHand:[76,100], rElbow:[80,144], rHand:[94,144], lKnee:[138,154], lFoot:[166,156], rKnee:[140,156], rFoot:[168,158], faceDir:'up', arrows:'<text x="68" y="92" font-size="16">⭐</text>' },
      b: { head:[50,144], neck:[68,152], hip:[112,154], lElbow:[80,144], lHand:[94,144], rElbow:[76,126], rHand:[80,100], lKnee:[138,154], lFoot:[166,156], rKnee:[140,156], rFoot:[168,158], faceDir:'up', arrows:'<text x="72" y="92" font-size="16">⭐</text>' }
    },
    supine_bridge: {
      a: { head:[48,146], neck:[66,152], hip:[110,122], lElbow:[82,156], lHand:[106,158], rElbow:[84,158], rHand:[108,158], lKnee:[138,120], lFoot:[146,160], rKnee:[144,122], rFoot:[152,160], faceDir:'up', arrows:'<text x="104" y="154" font-size="16">🚗</text>' },
      b: { head:[48,146], neck:[66,152], hip:[110,116], lElbow:[82,156], lHand:[106,158], rElbow:[84,158], rHand:[108,158], lKnee:[138,116], lFoot:[146,160], rKnee:[144,118], rFoot:[152,160], faceDir:'up', arrows:'<text x="104" y="154" font-size="16">🚗</text>' }
    },
    supine_bike: {
      a: { head:[48,144], neck:[66,152], hip:[108,154], lElbow:[74,156], lHand:[94,158], rElbow:[76,158], rHand:[96,158], lKnee:[116,122], lFoot:[138,128], rKnee:[138,136], rFoot:[166,130], faceDir:'up' },
      b: { head:[48,144], neck:[66,152], hip:[108,154], lElbow:[74,156], lHand:[94,158], rElbow:[76,158], rHand:[96,158], lKnee:[138,136], lFoot:[166,130], rKnee:[116,122], rFoot:[138,128], faceDir:'up', arrows:'<text x="148" y="108" font-size="16">🚲</text>' }
    },
    supine_crab: {
      a: { head:[52,96], neck:[66,110], hip:[114,110], lElbow:[64,134], lHand:[64,160], rElbow:[72,134], rHand:[72,160], lKnee:[142,116], lFoot:[142,160], rKnee:[150,116], rFoot:[150,160], faceDir:'left' },
      b: { head:[56,96], neck:[70,110], hip:[118,108], lElbow:[68,134], lHand:[68,160], rElbow:[76,134], rHand:[76,160], lKnee:[146,116], lFoot:[146,160], rKnee:[154,116], rFoot:[154,160], faceDir:'left', arrows:'<text x="90" y="92" font-size="16">🦀</text>' }
    },
    supine_roll: {
      a: { head:[52,144], neck:[70,150], hip:[114,152], lElbow:[78,136], lHand:[92,142], rElbow:[80,140], rHand:[94,146], lKnee:[140,152], lFoot:[168,154], rKnee:[142,154], rFoot:[170,156], faceDir:'up' },
      b: { head:[52,140], neck:[70,146], hip:[114,148], lElbow:[80,136], lHand:[92,140], rElbow:[82,142], rHand:[94,146], lKnee:[140,148], lFoot:[168,150], rKnee:[142,152], rFoot:[170,154], faceDir:'front', arrows:'<path d="M92 126 Q106 112 120 126" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' }
    },
    supine_hollow: {
      a: { head:[54,126], neck:[72,140], hip:[108,152], lElbow:[94,132], lHand:[120,126], rElbow:[96,138], rHand:[122,132], lKnee:[136,142], lFoot:[166,130], rKnee:[138,146], rFoot:[168,136], faceDir:'right' },
      b: { head:[52,122], neck:[70,138], hip:[108,152], lElbow:[92,128], lHand:[118,120], rElbow:[94,134], rHand:[120,128], lKnee:[136,138], lFoot:[166,124], rKnee:[138,142], rFoot:[168,130], faceDir:'right', arrows:'<text x="98" y="114" font-size="16">🍌</text>' }
    },
    supine_deadbug: {
      a: { head:[50,144], neck:[68,152], hip:[112,154], lElbow:[68,126], lHand:[68,100], rElbow:[48,138], rHand:[28,132], lKnee:[112,122], lFoot:[134,122], rKnee:[142,146], rFoot:[170,144], faceDir:'up' },
      b: { head:[50,144], neck:[68,152], hip:[112,154], lElbow:[48,138], lHand:[28,132], rElbow:[68,126], rHand:[68,100], lKnee:[142,146], lFoot:[170,144], rKnee:[112,122], rFoot:[134,122], faceDir:'up' }
    },

    side_clam_arm: {
      a: { head:[54,144], neck:[72,148], hip:[114,150], lElbow:[76,158], lHand:[98,158], rElbow:[92,152], rHand:[112,156], lKnee:[140,146], lFoot:[166,154], rKnee:[142,152], rFoot:[168,158], faceDir:'front' },
      b: { head:[54,144], neck:[72,148], hip:[114,150], lElbow:[76,158], lHand:[98,158], rElbow:[74,120], rHand:[74,94], lKnee:[140,146], lFoot:[166,154], rKnee:[142,152], rFoot:[168,158], faceDir:'front', arrows:'<path d="M108 144 Q104 114 82 98" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' }
    },
    side_leglift: {
      a: { head:[54,140], neck:[72,148], hip:[114,150], lElbow:[64,158], lHand:[84,158], rElbow:[92,154], rHand:[108,158], lKnee:[142,154], lFoot:[170,156], rKnee:[140,136], rFoot:[166,118], faceDir:'front' },
      b: { head:[54,140], neck:[72,148], hip:[114,150], lElbow:[64,158], lHand:[84,158], rElbow:[92,154], rHand:[108,158], lKnee:[142,154], lFoot:[170,156], rKnee:[138,128], rFoot:[162,102], faceDir:'front', arrows:'<text x="158" y="96" font-size="16">🧜</text>' }
    },
    side_plank: {
      a: { head:[56,102], neck:[70,114], hip:[114,132], lElbow:[66,144], lHand:[88,158], rElbow:[74,88], rHand:[74,64], lKnee:[142,146], lFoot:[168,158], rKnee:[144,142], rFoot:[170,154], faceDir:'front' },
      b: { head:[56,98], neck:[70,110], hip:[114,128], lElbow:[66,144], lHand:[88,158], rElbow:[74,84], rHand:[74,58], lKnee:[142,144], lFoot:[168,158], rKnee:[144,140], rFoot:[170,154], faceDir:'front', arrows:'<text x="86" y="72" font-size="16">⚡</text>' }
    },
    side_prop: {
      a: { head:[60,112], neck:[76,124], hip:[114,150], lElbow:[68,148], lHand:[88,158], rElbow:[92,138], rHand:[110,148], lKnee:[142,152], lFoot:[168,158], rKnee:[144,148], rFoot:[170,156], faceDir:'front' },
      b: { head:[60,110], neck:[76,122], hip:[114,150], lElbow:[68,148], lHand:[88,158], rElbow:[86,102], rHand:[92,78], lKnee:[142,152], lFoot:[168,158], rKnee:[144,148], rFoot:[170,156], faceDir:'front', arrows:'<text x="96" y="76" font-size="16">✌️</text>' }
    },

    sit_boat: {
      a: { head:[72,82], neck:[76,100], hip:[84,144], lElbow:[96,106], lHand:[122,102], rElbow:[102,110], rHand:[128,108], lKnee:[120,152], lFoot:[154,158], rKnee:[124,154], rFoot:[158,158], faceDir:'right' },
      b: { head:[72,80], neck:[76,98], hip:[84,144], lElbow:[86,74], lHand:[98,48], rElbow:[92,76], rHand:[104,52], lKnee:[120,152], lFoot:[154,158], rKnee:[124,154], rFoot:[158,158], faceDir:'right', arrows:'<text x="134" y="92" font-size="16">⛵</text>' }
    },
    sit_vboat: {
      a: { head:[64,88], neck:[74,106], hip:[94,146], lElbow:[100,114], lHand:[126,112], rElbow:[104,118], rHand:[130,116], lKnee:[126,128], lFoot:[154,112], rKnee:[130,132], rFoot:[158,118], faceDir:'right' },
      b: { head:[62,86], neck:[72,104], hip:[94,146], lElbow:[94,94], lHand:[118,74], rElbow:[98,98], rHand:[122,78], lKnee:[126,122], lFoot:[156,102], rKnee:[130,126], rFoot:[160,108], faceDir:'right', arrows:'<text x="132" y="74" font-size="16">🚤</text>' }
    },
    sit_reach: {
      a: { head:[76,84], neck:[80,102], hip:[86,146], lElbow:[102,108], lHand:[128,112], rElbow:[106,112], rHand:[132,116], lKnee:[122,152], lFoot:[156,158], rKnee:[126,154], rFoot:[160,158], faceDir:'right' },
      b: { head:[104,102], neck:[98,118], hip:[86,146], lElbow:[122,130], lHand:[152,148], rElbow:[126,134], rHand:[156,152], lKnee:[122,152], lFoot:[156,158], rKnee:[126,154], rFoot:[160,158], faceDir:'right' }
    },
    sit_stomp: {
      a: { head:[78,86], neck:[82,104], hip:[88,146], lElbow:[68,128], lHand:[62,154], rElbow:[74,130], rHand:[68,156], lKnee:[120,122], lFoot:[134,158], rKnee:[122,112], rFoot:[140,138], faceDir:'right' },
      b: { head:[78,86], neck:[82,104], hip:[88,146], lElbow:[68,128], lHand:[62,154], rElbow:[74,130], rHand:[68,156], lKnee:[122,112], lFoot:[140,138], rKnee:[120,122], rFoot:[134,158], faceDir:'right' }
    },
    sit_hug: {
      a: { head:[100,82], neck:[100,100], hip:[100,144], lElbow:[80,116], lHand:[108,106], rElbow:[120,116], rHand:[92,106], lKnee:[72,148], lFoot:[96,158], rKnee:[128,148], rFoot:[104,158] },
      b: { head:[100,80], neck:[100,98], hip:[100,144], lElbow:[82,114], lHand:[110,104], rElbow:[118,114], rHand:[90,104], lKnee:[72,148], lFoot:[96,158], rKnee:[128,148], rFoot:[104,158], arrows:'<text x="134" y="90" font-size="16">🤗</text>' }
    },
    sit_twist: {
      a: { head:[92,82], neck:[96,100], hip:[100,144], lElbow:[72,108], lHand:[54,122], rElbow:[86,112], rHand:[66,126], lKnee:[72,148], lFoot:[96,158], rKnee:[128,148], rFoot:[104,158] },
      b: { head:[108,82], neck:[104,100], hip:[100,144], lElbow:[114,112], lHand:[134,126], rElbow:[128,108], rHand:[146,122], lKnee:[72,148], lFoot:[96,158], rKnee:[128,148], rFoot:[104,158] }
    },
    sit_prop: {
      a: { head:[86,88], neck:[84,106], hip:[94,146], lElbow:[66,128], lHand:[54,158], rElbow:[72,130], rHand:[60,158], lKnee:[128,124], lFoot:[142,158], rKnee:[134,126], rFoot:[148,158], faceDir:'right' },
      b: { head:[86,82], neck:[84,100], hip:[94,132], lElbow:[66,126], lHand:[54,158], rElbow:[72,128], rHand:[60,158], lKnee:[128,120], lFoot:[142,158], rKnee:[134,122], rFoot:[148,158], faceDir:'right' }
    },

    agility_freeze: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[74,56], lHand:[54,38], rElbow:[126,56], rHand:[146,38], lKnee:[88,132], lFoot:[82,160], rKnee:[112,132], rFoot:[118,160], arrows:'<text x="144" y="34" font-size="16">🛑</text>' },
      b: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[74,56], lHand:[54,38], rElbow:[126,56], rHand:[146,38], lKnee:[88,132], lFoot:[82,160], rKnee:[112,132], rFoot:[118,160], arrows:'<text x="142" y="32" font-size="18">⭐</text>' }
    },
    agility_ready: {
      a: { head:[106,58], neck:[102,76], hip:[94,116], lElbow:[76,94], lHand:[86,108], rElbow:[122,90], rHand:[138,84], lKnee:[84,138], lFoot:[76,160], rKnee:[118,136], rFoot:[124,160], faceDir:'right' },
      b: { head:[108,56], neck:[104,74], hip:[94,114], lElbow:[78,92], lHand:[88,104], rElbow:[124,88], rHand:[140,80], lKnee:[84,136], lFoot:[76,160], rKnee:[118,134], rFoot:[124,160], faceDir:'right', arrows:'<text x="142" y="72" font-size="16">⚡</text>' }
    },
    agility_turn: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[74,74], lHand:[58,64], rElbow:[126,74], rHand:[142,84], lKnee:[92,132], lFoot:[90,160], rKnee:[108,132], rFoot:[110,160], faceDir:'right', arrows:'<path d="M64 26 Q100 8 136 26" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' },
      b: { head:[100,32], neck:[100,52], hip:[100,94], lElbow:[74,64], lHand:[58,74], rElbow:[126,64], rHand:[142,54], lKnee:[92,124], lFoot:[90,148], rKnee:[108,124], rFoot:[110,148], faceDir:'left', arrows:'<text x="142" y="34" font-size="16">🔄</text>' }
    },
    agility_shuffle: {
      a: { head:[74,54], neck:[74,72], hip:[74,112], lElbow:[52,86], lHand:[44,74], rElbow:[96,86], rHand:[104,74], lKnee:[58,136], lFoot:[50,160], rKnee:[90,136], rFoot:[98,160] },
      b: { head:[126,54], neck:[126,72], hip:[126,112], lElbow:[104,86], lHand:[96,74], rElbow:[148,86], rHand:[156,74], lKnee:[110,136], lFoot:[102,160], rKnee:[142,136], rFoot:[150,160], arrows:'<path d="M78 44 L118 44" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    stand_star_hold: {
      a: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[70,50], lHand:[46,32], rElbow:[130,50], rHand:[154,32], lKnee:[80,132], lFoot:[64,160], rKnee:[120,132], rFoot:[136,160], arrows:'<text x="148" y="30" font-size="16">⭐</text>' },
      b: { head:[100,40], neck:[100,60], hip:[100,102], lElbow:[68,46], lHand:[42,26], rElbow:[132,46], rHand:[158,26], lKnee:[80,132], lFoot:[64,160], rKnee:[120,132], rFoot:[136,160], arrows:'<text x="148" y="26" font-size="18">✨</text>' }
    },
    stand_chair: {
      a: { head:[96,64], neck:[94,82], hip:[86,120], lElbow:[116,84], lHand:[144,82], rElbow:[118,88], rHand:[146,86], lKnee:[118,124], lFoot:[116,160], rKnee:[124,126], rFoot:[122,160], faceDir:'right' },
      b: { head:[96,66], neck:[94,84], hip:[86,124], lElbow:[116,86], lHand:[144,84], rElbow:[118,90], rHand:[146,88], lKnee:[118,126], lFoot:[116,160], rKnee:[124,128], rFoot:[122,160], faceDir:'right', arrows:'<text x="48" y="138" font-size="16">🪑</text>' }
    },
    trans_kneel_up: {
      a: { head:[100,90], neck:[100,108], hip:[100,142], lElbow:[80,122], lHand:[84,138], rElbow:[120,122], rHand:[116,138], lKnee:[92,158], lFoot:[72,158], rKnee:[108,158], rFoot:[128,158] },
      b: { head:[100,60], neck:[100,78], hip:[100,120], lElbow:[76,58], lHand:[68,34], rElbow:[124,58], rHand:[132,34], lKnee:[92,158], lFoot:[72,158], rKnee:[108,158], rFoot:[128,158], arrows:'<text x="138" y="42" font-size="16">🌱</text>' }
    },
    trans_sit_stand: {
      a: { head:[100,84], neck:[100,102], hip:[100,144], lElbow:[80,116], lHand:[108,108], rElbow:[120,116], rHand:[92,108], lKnee:[72,148], lFoot:[96,158], rKnee:[128,148], rFoot:[104,158] },
      b: { head:[100,42], neck:[100,62], hip:[100,104], lElbow:[78,54], lHand:[72,28], rElbow:[122,54], rHand:[128,28], lKnee:[92,132], lFoot:[92,160], rKnee:[108,132], rFoot:[108,160], arrows:'<path d="M54 134 L54 90 M48 98 L54 88 L60 98" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    // --- Clinic Prop Animated Poses (Foam Mat, Therapy Ball, Cones, Stepping Stones) ---
    prop_mat_stand: {
      a: { head:[100,38], neck:[100,58], hip:[100,98], lElbow:[72,62], lHand:[48,56], rElbow:[128,62], rHand:[152,56], lKnee:[92,126], lFoot:[92,150], rKnee:[108,126], rFoot:[108,150], arrows:'<rect x="40" y="146" width="120" height="16" rx="6" fill="#3b82f6" opacity="0.85" stroke="#1d4ed8" stroke-width="2"/><text x="148" y="34" font-size="14">🟦</text>' },
      b: { head:[100,36], neck:[100,56], hip:[100,96], lElbow:[70,56], lHand:[46,48], rElbow:[130,56], rHand:[154,48], lKnee:[94,124], lFoot:[94,148], rKnee:[122,114], rFoot:[114,132], arrows:'<rect x="40" y="146" width="120" height="16" rx="6" fill="#2563eb" opacity="0.9" stroke="#1d4ed8" stroke-width="2"/>' }
    },
    prop_mat_roll: {
      a: { head:[54,136], neck:[72,138], hip:[118,140], lElbow:[86,128], lHand:[98,136], rElbow:[86,144], rHand:[98,138], lKnee:[144,140], lFoot:[168,142], rKnee:[144,144], rFoot:[168,146], faceDir:'up', arrows:'<rect x="26" y="146" width="148" height="15" rx="6" fill="#3b82f6" opacity="0.85"/><path d="M78 106 Q100 88 122 106" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' },
      b: { head:[54,136], neck:[72,138], hip:[118,140], lElbow:[80,122], lHand:[96,126], rElbow:[92,144], rHand:[108,144], lKnee:[142,134], lFoot:[166,138], rKnee:[144,144], rFoot:[168,146], faceDir:'right', arrows:'<rect x="26" y="146" width="148" height="15" rx="6" fill="#2563eb" opacity="0.9"/><text x="144" y="114" font-size="16">🔄</text>' }
    },
    prop_mat_crawl: {
      a: { head:[142,102], neck:[126,112], hip:[84,114], lElbow:[128,132], lHand:[130,148], rElbow:[114,132], rHand:[116,148], lKnee:[82,136], lFoot:[66,148], rKnee:[68,136], rFoot:[52,148], faceDir:'right', arrows:'<rect x="22" y="146" width="156" height="15" rx="6" fill="#3b82f6" opacity="0.85"/>' },
      b: { head:[148,100], neck:[132,110], hip:[90,112], lElbow:[140,130], lHand:[144,148], rElbow:[120,130], rHand:[122,148], lKnee:[92,134], lFoot:[76,148], rKnee:[76,136], rFoot:[60,148], faceDir:'right', arrows:'<rect x="22" y="146" width="156" height="15" rx="6" fill="#2563eb" opacity="0.9"/><path d="M126 84 L158 84 M150 78 L160 84 L150 90" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    prop_ball_sit: {
      a: { head:[100,44], neck:[100,64], hip:[100,104], lElbow:[72,72], lHand:[52,66], rElbow:[128,72], rHand:[148,66], lKnee:[80,122], lFoot:[78,158], rKnee:[120,122], rFoot:[122,158], arrows:'<circle cx="100" cy="130" r="28" fill="#22c55e" opacity="0.5" stroke="#15803d" stroke-width="3"/>' },
      b: { head:[100,38], neck:[100,58], hip:[100,98], lElbow:[72,62], lHand:[50,52], rElbow:[128,62], rHand:[150,52], lKnee:[80,120], lFoot:[78,158], rKnee:[122,116], rFoot:[130,146], arrows:'<circle cx="100" cy="128" r="28" fill="#22c55e" opacity="0.55" stroke="#15803d" stroke-width="3"/>' }
    },
    prop_ball_prone: {
      a: { head:[146,84], neck:[128,96], hip:[86,104], lElbow:[136,126], lHand:[142,156], rElbow:[124,126], rHand:[128,156], lKnee:[62,126], lFoot:[48,150], rKnee:[56,122], rFoot:[40,146], faceDir:'right', arrows:'<circle cx="96" cy="130" r="28" fill="#22c55e" opacity="0.55" stroke="#15803d" stroke-width="3"/>' },
      b: { head:[154,80], neck:[136,92], hip:[94,102], lElbow:[148,124], lHand:[158,156], rElbow:[132,124], rHand:[138,156], lKnee:[68,120], lFoot:[50,136], rKnee:[62,118], rFoot:[44,132], faceDir:'right', arrows:'<circle cx="100" cy="130" r="28" fill="#22c55e" opacity="0.6" stroke="#15803d" stroke-width="3"/>' }
    },
    prop_ball_lift: {
      a: { head:[100,54], neck:[100,72], hip:[100,112], lElbow:[80,96], lHand:[90,104], rElbow:[120,96], rHand:[110,104], lKnee:[90,136], lFoot:[90,160], rKnee:[110,136], rFoot:[110,160], arrows:'<circle cx="100" cy="102" r="18" fill="#22c55e" opacity="0.8" stroke="#15803d" stroke-width="2.5"/>' },
      b: { head:[100,46], neck:[100,66], hip:[100,106], lElbow:[78,44], lHand:[86,24], rElbow:[122,44], rHand:[114,24], lKnee:[92,134], lFoot:[92,160], rKnee:[108,134], rFoot:[108,160], arrows:'<circle cx="100" cy="20" r="16" fill="#22c55e" opacity="0.85" stroke="#15803d" stroke-width="2.5"/>' }
    },
    prop_ball_bridge: {
      a: { head:[44,142], neck:[60,144], hip:[96,144], lElbow:[74,154], lHand:[90,158], rElbow:[74,154], rHand:[90,158], lKnee:[122,128], lFoot:[146,120], rKnee:[122,132], rFoot:[146,124], faceDir:'up', arrows:'<circle cx="150" cy="138" r="20" fill="#22c55e" opacity="0.6" stroke="#15803d" stroke-width="2.5"/>' },
      b: { head:[44,142], neck:[60,140], hip:[98,118], lElbow:[76,152], lHand:[94,158], rElbow:[76,152], rHand:[94,158], lKnee:[124,116], lFoot:[148,118], rKnee:[124,120], rFoot:[148,122], faceDir:'up', arrows:'<circle cx="150" cy="138" r="20" fill="#22c55e" opacity="0.65" stroke="#15803d" stroke-width="2.5"/><path d="M98 110 L98 90 M92 96 L98 88 L104 96" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>' }
    },
    prop_cones_weave: {
      a: { head:[70,46], neck:[70,66], hip:[70,106], lElbow:[50,82], lHand:[44,96], rElbow:[90,78], rHand:[102,68], lKnee:[62,134], lFoot:[56,158], rKnee:[82,128], rFoot:[84,152], faceDir:'right', arrows:'<polygon points="108,160 120,130 132,160" fill="#f97316" stroke="#c2410c" stroke-width="2"/><polygon points="154,160 166,130 178,160" fill="#f97316" stroke="#c2410c" stroke-width="2"/>' },
      b: { head:[136,44], neck:[136,64], hip:[136,104], lElbow:[116,78], lHand:[106,68], rElbow:[156,82], rHand:[162,96], lKnee:[124,128], lFoot:[120,152], rKnee:[144,134], rFoot:[150,158], faceDir:'right', arrows:'<polygon points="62,160 74,130 86,160" fill="#f97316" stroke="#c2410c" stroke-width="2"/><polygon points="154,160 166,130 178,160" fill="#f97316" stroke="#c2410c" stroke-width="2"/><path d="M76 40 Q104 20 132 40" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="4,3"/>' }
    },
    prop_cones_step: {
      a: { head:[78,46], neck:[78,66], hip:[78,106], lElbow:[58,80], lHand:[52,94], rElbow:[98,74], rHand:[110,64], lKnee:[72,134], lFoot:[70,158], rKnee:[104,104], rFoot:[114,126], faceDir:'right', arrows:'<polygon points="102,160 116,126 130,160" fill="#f97316" stroke="#c2410c" stroke-width="2"/>' },
      b: { head:[122,38], neck:[122,58], hip:[122,98], lElbow:[102,68], lHand:[94,54], rElbow:[142,68], rHand:[152,54], lKnee:[112,126], lFoot:[108,148], rKnee:[134,128], rFoot:[138,158], faceDir:'right', arrows:'<polygon points="94,160 108,126 122,160" fill="#f97316" stroke="#c2410c" stroke-width="2"/><path d="M84 36 Q104 14 124 34" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    },
    prop_stones_stand: {
      a: { head:[100,36], neck:[100,56], hip:[100,96], lElbow:[70,60], lHand:[46,54], rElbow:[130,60], rHand:[154,54], lKnee:[92,122], lFoot:[92,146], rKnee:[108,122], rFoot:[108,146], arrows:'<path d="M68 160 Q100 136 132 160 Z" fill="#8b5cf6" stroke="#5b21b6" stroke-width="2.5"/>' },
      b: { head:[100,34], neck:[100,54], hip:[100,94], lElbow:[68,54], lHand:[44,46], rElbow:[132,54], rHand:[156,46], lKnee:[96,120], lFoot:[96,144], rKnee:[122,110], rFoot:[114,128], arrows:'<path d="M68 160 Q100 136 132 160 Z" fill="#7c3aed" stroke="#5b21b6" stroke-width="2.5"/><text x="144" y="34" font-size="16">⭐</text>' }
    },
    prop_stones_walk: {
      a: { head:[68,38], neck:[68,58], hip:[68,98], lElbow:[46,66], lHand:[32,62], rElbow:[90,66], rHand:[104,62], lKnee:[62,124], lFoot:[60,146], rKnee:[88,118], rFoot:[94,142], faceDir:'right', arrows:'<path d="M36 160 Q62 138 88 160 Z" fill="#8b5cf6" stroke="#5b21b6" stroke-width="2"/><path d="M112 160 Q138 138 164 160 Z" fill="#ec4899" stroke="#9d174d" stroke-width="2"/>' },
      b: { head:[136,34], neck:[136,54], hip:[136,94], lElbow:[114,60], lHand:[100,54], rElbow:[158,60], rHand:[172,54], lKnee:[124,118], lFoot:[118,140], rKnee:[140,122], rFoot:[142,146], faceDir:'right', arrows:'<path d="M36 160 Q62 138 88 160 Z" fill="#8b5cf6" stroke="#5b21b6" stroke-width="2"/><path d="M112 160 Q138 138 164 160 Z" fill="#ec4899" stroke="#9d174d" stroke-width="2"/><path d="M78 30 Q104 12 130 28" fill="none" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>' }
    }
  };

  function getStickFigureSvg(poseKey, compact) {
    const def = POSES[poseKey] || POSES.stand_tree;
    const cls = compact ? 'stick-svg stick-compact' : 'stick-svg';
    return `
      <svg viewBox="0 0 200 180" class="${cls}" role="img" aria-label="可愛火柴人動作示範">
        <rect x="10" y="158" width="180" height="14" rx="7" fill="#bae6fd" opacity="0.8"/>
        <line x1="16" y1="164" x2="184" y2="164" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6,6" opacity="0.7"/>
        <g class="stick-frame-a">${drawPose(def.a)}</g>
        <g class="stick-frame-b">${drawPose(def.b)}</g>
      </svg>
    `;
  }

  // 3-tier visual fallback: Clinic Custom Photo (IndexedDB) -> Standardized Boy/Girl PT Illustration -> Cute SVG Stick Figure
  function renderExerciseVisual(exercise, opts) {
    const compact = opts && opts.compact;
    const forceStick = opts && opts.forceStick;
    const gender = (opts && opts.gender) || (typeof window !== 'undefined' && window.PT_DEMO_GENDER) || 'boy';
    const customPhoto = !forceStick && window.PT_PHOTO_STORAGE ? window.PT_PHOTO_STORAGE.getPhotoSync(exercise.id) : null;
    if (customPhoto) {
      return `
        <div class="custom-photo-wrap ${compact ? 'compact' : ''}">
          <img src="${customPhoto}" alt="${exercise.name}" class="custom-photo-img"/>
          <span class="photo-tag">📷 診所示範照</span>
        </div>
      `;
    }
    const art = !forceStick && window.PT_GAME_DATA && window.PT_GAME_DATA.getExerciseArt
      ? window.PT_GAME_DATA.getExerciseArt(exercise.id, gender)
      : (exercise && exercise.imageUrl ? { url: exercise.imageUrl, layout: exercise.artLayout || 'square', gender } : null);
    if (art && art.url) {
      const wideCls = art.layout === 'wide' ? 'is-wide' : '';
      const badgeLabel = art.gender === 'girl' ? '👧 女孩示範' : '👦 男孩示範';
      return `
        <div class="exercise-art-wrap ${compact ? 'compact' : ''} ${wideCls}">
          <img src="${art.url}" alt="${exercise.name}" class="exercise-art-img" loading="lazy"/>
          <span class="photo-tag art-badge">${badgeLabel}</span>
        </div>
      `;
    }
    return getStickFigureSvg(exercise.poseKey, compact);
  }

  return {
    POSES,
    getStickFigureSvg,
    renderExerciseVisual
  };
})();
