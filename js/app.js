/**
 * NeuraSport — Main Application
 * Wires up file upload, navigation, search, and view rendering.
 */

(function () {
  const NS = window.NeuraSport;
  const IX = NS.IX;
  const GX = NS.GX;

  // ── Global State ──
  NS.P = [];       // Players
  NS.GG = [];      // Games
  NS.TMS = [];     // Teams
  NS.TRS = [];     // Tournaments
  NS.DTS = [];     // Dates
  NS.charts = {};  // Active Chart.js instances

  NS.state = {
    v: 'leaders',    // Current view
    sk: 'ppg',       // Sort key
    sd: -1,          // Sort direction
    pl: null,        // Selected player index
    fTeam: '',       // Team filter
    fTorneo: ''      // Tournament filter
  };

  // ── DOM References ──
  const $fileInput = document.getElementById('fileInput');
  const $uploadBox = document.getElementById('uploadBox');
  const $uploadLoading = document.getElementById('uploadLoading');
  const $uploadScreen = document.getElementById('uploadScreen');
  const $app = document.getElementById('app');
  const $searchWrap = document.getElementById('searchWrap');
  const $searchInput = document.getElementById('searchInput');
  const $dropdown = document.getElementById('dropdown');
  const $reupload = document.getElementById('reupload');
  const $reuploadFile = document.getElementById('reuploadFile');
  const $filterTeam = document.getElementById('filterTeam');
  const $filterTorneo = document.getElementById('filterTorneo');
  const $heroTitle = document.getElementById('heroTitle');
  const $heroSub = document.getElementById('heroSub');
  const $heroStats = document.getElementById('heroStats');
  const $view = document.getElementById('view');

  // ── File Handling ──

  function handleFile(file) {
    if (!file) return;

    $uploadBox.style.display = 'none';
    $uploadLoading.classList.add('show');

    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const data = NS.parseExcel(new Uint8Array(e.target.result));
        loadData(data);
      } catch (err) {
        alert('Error procesando el archivo: ' + err.message);
        $uploadBox.style.display = '';
        $uploadLoading.classList.remove('show');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  // Upload listeners
  $fileInput.addEventListener('change', e => handleFile(e.target.files[0]));
  $reuploadFile.addEventListener('change', e => handleFile(e.target.files[0]));

  // Drag & drop
  $uploadBox.addEventListener('dragover', e => {
    e.preventDefault();
    $uploadBox.classList.add('drag');
  });
  $uploadBox.addEventListener('dragleave', () => $uploadBox.classList.remove('drag'));
  $uploadBox.addEventListener('drop', e => {
    e.preventDefault();
    $uploadBox.classList.remove('drag');
    handleFile(e.dataTransfer.files[0]);
  });

  // ── Load Data ──

  function loadData(data) {
    NS.P = data.p;
    NS.GG = data.g;
    NS.TMS = data.t;
    NS.TRS = data.tr;
    NS.DTS = data.d;

    // Reset state
    NS.state = { v: 'leaders', sk: 'ppg', sd: -1, pl: null, fTeam: '', fTorneo: '' };

    // Populate filter dropdowns
    $filterTeam.innerHTML = '<option value="">Todos</option>';
    $filterTorneo.innerHTML = '<option value="">Todos</option>';

    NS.TMS.forEach((t, i) => {
      const o = document.createElement('option');
      o.value = i; o.textContent = t;
      $filterTeam.appendChild(o);
    });

    NS.TRS.forEach((t, i) => {
      const o = document.createElement('option');
      o.value = i; o.textContent = t;
      $filterTorneo.appendChild(o);
    });

    // Hero
    $heroTitle.textContent = `${NS.TMS.length} equipos · ${NS.P.length} jugadores`;
    $heroSub.textContent = `${NS.GG.length} registros · ${NS.TRS.length} torneos · ${NS.DTS.length} fechas`;
    $heroStats.innerHTML = `
      <div class="hero-stat"><div class="hero-stat__value">${NS.P.length}</div><div class="hero-stat__label">Jugadores</div></div>
      <div class="hero-stat"><div class="hero-stat__value">${NS.TMS.length}</div><div class="hero-stat__label">Equipos</div></div>
      <div class="hero-stat"><div class="hero-stat__value">${NS.TRS.length}</div><div class="hero-stat__label">Torneos</div></div>`;

    // Show app
    $uploadScreen.style.display = 'none';
    $uploadLoading.classList.remove('show');
    $app.classList.add('on');
    document.getElementById('header').classList.remove('header--transparent');
    $searchWrap.style.display = '';
    $reupload.style.display = 'flex';

    NS.renderView();
  }

  // ── Filters ──

  $filterTeam.onchange = function () {
    NS.state.fTeam = $filterTeam.value === '' ? '' : +$filterTeam.value;
    updateTorneoFilter();
    NS.renderView();
  };

  $filterTorneo.onchange = function () {
    NS.state.fTorneo = $filterTorneo.value === '' ? '' : +$filterTorneo.value;
    NS.renderView();
  };

  function updateTorneoFilter() {
    const prev = NS.state.fTorneo;
    let avail = NS.TRS.map((_, i) => i);

    if (NS.state.fTeam !== '') {
      const teamGames = NS.GG.filter(x => x[GX.TID] == NS.state.fTeam);
      avail = [...new Set(teamGames.map(x => x[GX.TRI]))].sort();
    }

    $filterTorneo.innerHTML = '<option value="">Todos</option>';
    avail.forEach(i => {
      const o = document.createElement('option');
      o.value = i; o.textContent = NS.TRS[i];
      if (i === prev) o.selected = true;
      $filterTorneo.appendChild(o);
    });

    if (prev !== '' && !avail.includes(prev)) {
      NS.state.fTorneo = '';
      $filterTorneo.value = '';
    }
  }

  // ── Navigation ──

  document.querySelectorAll('#nav .tabs__btn').forEach(btn => {
    btn.onclick = function () {
      document.querySelectorAll('#nav .tabs__btn').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      NS.state.v = btn.dataset.view;
      NS.renderView();
    };
  });

  // ── View Router ──

  NS.renderView = function () {
    // Destroy all active charts
    Object.values(NS.charts).forEach(c => {
      try { c.destroy(); } catch (e) { /* noop */ }
    });
    NS.charts = {};

    const viewFn = NS.views[NS.state.v];
    if (viewFn) viewFn($view);
  };

  // ── Search ──

  $searchInput.addEventListener('input', function () {
    const q = $searchInput.value.toLowerCase().trim();
    if (q.length < 2) {
      $dropdown.classList.remove('open');
      return;
    }

    const matches = NS.P.filter(p => p[IX.N].toLowerCase().includes(q)).slice(0, 8);
    if (!matches.length) {
      $dropdown.classList.remove('open');
      return;
    }

    const { fn } = NS._helpers;
    $dropdown.innerHTML = matches.map(p => `
      <div class="dropdown__item" data-i="${NS.P.indexOf(p)}">
        <div>
          <div class="dropdown__name">${fn(p[IX.N])}</div>
          <div class="dropdown__sub">${NS.TMS[p[IX.TI]]}</div>
        </div>
        <div class="dropdown__value">${p[IX.PPG]}</div>
      </div>
    `).join('');

    $dropdown.classList.add('open');

    $dropdown.querySelectorAll('.dropdown__item').forEach(el => {
      el.onclick = function () {
        NS.openPlayer(+el.dataset.i);
        $dropdown.classList.remove('open');
        $searchInput.value = '';
      };
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.header__search')) {
      $dropdown.classList.remove('open');
    }
  });
})();
