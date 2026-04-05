/**
 * NeuraSport — Excel Parser Module
 * Handles CABB Excel file parsing and data normalization.
 */

const NeuraSport = window.NeuraSport || {};
window.NeuraSport = NeuraSport;

/**
 * Column indices for the player array (P[])
 */
NeuraSport.IX = {
  N: 0, TI: 1, PO: 2, GP: 3, PPG: 4, RPG: 5, APG: 6, SPG: 7,
  TO: 8, VPG: 9, MPG: 10, FG: 11, T3: 12, T2: 13, FT: 14,
  BPG: 15, W: 16, AT: 17, TP: 18, T3M: 19, TS: 20
};

/**
 * Column indices for the game array (GG[])
 */
NeuraSport.GX = {
  PID: 0, PTS: 1, RT: 2, AST: 3, REC: 4, PER: 5, V: 6, MIN: 7,
  DI: 8, WIN: 9, T2C: 10, T2I: 11, T3C: 12, T3I: 13, T1C: 14,
  T1I: 15, TAP: 16, TID: 17, TRI: 18
};

NeuraSport.posNames = {
  0: '—', 1: 'Base', 2: 'Escolta', 3: 'Alero', 4: 'Ala-Pívot', 5: 'Pívot'
};

/**
 * Parse an Excel/CSV ArrayBuffer into structured data.
 * @param {Uint8Array} data - Raw file bytes
 * @returns {{ p: Array, g: Array, t: string[], tr: string[], d: string[] }}
 */
NeuraSport.parseExcel = function (data) {
  const wb = XLSX.read(data, { type: 'array', cellDates: true });

  // Try known sheet names first
  const sheetNames = [
    'Estadísticas Partidos (2)',
    'Estadísticas Partidos',
    'Sheet1',
    'Hoja1'
  ];
  let ws = null;
  for (const n of sheetNames) {
    if (wb.Sheets[n]) { ws = wb.Sheets[n]; break; }
  }
  if (!ws) ws = wb.Sheets[wb.SheetNames[0]];

  const raw = XLSX.utils.sheet_to_json(ws, { defval: 0 });
  if (!raw.length) throw new Error('No data found');

  const first = raw[0];
  if (!('Nombre' in first)) throw new Error('Columna "Nombre" no encontrada');

  // Normalize each row
  const rows = raw.map(r => {
    let fecha = '';
    if (r['FECHA']) {
      const d = r['FECHA'];
      if (d instanceof Date) {
        fecha = d.toISOString().slice(0, 10);
      } else if (typeof d === 'number') {
        fecha = new Date((d - 25569) * 86400000).toISOString().slice(0, 10);
      } else {
        fecha = String(d).slice(0, 10);
      }
    }

    return {
      name: String(r['Nombre'] || '').trim(),
      pts: +r['PTS'] || 0,
      t2c: +r['T2C'] || 0, t2i: +r['T2I'] || 0,
      t3c: +r['T3C'] || 0, t3i: +r['T3I'] || 0,
      t1c: +r['T1C'] || 0, t1i: +r['T1I'] || 0,
      rd: +r['RD'] || 0, ro: +r['RO'] || 0, rt: +r['RT'] || 0,
      ast: +r['AST'] || 0, rec: +r['REC'] || 0,
      per: +(r['PÉR'] || r['PER']) || 0,
      tapc: +r['TAPC'] || 0, fc: +r['FC'] || 0,
      fr: +r['FR'] || 0, v: +r['V'] || 0, min: +r['MIN'] || 0,
      torneo: String(r['TORNEO'] || '').trim(),
      team: String(r['EQUIPO'] || '').replace(/ - MM/g, '').replace(/'[AB]'/g, '').trim(),
      fecha,
      win: String(r['RESULTADO'] || '') === 'GANADOR' ? 1 : 0
    };
  }).filter(r => r.name);

  // Build indexes
  const teamSet = [...new Set(rows.map(r => r.team))].sort();
  const torneoSet = [...new Set(rows.map(r => r.torneo))].filter(Boolean).sort();
  const dateSet = [...new Set(rows.map(r => r.fecha))].filter(Boolean).sort();
  const teamMap = Object.fromEntries(teamSet.map((t, i) => [t, i]));
  const torneoMap = Object.fromEntries(torneoSet.map((t, i) => [t, i]));
  const dateMap = Object.fromEntries(dateSet.map((d, i) => [d, i]));

  // Aggregate per player
  const pm = {};
  rows.forEach(r => {
    if (!pm[r.name]) {
      pm[r.name] = {
        gp: 0, pts: 0, t2c: 0, t2i: 0, t3c: 0, t3i: 0,
        t1c: 0, t1i: 0, rt: 0, ast: 0, rec: 0, per: 0,
        tapc: 0, v: 0, min: 0, w: 0, team: r.team
      };
    }
    const s = pm[r.name];
    s.gp++; s.pts += r.pts;
    s.t2c += r.t2c; s.t2i += r.t2i;
    s.t3c += r.t3c; s.t3i += r.t3i;
    s.t1c += r.t1c; s.t1i += r.t1i;
    s.rt += r.rt; s.ast += r.ast; s.rec += r.rec;
    s.per += r.per; s.tapc += r.tapc;
    s.v += r.v; s.min += r.min; s.w += r.win;
  });

  const players = Object.entries(pm).map(([name, s]) => {
    const gp = s.gp;
    const fga = s.t2i + s.t3i;
    const tid = teamMap[s.team] || 0;

    return [
      name, tid, 0, gp,
      +(s.pts / gp).toFixed(1),   // PPG
      +(s.rt / gp).toFixed(1),    // RPG
      +(s.ast / gp).toFixed(1),   // APG
      +(s.rec / gp).toFixed(1),   // SPG (robos)
      +(s.per / gp).toFixed(1),   // TO
      +(s.v / gp).toFixed(1),     // VPG
      +(s.min / gp).toFixed(1),   // MPG
      fga > 0 ? +((s.t2c + s.t3c) / fga * 100).toFixed(1) : 0,  // FG%
      s.t3i > 0 ? +(s.t3c / s.t3i * 100).toFixed(1) : 0,         // 3P%
      s.t2i > 0 ? +(s.t2c / s.t2i * 100).toFixed(1) : 0,         // 2P%
      s.t1i > 0 ? +(s.t1c / s.t1i * 100).toFixed(1) : 0,         // FT%
      +(s.tapc / gp).toFixed(1),  // BPG
      s.w,                         // Wins
      s.per > 0 ? +(s.ast / s.per).toFixed(1) : +s.ast.toFixed(1), // AST/TO
      s.pts,                       // Total points
      s.t3c,                       // Total 3PM
      fga > 0 ? +(s.pts / (2 * (fga + 0.44 * s.t1i)) * 100).toFixed(1) : 0 // TS%
    ];
  });

  const pmap = Object.fromEntries(players.map((p, i) => [p[0], i]));

  const games = rows.map(r => [
    pmap[r.name] || 0,
    r.pts, r.rt, r.ast, r.rec, r.per, r.v,
    +r.min.toFixed(1),
    dateMap[r.fecha] || 0,
    r.win,
    r.t2c, r.t2i, r.t3c, r.t3i, r.t1c, r.t1i,
    r.tapc,
    teamMap[r.team] || 0,
    torneoMap[r.torneo] || 0
  ]);

  return { p: players, g: games, t: teamSet, tr: torneoSet, d: dateSet };
};
