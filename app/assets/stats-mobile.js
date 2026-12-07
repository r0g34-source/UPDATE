/* ==========================================================================
   Enkapta App — Shared Mobile Stats Controller & Utilities
   Used by: app/estadisticas.html, app/estadisticas-propiedad.html
   ========================================================================== */
(function (global) {
  const MONTHS_FULL = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const WEEKDAYS_SHORT = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
  const STORAGE_KEY = 'enkapta_stats_date_state_v1';

  const RANGE_PRESETS = [
    { id: '7d', label: '7 días' },
    { id: '14d', label: '14 días' },
    { id: '30d', label: '30 días' },
    { id: '90d', label: '90 días' },
    { id: 'this_month', label: 'Este mes' },
    { id: 'last_month', label: 'Mes pasado' }
  ];

  const COMPARE_PRESETS = [
    { id: 'previous', label: 'Período anterior' },
    { id: 'prev_month', label: 'Mes anterior' },
    { id: 'prev_year', label: 'Año anterior' }
  ];

  function resolveCover(src) {
    if (!src) return '../web/assets/properties/fav-apto.jpg';
    if (src.startsWith('data:') || src.startsWith('http') || src.startsWith('../') || src.startsWith('assets/replica')) {
      return src;
    }
    if (src.startsWith('assets/properties/')) return '../web/' + src;
    return src;
  }

  function parseISO(iso) {
    const [y, m, d] = (iso || '').split('-').map(Number);
    return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
  }

  function fmtCompact(startISO, endISO) {
    const s = parseISO(startISO);
    const e = parseISO(endISO);
    return `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('app-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function applyDelta(el, val, suffix = '%') {
    if (!el) return;
    const n = Number(val) || 0;
    if (n === 0) {
      el.className = 'delta-zero';
      el.textContent = `0.0${suffix}`;
    } else if (n > 0) {
      el.className = 'delta-pos';
      el.textContent = `+${Math.abs(n).toFixed(1)}${suffix}`;
    } else {
      el.className = 'delta-neg';
      el.textContent = `-${Math.abs(n).toFixed(1)}${suffix}`;
    }
  }

  function alignValues(targetLen, series, key) {
    if (!series || !series.length) return Array(targetLen).fill(0);
    if (series.length === targetLen) return series.map((p) => p[key] || 0);
    const aligned = [];
    for (let i = 0; i < targetLen; i++) {
      const idx = Math.min(
        series.length - 1,
        Math.round((i / Math.max(1, targetLen - 1)) * (series.length - 1))
      );
      aligned.push(series[idx][key] || 0);
    }
    return aligned;
  }

  function createDateController(onChange) {
    const state = {
      currentRange: EnkaptaStats.getPresetRange(30),
      currentPreset: '30d',
      compareEnabled: false,
      comparePreset: 'previous',
      compareRange: null,
      sheetMode: 'range',
      draftStart: '',
      draftEnd: '',
      draftPickingEnd: false,
      calYear: new Date().getFullYear(),
      calMonth: new Date().getMonth()
    };
    state.compareRange = EnkaptaStats.getPreviousRange(state.currentRange.start, state.currentRange.end);
    state.draftStart = state.currentRange.start;
    state.draftEnd = state.currentRange.end;

    function load() {
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        if (saved && saved.range && saved.range.start && saved.range.end) {
          state.currentRange = saved.range;
          state.currentPreset = saved.preset || '30d';
          state.compareEnabled = Boolean(saved.compareEnabled);
          state.comparePreset = saved.comparePreset || 'previous';
          state.compareRange = (saved.compareRange && saved.compareRange.start)
            ? saved.compareRange
            : EnkaptaStats.getPreviousRange(state.currentRange.start, state.currentRange.end);
        }
      } catch (e) {}
    }

    function save() {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
          range: state.currentRange,
          preset: state.currentPreset,
          compareEnabled: state.compareEnabled,
          comparePreset: state.comparePreset,
          compareRange: state.compareRange
        }));
      } catch (e) {}
    }

    function syncControlPills() {
      const rangeText = document.getElementById('btn-range-text');
      const compPill = document.getElementById('btn-compare-pill');
      const compText = document.getElementById('btn-compare-text');
      const compClear = document.getElementById('btn-compare-clear');

      if (rangeText) rangeText.textContent = fmtCompact(state.currentRange.start, state.currentRange.end);
      if (!compPill || !compText || !compClear) return;

      if (state.compareEnabled) {
        compPill.classList.add('active-dark');
        compText.textContent = `vs ${fmtCompact(state.compareRange.start, state.compareRange.end)}`;
        compClear.style.display = 'inline-flex';
      } else {
        compPill.classList.remove('active-dark');
        compText.textContent = 'Comparar';
        compClear.style.display = 'none';
      }
    }

    function renderSheet() {
      const presets = state.sheetMode === 'range' ? RANGE_PRESETS : COMPARE_PRESETS;
      const activeId = state.sheetMode === 'range' ? state.currentPreset : state.comparePreset;

      document.getElementById('date-sheet-presets').innerHTML = presets
        .map((p) => `<button type="button" class="preset-chip ${activeId === p.id ? 'active' : ''}" onclick="selectPreset('${p.id}')">${p.label}</button>`)
        .join('');

      document.getElementById('cal-month-label').textContent = `${MONTHS_FULL[state.calMonth]} ${state.calYear}`;
      document.getElementById('sheet-start-inp').value = state.draftStart;
      document.getElementById('sheet-end-inp').value = state.draftEnd;

      const todayISO = EnkaptaStats.toISODate(new Date());
      const firstDay = new Date(state.calYear, state.calMonth, 1, 12);
      const offset = (firstDay.getDay() + 6) % 7;
      const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
      const s = state.draftStart <= state.draftEnd ? state.draftStart : state.draftEnd;
      const e = state.draftStart <= state.draftEnd ? state.draftEnd : state.draftStart;

      let html = WEEKDAYS_SHORT.map((w) => `<span class="cal-wd">${w}</span>`).join('');
      for (let i = 0; i < offset; i++) html += '<span></span>';
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = EnkaptaStats.toISODate(new Date(state.calYear, state.calMonth, d, 12));
        let cls = 'cal-day';
        if (iso === s || iso === e) cls += state.sheetMode === 'range' ? ' end-orange' : ' end-dark';
        else if (iso > s && iso < e) cls += state.sheetMode === 'range' ? ' in-range-orange' : ' in-range-dark';
        else if (iso > todayISO) cls += ' future';
        html += `<button type="button" class="${cls}" onclick="pickCalDay('${iso}')">${d}</button>`;
      }
      document.getElementById('cal-grid-body').innerHTML = html;
    }

    function open(mode) {
      state.sheetMode = mode;
      document.getElementById('date-sheet-title').textContent = mode === 'compare' ? 'Comparar fechas' : 'Seleccionar fechas';
      document.getElementById('sheet-apply-btn').textContent = mode === 'compare' ? 'Aplicar comparación' : 'Aplicar';

      if (mode === 'compare') {
        if (!state.compareEnabled) {
          state.compareRange = EnkaptaStats.getPreviousRange(state.currentRange.start, state.currentRange.end);
        }
        state.draftStart = state.compareRange.start;
        state.draftEnd = state.compareRange.end;
      } else {
        state.draftStart = state.currentRange.start;
        state.draftEnd = state.currentRange.end;
      }

      state.draftPickingEnd = false;
      const d = parseISO(state.draftEnd);
      state.calYear = d.getFullYear();
      state.calMonth = d.getMonth();
      renderSheet();
      document.getElementById('date-sheet-backdrop').classList.add('open');
    }

    function close() {
      document.getElementById('date-sheet-backdrop').classList.remove('open');
    }

    function clearCompare() {
      state.compareEnabled = false;
      save();
      if (onChange) onChange();
      showToast('Comparación desactivada');
    }

    function shiftMonth(delta) {
      const d = new Date(state.calYear, state.calMonth + delta, 1);
      state.calYear = d.getFullYear();
      state.calMonth = d.getMonth();
      renderSheet();
    }

    function selectPreset(id) {
      const today = new Date();
      const todayISO = EnkaptaStats.toISODate(today);

      if (state.sheetMode === 'range') {
        state.currentPreset = id;
        const presetDays = { '7d': 7, '14d': 14, '30d': 30, '90d': 90 };
        if (presetDays[id]) {
          state.draftStart = EnkaptaStats.getPresetRange(presetDays[id]).start;
          state.draftEnd = todayISO;
        } else if (id === 'this_month') {
          state.draftStart = EnkaptaStats.toISODate(new Date(today.getFullYear(), today.getMonth(), 1, 12));
          state.draftEnd = todayISO;
        } else if (id === 'last_month') {
          state.draftStart = EnkaptaStats.toISODate(new Date(today.getFullYear(), today.getMonth() - 1, 1, 12));
          state.draftEnd = EnkaptaStats.toISODate(new Date(today.getFullYear(), today.getMonth(), 0, 12));
        }
      } else {
        state.comparePreset = id;
        const s = parseISO(state.currentRange.start);
        const e = parseISO(state.currentRange.end);
        const span = Math.max(1, Math.round((e - s) / 86400000) + 1);
        if (id === 'previous') {
          const prev = EnkaptaStats.getPreviousRange(state.currentRange.start, state.currentRange.end);
          state.draftStart = prev.start;
          state.draftEnd = prev.end;
        } else if (id === 'prev_month') {
          const cs = new Date(s.getFullYear(), s.getMonth() - 1, s.getDate(), 12);
          state.draftStart = EnkaptaStats.toISODate(cs);
          state.draftEnd = EnkaptaStats.toISODate(new Date(cs.getTime() + (span - 1) * 86400000));
        } else if (id === 'prev_year') {
          state.draftStart = EnkaptaStats.toISODate(new Date(s.getFullYear() - 1, s.getMonth(), s.getDate(), 12));
          state.draftEnd = EnkaptaStats.toISODate(new Date(e.getFullYear() - 1, e.getMonth(), e.getDate(), 12));
        }
      }

      state.draftPickingEnd = false;
      const endDate = parseISO(state.draftEnd);
      state.calYear = endDate.getFullYear();
      state.calMonth = endDate.getMonth();
      renderSheet();
    }

    function pickDay(iso) {
      if (state.sheetMode === 'range') state.currentPreset = 'custom';
      else state.comparePreset = 'custom';

      if (!state.draftPickingEnd) {
        state.draftStart = iso;
        state.draftEnd = iso;
        state.draftPickingEnd = true;
      } else {
        if (iso < state.draftStart) {
          state.draftEnd = state.draftStart;
          state.draftStart = iso;
        } else {
          state.draftEnd = iso;
        }
        state.draftPickingEnd = false;
      }
      renderSheet();
    }

    function onDateInput(which, val) {
      if (!val) return;
      if (which === 'start') {
        state.draftStart = val;
        if (state.draftStart > state.draftEnd) state.draftEnd = val;
      } else {
        state.draftEnd = val;
        if (state.draftEnd < state.draftStart) state.draftStart = val;
      }
      const d = parseISO(val);
      state.calYear = d.getFullYear();
      state.calMonth = d.getMonth();
      renderSheet();
    }

    function apply() {
      const s = state.draftStart <= state.draftEnd ? state.draftStart : state.draftEnd;
      const e = state.draftStart <= state.draftEnd ? state.draftEnd : state.draftStart;

      if (state.sheetMode === 'range') {
        state.currentRange = { start: s, end: e };
        if (state.compareEnabled && state.comparePreset === 'previous') {
          state.compareRange = EnkaptaStats.getPreviousRange(s, e);
        }
      } else {
        state.compareRange = { start: s, end: e };
        state.compareEnabled = true;
      }
      save();
      close();
      if (onChange) onChange();
    }

    // Expose standard onclick handlers used by bottom-sheet markup
    global.openDateSheet = open;
    global.closeDateSheet = close;
    global.clearCompare = clearCompare;
    global.shiftCalMonth = shiftMonth;
    global.selectPreset = selectPreset;
    global.pickCalDay = pickDay;
    global.onSheetDateInput = onDateInput;
    global.applyDateSheet = apply;

    return {
      state,
      load,
      save,
      syncControlPills,
      getBaselineRange() {
        return state.compareEnabled
          ? state.compareRange
          : EnkaptaStats.getPreviousRange(state.currentRange.start, state.currentRange.end);
      }
    };
  }

  async function runPdfExport({ kind, doc, filename, shareTitle, whatsappMessage, onClose }) {
    try {
      if (kind === 'download') {
        doc.save(filename);
        if (onClose) onClose();
        showToast('Reporte PDF descargado');
      } else if (kind === 'preview') {
        window.open(URL.createObjectURL(doc.output('blob')), '_blank', 'noopener,noreferrer');
      } else if (kind === 'share') {
        const file = new File([doc.output('blob')], filename, { type: 'application/pdf' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: shareTitle || 'Estadísticas Enkapta', files: [file] });
          if (onClose) onClose();
          showToast('PDF compartido');
        } else {
          doc.save(filename);
          if (onClose) onClose();
          showToast('PDF descargado listo para compartir');
        }
      } else if (kind === 'whatsapp') {
        doc.save(filename);
        window.open(`https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`, '_blank', 'noopener,noreferrer');
        if (onClose) onClose();
        showToast('PDF descargado · WhatsApp abierto');
      }
    } catch (e) {
      showToast('No se pudo generar el PDF');
    }
  }

  global.EnkaptaMobileStats = {
    resolveCover,
    parseISO,
    fmtCompact,
    showToast,
    applyDelta,
    alignValues,
    createDateController,
    runPdfExport
  };
})(window);
