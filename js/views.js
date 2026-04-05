/**
 * NeuraSport — Views Module
 * Renders each tab view: Leaders, Ranking, Shooting, Compare, Teams, Evolution.
 */

(function () {
  const NS = window.NeuraSport;
  const IX = NS.IX;
  const GX = NS.GX;

  // ── Helpers ──

  /** "Apellido, Nombre" → "Nombre Apellido" */
  function fn(n) {
    const s = n.split(',');
    return s.length > 1 ? s[1].trim() + ' ' + s[0].trim() : n;
  }

  /** Initials from "Apellido, Nombre" */
  function ini(n) {
    const s = n.split(',');
    return s.length > 1
      ? (s[1].trim()[0] || '') + (s[0].trim()[0] || '')
      : n[0];
  }

  /** Map stat key string → player array index */
  function pIdx(k) {
    const map = {
      ppg: IX.PPG, rpg: IX.RPG, apg: IX.APG, spg: IX.SPG,
      topg: IX.TO, vpg: IX.VPG, mpg: IX.MPG, fg: IX.FG,
      t3: IX.T3, t2: IX.T2, ft: IX.FT, bpg: IX.BPG,
      gp: IX.GP, asto: IX.AT, tpts: IX.TP, t3m: IX.T3M,
      ts: IX.TS, _n: IX.N
    };
    return map[k] || IX.PPG;
  }

  /** Get real player index from filtered player array */
  function getRealIdx(fp, p) {
    if (fp === null) return NS.P.indexOf(p);
    return typeof p[21] === 'number' ? p[21] : NS.P.findIndex(x => x[IX.N] === p[IX.N]);
  }

  // ── Filtered Data ──

  function filteredGames() {
    let g = NS.GG;
    if (NS.state.fTeam !== '') g = g.filter(x => x[GX.TID] == NS.state.fTeam);
    if (NS.state.fTorneo !== '') g = g.filter(x => x[GX.TRI] == NS.state.fTorneo);
    return g;
  }

  function filteredPlayers() {
    const g = filteredGames();
    if (NS.state.fTeam === '' && NS.state.fTorneo === '') {
      return NS.P.map((p, i) => [...p, i]);
    }

    const pm = {};
    g.forEach(x => {
      const pid = x[GX.PID];
      if (pid < 0) return;
      if (!pm[pid]) {
        pm[pid] = {
          gp: 0, pts: 0, rt: 0, ast: 0, rec: 0, per: 0,
          v: 0, min: 0, t2c: 0, t2i: 0, t3c: 0, t3i: 0,
          t1c: 0, t1i: 0, tap: 0, w: 0
        };
      }
      const s = pm[pid];
      s.gp++; s.pts += x[GX.PTS]; s.rt += x[GX.RT];
      s.ast += x[GX.AST]; s.rec += x[GX.REC]; s.per += x[GX.PER];
      s.v += x[GX.V]; s.min += x[GX.MIN];
      s.t2c += x[GX.T2C]; s.t2i += x[GX.T2I];
      s.t3c += x[GX.T3C]; s.t3i += x[GX.T3I];
      s.t1c += x[GX.T1C]; s.t1i += x[GX.T1I];
      s.tap += x[GX.TAP]; s.w += x[GX.WIN];
    });

    return Object.entries(pm).map(([pid, s]) => {
      const p = NS.P[pid];
      const gp = s.gp;
      const fga = s.t2i + s.t3i;
      return [
        p[IX.N], p[IX.TI], p[IX.PO], gp,
        +(s.pts / gp).toFixed(1), +(s.rt / gp).toFixed(1),
        +(s.ast / gp).toFixed(1), +(s.rec / gp).toFixed(1),
        +(s.per / gp).toFixed(1), +(s.v / gp).toFixed(1),
        +(s.min / gp).toFixed(1),
        fga > 0 ? +((s.t2c + s.t3c) / fga * 100).toFixed(1) : 0,
        s.t3i > 0 ? +(s.t3c / s.t3i * 100).toFixed(1) : 0,
        s.t2i > 0 ? +(s.t2c / s.t2i * 100).toFixed(1) : 0,
        s.t1i > 0 ? +(s.t1c / s.t1i * 100).toFixed(1) : 0,
        +(s.tap / gp).toFixed(1), s.w,
        s.per > 0 ? +(s.ast / s.per).toFixed(1) : +s.ast.toFixed(1),
        s.pts, s.t3c,
        fga > 0 ? +(s.pts / (2 * (fga + 0.44 * s.t1i)) * 100).toFixed(1) : 0,
        +pid
      ];
    });
  }

  // ── Player Profile ──

  NS.openPlayer = function (i) {
    NS.state.pl = i;
    const p = NS.P[i];
    const g = NS.GG.filter(x => x[GX.PID] === i).sort((a, b) => b[GX.DI] - a[GX.DI]);
    const wr = p[IX.GP] > 0 ? Math.round(p[IX.W] / p[IX.GP] * 100) : 0;
    const pp = document.getElementById('playerProfile');

    pp.innerHTML = `
      <div class="pp-top">
        <div class="pp-avatar">${ini(p[IX.N])}</div>
        <div>
          <div class="pp-name">${fn(p[IX.N])}</div>
          <div class="pp-meta">
            <span class="pp-badge">${NS.posNames[p[IX.PO]]}</span>
            <span>${NS.TMS[p[IX.TI]]}</span>
            <span>${p[IX.GP]} PJ</span>
            <span>${wr}% W</span>
          </div>
        </div>
        <button class="pp-close" onclick="NeuraSport.closePlayer()">&#10005;</button>
      </div>
      <div class="stat-pills">
        <div class="stat-pill stat-pill--accent"><div class="stat-pill__value">${p[IX.PPG]}</div><div class="stat-pill__label">PPG</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.RPG]}</div><div class="stat-pill__label">RPG</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.APG]}</div><div class="stat-pill__label">APG</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.SPG]}</div><div class="stat-pill__label">ROB</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.BPG]}</div><div class="stat-pill__label">TAP</div></div>
        <div class="stat-pill stat-pill--success"><div class="stat-pill__value">${p[IX.VPG]}</div><div class="stat-pill__label">VAL</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.MPG]}</div><div class="stat-pill__label">MIN</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.FG]}%</div><div class="stat-pill__label">TC</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.T3]}%</div><div class="stat-pill__label">3PT</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.FT]}%</div><div class="stat-pill__label">TL</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.TO]}</div><div class="stat-pill__label">PER</div></div>
        <div class="stat-pill"><div class="stat-pill__value">${p[IX.AT]}</div><div class="stat-pill__label">A/P</div></div>
      </div>
      <div class="grid-2-1">
        <div class="card"><h4>Puntos por partido</h4><canvas id="chartEvolution"></canvas></div>
        <div class="card"><h4>Distribución tiro</h4><canvas id="chartDoughnut"></canvas></div>
      </div>
      <div class="table-wrapper">
        <div class="table-header">Partidos <span class="count-badge">${g.length}</span></div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th style="text-align:left">Fecha</th><th>R</th><th>PTS</th>
                <th>REB</th><th>AST</th><th>ROB</th><th>TAP</th>
                <th>VAL</th><th>MIN</th><th>TC%</th>
              </tr>
            </thead>
            <tbody>${g.map(x => {
              const fga = x[GX.T2I] + x[GX.T3I];
              const fgp = fga > 0 ? Math.round((x[GX.T2C] + x[GX.T3C]) / fga * 100) : 0;
              return `<tr>
                <td style="text-align:left;font-family:var(--font-sans)">
                  <span class="dot ${x[GX.WIN] ? 'dot--win' : 'dot--loss'}"></span>
                  ${NS.DTS[x[GX.DI]] ? NS.DTS[x[GX.DI]].slice(5) : ''}
                </td>
                <td style="font-family:var(--font-sans);font-size:8px;color:${x[GX.WIN] ? 'var(--success)' : 'var(--danger)'}">
                  <b>${x[GX.WIN] ? 'W' : 'L'}</b>
                </td>
                <td><b>${x[GX.PTS]}</b></td>
                <td>${x[GX.RT]}</td><td>${x[GX.AST]}</td>
                <td>${x[GX.REC]}</td><td>${x[GX.TAP]}</td>
                <td>${x[GX.V]}</td><td>${x[GX.MIN]}</td>
                <td>${fgp}%</td>
              </tr>`;
            }).join('')}</tbody>
          </table>
        </div>
      </div>`;

    pp.classList.add('open');

    // Points evolution chart
    const gs = [...g].reverse();
    if (NS.charts.e) NS.charts.e.destroy();
    NS.charts.e = new Chart(document.getElementById('chartEvolution'), {
      type: 'bar',
      data: {
        labels: gs.map(x => NS.DTS[x[GX.DI]] ? NS.DTS[x[GX.DI]].slice(5) : ''),
        datasets: [{
          label: 'Puntos',
          data: gs.map(x => x[GX.PTS]),
          backgroundColor: gs.map(x => x[GX.WIN] ? 'rgba(5,150,105,.4)' : 'rgba(220,38,38,.2)'),
          borderRadius: 2,
          barThickness: gs.length > 30 ? 3 : 6
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: c => c[0].label,
              label: c => c.parsed.y + ' puntos' + (gs[c.dataIndex][GX.WIN] ? ' (Victoria)' : ' (Derrota)')
            }
          }
        },
        scales: {
          x: { display: false },
          y: {
            title: { display: true, text: 'Puntos', color: '#8b949e', font: { size: 8 } },
            grid: { color: '#f1f2f5' },
            ticks: { color: '#8b949e', font: { size: 8 } }
          }
        }
      }
    });

    // Shot distribution doughnut
    const t2m = g.reduce((s, x) => s + x[GX.T2C], 0);
    const t3m = g.reduce((s, x) => s + x[GX.T3C], 0);
    const ftm = g.reduce((s, x) => s + x[GX.T1C], 0);

    if (NS.charts.d) NS.charts.d.destroy();
    NS.charts.d = new Chart(document.getElementById('chartDoughnut'), {
      type: 'doughnut',
      data: {
        labels: ['2 pts', '3 pts', 'Libres'],
        datasets: [{
          data: [t2m * 2, t3m * 3, ftm],
          backgroundColor: ['#e85d04', '#2563eb', '#059669'],
          borderWidth: 0, spacing: 2
        }]
      },
      options: {
        responsive: true,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#57606a', font: { size: 8 }, boxWidth: 8, padding: 4 }
          }
        }
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  NS.closePlayer = function () {
    document.getElementById('playerProfile').classList.remove('open');
    NS.state.pl = null;
  };

  // ── View: Leaders ──

  NS.views = {};

  NS.views.leaders = function (el) {
    const fp = filteredPlayers();
    const q = fp.filter(p => p[IX.GP] >= 3);
    const cats = [
      { k: IX.PPG, l: 'Puntos' },    { k: IX.RPG, l: 'Rebotes' },
      { k: IX.APG, l: 'Asistencias' },{ k: IX.VPG, l: 'Valoración' },
      { k: IX.SPG, l: 'Robos' },      { k: IX.BPG, l: 'Tapones' },
      { k: IX.T3M, l: 'Triples (total)' }, { k: IX.TP, l: 'Puntos (total)' }
    ];

    el.innerHTML = `<div class="leaders-grid">${cats.map(c => {
      const s = [...q].sort((a, b) => b[c.k] - a[c.k]);
      if (!s.length) return '';
      const t = s[0], rest = s.slice(1, 6);
      return `
        <div class="leader-card">
          <div class="leader-card__category">${c.l}</div>
          <div class="leader-card__top" onclick="NeuraSport.openPlayer(${getRealIdx(fp, t)})">
            <div class="leader-card__avatar">${ini(t[IX.N])}</div>
            <div>
              <div class="leader-card__name">${fn(t[IX.N])}</div>
              <div class="leader-card__team">${NS.TMS[t[IX.TI]]}</div>
            </div>
            <div class="leader-card__stat">${t[c.k]}</div>
          </div>
          <div class="leader-card__list">${rest.map((p, i) => `
            <div class="leader-card__row" onclick="NeuraSport.openPlayer(${getRealIdx(fp, p)})">
              <span class="leader-card__rank">${i + 2}</span>
              <span>${fn(p[IX.N])}</span>
              <span class="leader-card__row-value">${p[c.k]}</span>
            </div>`).join('')}
          </div>
        </div>`;
    }).join('')}</div>`;
  };

  // ── View: Ranking ──

  NS.views.ranking = function (el) {
    const fp = filteredPlayers();
    const q = fp.filter(p => p[IX.GP] >= 2);
    const cols = [
      { k: '_n', l: 'Jugador', left: true }, { k: 'gp', l: 'PJ' },
      { k: 'ppg', l: 'PPG' }, { k: 'rpg', l: 'REB' }, { k: 'apg', l: 'AST' },
      { k: 'spg', l: 'ROB' }, { k: 'bpg', l: 'TAP' }, { k: 'vpg', l: 'VAL' },
      { k: 'mpg', l: 'MIN' }, { k: 'fg', l: 'TC%' }, { k: 't3', l: '3P%' },
      { k: 'ft', l: 'TL%' }
    ];

    const si2 = pIdx(NS.state.sk);
    const sorted = [...q].sort((a, b) =>
      NS.state.sk === '_n'
        ? NS.state.sd * a[IX.N].localeCompare(b[IX.N])
        : NS.state.sd * (a[si2] - b[si2])
    );

    el.innerHTML = `
      <div class="table-wrapper">
        <div class="table-header">Jugadores <span class="count-badge">${sorted.length}</span></div>
        <div class="table-scroll">
          <table>
            <thead><tr>${cols.map(c =>
              `<th class="${NS.state.sk === c.k ? (NS.state.sd < 0 ? 'sd' : 'sa') : ''}" data-c="${c.k}" style="${c.left ? 'text-align:left' : ''}">${c.l}</th>`
            ).join('')}</tr></thead>
            <tbody>${sorted.slice(0, 150).map(p => `
              <tr>
                <td class="cell-name" onclick="NeuraSport.openPlayer(${getRealIdx(fp, p)})">
                  ${fn(p[IX.N])}<small>${NS.TMS[p[IX.TI]]}</small>
                </td>
                <td>${p[IX.GP]}</td>
                <td><b style="color:var(--accent)">${p[IX.PPG]}</b></td>
                <td>${p[IX.RPG]}</td><td>${p[IX.APG]}</td>
                <td>${p[IX.SPG]}</td><td>${p[IX.BPG]}</td>
                <td>${p[IX.VPG]}</td><td>${p[IX.MPG]}</td>
                <td>${p[IX.FG]}%</td><td>${p[IX.T3]}%</td><td>${p[IX.FT]}%</td>
              </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>`;

    el.querySelectorAll('th[data-c]').forEach(th => {
      th.onclick = () => {
        const c = th.dataset.c;
        if (NS.state.sk === c) NS.state.sd *= -1;
        else { NS.state.sk = c; NS.state.sd = -1; }
        NS.renderView();
      };
    });
  };

  // ── View: Shooting / Efficiency ──

  NS.views.shooting = function (el) {
    const fp = filteredPlayers();
    const q = fp.filter(p => p[IX.GP] >= 3);
    const fgT = [...q].filter(p => p[IX.FG] > 0).sort((a, b) => b[IX.FG] - a[IX.FG]).slice(0, 12);
    const t3T = [...q].filter(p => p[IX.T3] > 0).sort((a, b) => b[IX.T3] - a[IX.T3]).slice(0, 12);

    el.innerHTML = `
      <div class="grid-2">
        <div class="card"><h4>Top TC%</h4><canvas id="cFG"></canvas></div>
        <div class="card"><h4>Top 3PT%</h4><canvas id="cT3"></canvas></div>
      </div>
      <div class="table-wrapper">
        <div class="table-header">Eficiencia</div>
        <div class="table-scroll">
          <table>
            <thead><tr>
              <th style="text-align:left">Jugador</th><th>PJ</th><th>TC%</th>
              <th>2P%</th><th>3P%</th><th>TL%</th><th>TS%</th><th>PPG</th>
            </tr></thead>
            <tbody>${[...q].sort((a, b) => b[IX.FG] - a[IX.FG]).slice(0, 50).map(p => `
              <tr>
                <td class="cell-name" onclick="NeuraSport.openPlayer(${getRealIdx(fp, p)})">
                  ${fn(p[IX.N])}<small>${NS.TMS[p[IX.TI]]}</small>
                </td>
                <td>${p[IX.GP]}</td><td><b>${p[IX.FG]}%</b></td>
                <td>${p[IX.T2]}%</td><td>${p[IX.T3]}%</td>
                <td>${p[IX.FT]}%</td><td>${p[IX.TS]}%</td><td>${p[IX.PPG]}</td>
              </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>`;

    function makeBar(id, data, color, label) {
      NS.charts[id] = new Chart(document.getElementById(id), {
        type: 'bar',
        data: {
          labels: data.map(p => fn(p[IX.N]).split(' ')[0]),
          datasets: [{ label, data: data.map(p => p.v), backgroundColor: color, borderRadius: 2 }]
        },
        options: {
          indexAxis: 'y', responsive: true,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: ctx => fn(data[ctx.dataIndex][IX.N]) + ': ' + ctx.parsed.x + '%' } }
          },
          scales: {
            x: { title: { display: true, text: label, color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e', callback: v => v + '%' } },
            y: { grid: { display: false }, ticks: { color: '#57606a', font: { size: 9 } } }
          }
        }
      });
    }

    makeBar('cFG', fgT.map(p => ({ ...p, v: p[IX.FG] })), '#e85d04', 'Porcentaje de campo');
    makeBar('cT3', t3T.map(p => ({ ...p, v: p[IX.T3] })), '#2563eb', 'Porcentaje triples');
  };

  // ── View: Compare ──

  NS.views.compare = function (el) {
    const q = NS.P.filter(p => p[IX.GP] >= 3).sort((a, b) => b[IX.PPG] - a[IX.PPG]);

    el.innerHTML = `
      <div class="evo-sel">
        <span class="filters__label">Jugador 1:</span>
        <select id="cA" style="max-width:180px">${q.map(p =>
          `<option value="${NS.P.indexOf(p)}">${fn(p[IX.N])} (${p[IX.PPG]})</option>`
        ).join('')}</select>
        <span class="vs-text">VS</span>
        <span class="filters__label">Jugador 2:</span>
        <select id="cB" style="max-width:180px">${q.map((p, i) =>
          `<option value="${NS.P.indexOf(p)}" ${i === 1 ? 'selected' : ''}>${fn(p[IX.N])} (${p[IX.PPG]})</option>`
        ).join('')}</select>
      </div>
      <div id="compareOut"></div>`;

    function render() {
      const a = NS.P[+document.getElementById('cA').value];
      const b = NS.P[+document.getElementById('cB').value];
      const stats = [
        { l: 'PPG', k: IX.PPG }, { l: 'RPG', k: IX.RPG }, { l: 'APG', k: IX.APG },
        { l: 'ROB', k: IX.SPG }, { l: 'VAL', k: IX.VPG }, { l: 'TC%', k: IX.FG },
        { l: '3P%', k: IX.T3 }, { l: 'TL%', k: IX.FT }, { l: 'MIN', k: IX.MPG },
        { l: 'TS%', k: IX.TS }
      ];

      document.getElementById('compareOut').innerHTML = `
        <div class="compare-cards">
          <div class="compare-card">
            <h3>${fn(a[IX.N])}</h3>
            <p style="font-size:9px;color:var(--text-3);margin-bottom:6px">${NS.TMS[a[IX.TI]]} · ${a[IX.GP]} PJ</p>
            ${stats.map(s => `
              <div class="compare-stat">
                <span class="compare-stat__label">${s.l}</span>
                <span class="compare-stat__value ${a[s.k] > b[s.k] ? 'compare-stat__winner' : ''}">${s.k === IX.TS ? a[s.k] + '%' : a[s.k]}</span>
              </div>`).join('')}
          </div>
          <div class="compare-card">
            <h3>${fn(b[IX.N])}</h3>
            <p style="font-size:9px;color:var(--text-3);margin-bottom:6px">${NS.TMS[b[IX.TI]]} · ${b[IX.GP]} PJ</p>
            ${stats.map(s => `
              <div class="compare-stat">
                <span class="compare-stat__label">${s.l}</span>
                <span class="compare-stat__value ${b[s.k] > a[s.k] ? 'compare-stat__winner' : ''}">${s.k === IX.TS ? b[s.k] + '%' : b[s.k]}</span>
              </div>`).join('')}
          </div>
        </div>
        <div class="grid-2">
          <div class="card"><h4>Radar comparativo</h4><canvas id="cRd"></canvas></div>
          <div class="card"><h4>Evolución PPG</h4><canvas id="cEv"></canvas></div>
        </div>`;

      // Radar
      const rK = [IX.PPG, IX.RPG, IX.APG, IX.SPG, IX.VPG, IX.FG];
      const rL = ['PPG', 'RPG', 'APG', 'ROB', 'VAL', 'TC%'];
      const mx = rK.map(k => Math.max(a[k], b[k], 1));

      if (NS.charts.rd) NS.charts.rd.destroy();
      NS.charts.rd = new Chart(document.getElementById('cRd'), {
        type: 'radar',
        data: {
          labels: rL,
          datasets: [
            { label: fn(a[IX.N]).split(' ')[0], data: rK.map((k, i) => a[k] / mx[i] * 100), borderColor: '#e85d04', backgroundColor: 'rgba(232,93,4,.12)', pointRadius: 2 },
            { label: fn(b[IX.N]).split(' ')[0], data: rK.map((k, i) => b[k] / mx[i] * 100), borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,.12)', pointRadius: 2 }
          ]
        },
        options: {
          responsive: true,
          scales: { r: { grid: { color: '#f1f2f5' }, pointLabels: { color: '#57606a', font: { size: 9 } }, ticks: { display: false } } },
          plugins: { legend: { labels: { color: '#57606a', font: { size: 9 } } } }
        }
      });

      // PPG evolution line
      const gA = NS.GG.filter(x => x[GX.PID] === NS.P.indexOf(a)).sort((x, y) => x[GX.DI] - y[GX.DI]);
      const gB = NS.GG.filter(x => x[GX.PID] === NS.P.indexOf(b)).sort((x, y) => x[GX.DI] - y[GX.DI]);

      if (NS.charts.cEv) NS.charts.cEv.destroy();
      NS.charts.cEv = new Chart(document.getElementById('cEv'), {
        type: 'line',
        data: {
          datasets: [
            { label: fn(a[IX.N]).split(' ')[0], data: gA.map(x => ({ x: NS.DTS[x[GX.DI]], y: x[GX.PTS] })), borderColor: '#e85d04', tension: 0.3, pointRadius: 1.5, borderWidth: 1.5 },
            { label: fn(b[IX.N]).split(' ')[0], data: gB.map(x => ({ x: NS.DTS[x[GX.DI]], y: x[GX.PTS] })), borderColor: '#2563eb', tension: 0.3, pointRadius: 1.5, borderWidth: 1.5 }
          ]
        },
        options: {
          responsive: true,
          scales: {
            x: { display: false },
            y: { title: { display: true, text: 'Puntos por partido', color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e', font: { size: 8 } } }
          },
          plugins: { legend: { labels: { color: '#57606a', font: { size: 9 } } } }
        }
      });
    }

    document.getElementById('cA').onchange = render;
    document.getElementById('cB').onchange = render;
    render();
  };

  // ── View: Teams ──

  NS.views.teams = function (el) {
    const g = filteredGames();
    const tm = {};
    g.forEach(x => {
      const tid = x[GX.TID];
      if (!tm[tid]) tm[tid] = { gp: 0, pts: 0, rt: 0, ast: 0, v: 0, w: 0 };
      const s = tm[tid];
      s.gp++; s.pts += x[GX.PTS]; s.rt += x[GX.RT]; s.ast += x[GX.AST]; s.v += x[GX.V]; s.w += x[GX.WIN];
    });

    const teams = Object.entries(tm).map(([tid, s]) => ({
      tid: +tid, n: NS.TMS[tid], gp: s.gp,
      ppg: +(s.pts / s.gp).toFixed(1), rpg: +(s.rt / s.gp).toFixed(1),
      apg: +(s.ast / s.gp).toFixed(1), vpg: +(s.v / s.gp).toFixed(1),
      wr: s.gp > 0 ? Math.round(s.w / s.gp * 100) : 0
    })).sort((a, b) => b.ppg - a.ppg);

    el.innerHTML = `
      <div class="grid-2">
        <div class="card"><h4>PPG por equipo</h4><canvas id="tB"></canvas></div>
        <div class="card"><h4>VAL por equipo</h4><canvas id="tV"></canvas></div>
      </div>
      <div class="table-wrapper">
        <div class="table-header">Equipos <span class="count-badge">${teams.length}</span></div>
        <div class="table-scroll">
          <table>
            <thead><tr>
              <th style="text-align:left">Equipo</th><th>PJ</th><th>PPG</th>
              <th>RPG</th><th>APG</th><th>VAL</th><th>Win%</th>
            </tr></thead>
            <tbody>${teams.map(t => `
              <tr>
                <td class="cell-name" onclick="document.getElementById('filterTeam').value=${t.tid};NeuraSport.state.fTeam=${t.tid};NeuraSport.state.v='ranking';document.querySelectorAll('#nav button').forEach(b=>{b.classList.remove('on');if(b.dataset.view==='ranking')b.classList.add('on')});NeuraSport.renderView()">
                  ${t.n}
                </td>
                <td>${t.gp}</td>
                <td><b style="color:var(--accent)">${t.ppg}</b></td>
                <td>${t.rpg}</td><td>${t.apg}</td>
                <td>${t.vpg}</td><td>${t.wr}%</td>
              </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>`;

    const t12 = teams.slice(0, 14);

    NS.charts.tB = new Chart(document.getElementById('tB'), {
      type: 'bar',
      data: {
        labels: t12.map(t => t.n.slice(0, 12)),
        datasets: [{
          label: 'PPG promedio',
          data: t12.map(t => t.ppg),
          backgroundColor: t12.map(t => t.n.includes('UNIVERSITARIO') ? '#e85d04' : 'rgba(0,0,0,.06)'),
          borderRadius: 2
        }]
      },
      options: {
        indexAxis: 'y', responsive: true,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => t12[c.dataIndex].n + ': ' + c.parsed.x + ' ppg' } } },
        scales: {
          x: { title: { display: true, text: 'Puntos por partido (promedio)', color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e' } },
          y: { grid: { display: false }, ticks: { color: '#57606a', font: { size: 9 } } }
        }
      }
    });

    NS.charts.tV = new Chart(document.getElementById('tV'), {
      type: 'bar',
      data: {
        labels: t12.map(t => t.n.slice(0, 12)),
        datasets: [{ label: 'Valoración promedio', data: t12.map(t => t.vpg), backgroundColor: '#059669', borderRadius: 2 }]
      },
      options: {
        indexAxis: 'y', responsive: true,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => t12[c.dataIndex].n + ': ' + c.parsed.x + ' val' } } },
        scales: {
          x: { title: { display: true, text: 'Valoración por partido (promedio)', color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e' } },
          y: { grid: { display: false }, ticks: { color: '#57606a', font: { size: 9 } } }
        }
      }
    });
  };

  // ── View: Evolution ──

  NS.views.evolution = function (el) {
    const q = NS.P.filter(p => p[IX.GP] >= 3).sort((a, b) => b[IX.PPG] - a[IX.PPG]);
    const colors = ['#e85d04', '#2563eb', '#059669', '#7c3aed', '#dc2626'];

    el.innerHTML = `
      <div class="evo-sel">
        <span class="filters__label">Jugadores:</span>
        <select id="evo1" style="max-width:180px">${q.map(p =>
          `<option value="${NS.P.indexOf(p)}">${fn(p[IX.N])} (${p[IX.PPG]})</option>`
        ).join('')}</select>
        <select id="evo2" style="max-width:180px">${q.map((p, i) =>
          `<option value="${NS.P.indexOf(p)}" ${i === 1 ? 'selected' : ''}>${fn(p[IX.N])} (${p[IX.PPG]})</option>`
        ).join('')}</select>
        <select id="evo3" style="max-width:180px">
          <option value="">+ Agregar</option>
          ${q.map(p => `<option value="${NS.P.indexOf(p)}">${fn(p[IX.N])} (${p[IX.PPG]})</option>`).join('')}
        </select>
      </div>
      <div class="card" style="margin-bottom:10px">
        <h4>Evolución PPG (promedio móvil 3 partidos)</h4>
        <canvas id="evoC" height="130"></canvas>
      </div>
      <div class="grid-2">
        <div class="card"><h4>PPG vs Valoración (min 5 PJ)</h4><canvas id="scC"></canvas></div>
        <div class="card"><h4>AST/PER (top 20)</h4><canvas id="atC"></canvas></div>
      </div>`;

    function renderEvo() {
      const pids = [+document.getElementById('evo1').value, +document.getElementById('evo2').value];
      const v3 = document.getElementById('evo3').value;
      if (v3) pids.push(+v3);

      const datasets = pids.map((pid, ci) => {
        const p = NS.P[pid];
        const pg = NS.GG.filter(x => x[GX.PID] === pid).sort((a, b) => a[GX.DI] - b[GX.DI]);
        const ma = pg.map((g, i) => {
          const start = Math.max(0, i - 2);
          const sl = pg.slice(start, i + 1);
          return { x: NS.DTS[g[GX.DI]], y: +(sl.reduce((s, x) => s + x[GX.PTS], 0) / sl.length).toFixed(1) };
        });
        return {
          label: fn(p[IX.N]).split(' ')[0] + ' ' + fn(p[IX.N]).split(' ').slice(1).join(' ').slice(0, 1) + '.',
          data: ma, borderColor: colors[ci % 5],
          tension: 0.3, pointRadius: 1.5, borderWidth: 2, fill: false
        };
      });

      if (NS.charts.evoC) NS.charts.evoC.destroy();
      NS.charts.evoC = new Chart(document.getElementById('evoC'), {
        type: 'line',
        data: { datasets },
        options: {
          responsive: true,
          scales: {
            x: { type: 'category', labels: [...new Set(datasets.flatMap(d => d.data.map(x => x.x)))].sort(), display: false },
            y: { title: { display: true, text: 'Puntos (prom. móvil 3PJ)', color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e', font: { size: 8 } } }
          },
          plugins: { legend: { labels: { color: '#57606a', font: { size: 9 } } } }
        }
      });
    }

    document.getElementById('evo1').onchange = renderEvo;
    document.getElementById('evo2').onchange = renderEvo;
    document.getElementById('evo3').onchange = renderEvo;
    renderEvo();

    // Scatter: PPG vs VAL
    const fp = NS.P.filter(p => p[IX.GP] >= 5 && p[IX.MPG] > 5);
    const sc = fp.map(p => ({ x: p[IX.PPG], y: p[IX.VPG], n: fn(p[IX.N]) }));
    NS.charts.sc = new Chart(document.getElementById('scC'), {
      type: 'scatter',
      data: { datasets: [{ data: sc, backgroundColor: 'rgba(232,93,4,.2)', borderColor: '#e85d04', pointRadius: 2.5, pointHoverRadius: 4 }] },
      options: {
        responsive: true,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => sc[c.dataIndex].n } } },
        scales: {
          x: { title: { display: true, text: 'PPG', color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e' } },
          y: { title: { display: true, text: 'VAL', color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e' } }
        }
      }
    });

    // AST/PER ratio
    const at = NS.P.filter(p => p[IX.GP] >= 3 && p[IX.AT] > 0).sort((a, b) => b[IX.AT] - a[IX.AT]).slice(0, 20);
    NS.charts.at = new Chart(document.getElementById('atC'), {
      type: 'bar',
      data: {
        labels: at.map(p => fn(p[IX.N]).split(' ')[0]),
        datasets: [{ label: 'Ratio AST/PER', data: at.map(p => p[IX.AT]), backgroundColor: '#059669', borderRadius: 2 }]
      },
      options: {
        indexAxis: 'y', responsive: true,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fn(at[c.dataIndex][IX.N]) + ': ' + c.parsed.x + ' ast/pér' } } },
        scales: {
          x: { title: { display: true, text: 'Ratio Asistencias / Pérdidas', color: '#8b949e', font: { size: 8 } }, grid: { color: '#f1f2f5' }, ticks: { color: '#8b949e' } },
          y: { grid: { display: false }, ticks: { color: '#57606a', font: { size: 8 } } }
        }
      }
    });
  };

  // Expose helpers for use in app.js
  NS._helpers = { fn, ini };
})();
