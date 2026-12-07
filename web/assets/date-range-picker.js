// Enkapta Interactive Calendar Date-Range & Period Comparison Picker
(function (global) {
  const MONTHS_FULL = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

  function toISO(d) {
    const dt = new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseISO(iso) {
    if (!iso) return new Date();
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  }

  function diffDaysInclusive(startISO, endISO) {
    const s = parseISO(startISO);
    const e = parseISO(endISO);
    return Math.max(1, Math.round(Math.abs(e - s) / 86400000) + 1);
  }

  function fmtRangeShort(startISO, endISO) {
    const s = parseISO(startISO);
    const e = parseISO(endISO);
    if (s.getFullYear() === e.getFullYear()) {
      return `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]}, ${e.getFullYear()}`;
    }
    return `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]} ${s.getFullYear()} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
  }

  function fmtRangeCompact(startISO, endISO) {
    const s = parseISO(startISO);
    const e = parseISO(endISO);
    return `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]}`;
  }

  function getPresetDates(presetId) {
    const today = new Date();
    const todayISO = toISO(today);
    if (presetId === '7d') {
      const s = new Date(today.getTime() - 6 * 86400000);
      return { start: toISO(s), end: todayISO };
    }
    if (presetId === '14d') {
      const s = new Date(today.getTime() - 13 * 86400000);
      return { start: toISO(s), end: todayISO };
    }
    if (presetId === '30d') {
      const s = new Date(today.getTime() - 29 * 86400000);
      return { start: toISO(s), end: todayISO };
    }
    if (presetId === '90d') {
      const s = new Date(today.getTime() - 89 * 86400000);
      return { start: toISO(s), end: todayISO };
    }
    if (presetId === 'this_month') {
      const s = new Date(today.getFullYear(), today.getMonth(), 1, 12, 0, 0);
      return { start: toISO(s), end: todayISO };
    }
    if (presetId === 'last_month') {
      const s = new Date(today.getFullYear(), today.getMonth() - 1, 1, 12, 0, 0);
      const e = new Date(today.getFullYear(), today.getMonth(), 0, 12, 0, 0);
      return { start: toISO(s), end: toISO(e) };
    }
    return getPresetDates('30d');
  }

  function getCompareDates(baseRange, mode) {
    const s = parseISO(baseRange.start);
    const e = parseISO(baseRange.end);
    const span = Math.max(1, Math.round((e - s) / 86400000) + 1);

    if (mode === 'prev_month') {
      const cs = new Date(s.getFullYear(), s.getMonth() - 1, s.getDate(), 12, 0, 0);
      const ce = new Date(cs.getTime() + (span - 1) * 86400000);
      return { start: toISO(cs), end: toISO(ce) };
    }
    if (mode === 'prev_year') {
      const cs = new Date(s.getFullYear() - 1, s.getMonth(), s.getDate(), 12, 0, 0);
      const ce = new Date(e.getFullYear() - 1, e.getMonth(), e.getDate(), 12, 0, 0);
      return { start: toISO(cs), end: toISO(ce) };
    }
    // Default: immediately preceding period of same length
    const ce = new Date(s.getTime() - 86400000);
    const cs = new Date(ce.getTime() - (span - 1) * 86400000);
    return { start: toISO(cs), end: toISO(ce) };
  }

  function buildMonthMatrix(year, month) {
    const first = new Date(year, month, 1, 12, 0, 0);
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(toISO(new Date(year, month, d, 12, 0, 0)));
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }

  const STORAGE_KEY = 'enkapta_stats_date_state_v1';

  function loadSavedState() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.range && parsed.range.start && parsed.range.end) {
        return parsed;
      }
    } catch (e) {}
    return null;
  }

  function persistState(state) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        range: state.range,
        preset: state.preset,
        compareEnabled: Boolean(state.compareEnabled),
        comparePreset: state.comparePreset || 'previous',
        compareRange: state.compareRange || null
      }));
    } catch (e) {}
  }

  function mount(containerEl, options) {
    if (!containerEl) return null;
    const opts = options || {};
    const onChange = typeof opts.onChange === 'function' ? opts.onChange : function () {};

    const saved = opts.disablePersistence ? null : loadSavedState();
    const initialRange = (saved && saved.range) || opts.initialRange || getPresetDates('30d');
    const initialComparePreset = (saved && saved.comparePreset) || 'previous';
    const initialCompareRange = (saved && saved.compareRange && saved.compareRange.start && saved.compareRange.end)
      ? saved.compareRange
      : getCompareDates(initialRange, initialComparePreset);

    const state = {
      range: { ...initialRange },
      preset: (saved && saved.preset) || opts.initialPreset || '30d',
      compareEnabled: saved ? Boolean(saved.compareEnabled) : Boolean(opts.initialCompareEnabled),
      comparePreset: initialComparePreset,
      compareRange: { ...initialCompareRange },

      // Popover UI state
      openPanel: null, // 'range' | 'compare' | null
      draftStart: initialRange.start,
      draftEnd: initialRange.end,
      pickingEnd: false,
      viewYear: parseISO(initialRange.end).getFullYear(),
      viewMonth: parseISO(initialRange.end).getMonth(),

      compDraftStart: initialCompareRange.start,
      compDraftEnd: initialCompareRange.end,
      compPickingEnd: false,
      compViewYear: parseISO(initialCompareRange.end).getFullYear(),
      compViewMonth: parseISO(initialCompareRange.end).getMonth()
    };

    const todayISO = toISO(new Date());

    function emitChange() {
      persistState(state);
      onChange({
        range: { ...state.range },
        preset: state.preset,
        compareEnabled: state.compareEnabled,
        compareRange: state.compareEnabled ? { ...state.compareRange } : null,
        rangeLabel: fmtRangeShort(state.range.start, state.range.end),
        compareLabel: state.compareEnabled ? fmtRangeShort(state.compareRange.start, state.compareRange.end) : ''
      });
    }

    function openRangePopover() {
      if (state.openPanel === 'range') {
        state.openPanel = null;
      } else {
        state.openPanel = 'range';
        state.draftStart = state.range.start;
        state.draftEnd = state.range.end;
        state.pickingEnd = false;
        const endD = parseISO(state.range.end);
        state.viewYear = endD.getFullYear();
        state.viewMonth = endD.getMonth();
      }
      render();
    }

    function openComparePopover() {
      if (state.openPanel === 'compare') {
        state.openPanel = null;
      } else {
        state.openPanel = 'compare';
        if (!state.compareEnabled) {
          state.comparePreset = 'previous';
          state.compareRange = getCompareDates(state.range, 'previous');
        }
        state.compDraftStart = state.compareRange.start;
        state.compDraftEnd = state.compareRange.end;
        state.compPickingEnd = false;
        const endD = parseISO(state.compareRange.end);
        state.compViewYear = endD.getFullYear();
        state.compViewMonth = endD.getMonth();
      }
      render();
    }

    function renderCalendarGrid(year, month, startISO, endISO, accentTheme, targetKind) {
      const cells = buildMonthMatrix(year, month);
      const s = startISO && endISO ? (startISO <= endISO ? startISO : endISO) : startISO;
      const e = startISO && endISO ? (startISO <= endISO ? endISO : startISO) : startISO;

      const isOrange = accentTheme === 'orange';
      const activeEndClass = isOrange
        ? 'bg-primary text-white font-bold'
        : 'bg-gray-900 text-white font-bold';
      const inRangeClass = isOrange
        ? 'bg-primary-light text-primary font-semibold'
        : 'bg-gray-100 text-gray-900 font-semibold';

      return `
        <div class="select-none">
          <div class="flex items-center justify-between mb-2.5">
            <button type="button" data-action="prev-month" data-kind="${targetKind}" class="w-7 h-7 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 inline-flex items-center justify-center text-gray-600 transition-colors cursor-pointer" aria-label="Mes anterior">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
            </button>
            <span class="text-xs font-bold text-gray-900">${MONTHS_FULL[month]} ${year}</span>
            <button type="button" data-action="next-month" data-kind="${targetKind}" class="w-7 h-7 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 inline-flex items-center justify-center text-gray-600 transition-colors cursor-pointer" aria-label="Mes siguiente">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
          </div>

          <div class="grid grid-cols-7 gap-0.5 text-center mb-1">
            ${WEEKDAYS.map(w => `<span class="text-[10px] font-semibold text-gray-400 py-1">${w}</span>`).join('')}
          </div>

          <div class="grid grid-cols-7 gap-y-0.5 text-center">
            ${cells.map(iso => {
              if (!iso) return `<span class="h-8"></span>`;
              const dayNum = Number(iso.split('-')[2]);
              const isStart = iso === s;
              const isEnd = iso === e;
              const isBetween = s && e && iso > s && iso < e;
              const isFuture = iso > todayISO;
              const isToday = iso === todayISO;

              let cls = 'h-8 w-full text-xs flex items-center justify-center transition-colors cursor-pointer ';
              if (isStart && isEnd) {
                cls += `rounded-lg ${activeEndClass}`;
              } else if (isStart) {
                cls += `rounded-l-lg ${activeEndClass}`;
              } else if (isEnd) {
                cls += `rounded-r-lg ${activeEndClass}`;
              } else if (isBetween) {
                cls += `${inRangeClass}`;
              } else if (isFuture) {
                cls += 'rounded-lg text-gray-300 hover:bg-gray-50';
              } else {
                cls += 'rounded-lg text-gray-700 hover:bg-gray-100 font-medium';
              }

              const todayRing = isToday && !isStart && !isEnd ? ' ring-1 ring-inset ring-gray-300' : '';
              return `<button type="button" data-action="pick-day" data-kind="${targetKind}" data-iso="${iso}" class="${cls}${todayRing}">${dayNum}</button>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    function render() {
      const presets = [
        { id: '7d', label: 'Últimos 7 días' },
        { id: '14d', label: 'Últimos 14 días' },
        { id: '30d', label: 'Últimos 30 días' },
        { id: '90d', label: 'Últimos 90 días' },
        { id: 'this_month', label: 'Este mes' },
        { id: 'last_month', label: 'Mes pasado' }
      ];

      const draftDays = diffDaysInclusive(state.draftStart, state.draftEnd);
      const compDraftDays = diffDaysInclusive(state.compDraftStart, state.compDraftEnd);

      containerEl.innerHTML = `
        <div class="relative inline-flex items-center gap-2 flex-wrap">
          <!-- TRIGGER 1: CALENDARIO / RANGO DE FECHAS -->
          <div class="relative">
            <button
              type="button"
              data-action="toggle-range"
              class="h-10 px-3.5 rounded-full border ${state.openPanel === 'range' ? 'border-gray-900 ring-2 ring-gray-900/5' : 'border-gray-200 hover:border-gray-300'} bg-white text-xs sm:text-sm font-semibold text-gray-800 inline-flex items-center gap-2 transition-all cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="text-gray-500 shrink-0"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" x2="16" y1="2" y2="6"></line><line x1="8" x2="8" y1="2" y2="6"></line><line x1="3" x2="21" y1="10" y2="10"></line></svg>
              <span class="whitespace-nowrap">${fmtRangeShort(state.range.start, state.range.end)}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="text-gray-400 transition-transform ${state.openPanel === 'range' ? 'rotate-180' : ''}"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </button>

            ${state.openPanel === 'range' ? `
              <div class="absolute left-0 top-12 z-50 rounded-2xl border border-gray-200 bg-white shadow-floating p-4" style="width: 520px; max-width: calc(100vw - 2rem);">
                <div class="flex flex-col sm:flex-row gap-4">
                  <!-- Presets -->
                  <div class="sm:w-36 shrink-0 sm:border-r sm:border-gray-100 sm:pr-3 flex sm:flex-col gap-1 flex-wrap">
                    <span class="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2.5 pb-1">Rangos rápidos</span>
                    ${presets.map(pr => `
                      <button
                        type="button"
                        data-action="select-preset"
                        data-preset="${pr.id}"
                        class="text-left px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors cursor-pointer ${state.preset === pr.id ? 'bg-gray-900 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100 font-medium'}"
                      >${pr.label}</button>
                    `).join('')}
                  </div>

                  <!-- Calendario interactivo + inputs -->
                  <div class="flex-1 min-w-0 space-y-3">
                    ${renderCalendarGrid(state.viewYear, state.viewMonth, state.draftStart, state.draftEnd, 'orange', 'range')}

                    <div class="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-gray-100">
                      <label class="block">
                        <span class="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Desde</span>
                        <input type="date" data-input="range-start" value="${state.draftStart}" max="${todayISO}" class="w-full h-9 px-2 rounded-lg border border-gray-200 text-[11px] font-medium text-gray-800 focus:outline-none focus:border-primary">
                      </label>
                      <label class="block">
                        <span class="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Hasta</span>
                        <input type="date" data-input="range-end" value="${state.draftEnd}" max="${todayISO}" class="w-full h-9 px-2 rounded-lg border border-gray-200 text-[11px] font-medium text-gray-800 focus:outline-none focus:border-primary">
                      </label>
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-gray-100">
                  <span class="text-[11px] text-gray-500 font-medium">
                    ${state.pickingEnd ? 'Haz clic en la fecha final' : `${draftDays} ${draftDays === 1 ? 'día' : 'días'} seleccionados`}
                  </span>
                  <div class="flex items-center gap-2">
                    <button type="button" data-action="close-popover" class="h-8 px-3 rounded-full text-xs font-semibold text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer">Cancelar</button>
                    <button type="button" data-action="apply-range" class="h-8 px-4 rounded-full bg-gray-900 hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer">Aplicar</button>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>

          <!-- TRIGGER 2: BOTÓN COMPARAR (FECHA VS FECHA) -->
          <div class="sm:relative inline-flex items-center">
            <button
              type="button"
              data-action="toggle-compare"
              class="h-10 px-3.5 rounded-full border ${
                state.compareEnabled
                  ? 'border-gray-900 bg-gray-900 text-white hover:bg-black'
                  : (state.openPanel === 'compare' ? 'border-gray-900 bg-white text-gray-900' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300')
              } text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${state.compareEnabled ? 'text-primary-soft' : 'text-gray-500'}"><path d="m16 3 4 4-4 4"></path><path d="M20 7H4"></path><path d="m8 21-4-4 4-4"></path><path d="M4 17h16"></path></svg>
              <span class="whitespace-nowrap">
                ${state.compareEnabled ? `vs ${fmtRangeCompact(state.compareRange.start, state.compareRange.end)}` : 'Comparar'}
              </span>
            </button>

            ${state.compareEnabled ? `
              <button
                type="button"
                data-action="clear-compare"
                title="Quitar comparación"
                class="ml-1 w-7 h-7 rounded-full border border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-500 hover:text-gray-900 inline-flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Quitar comparación"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            ` : ''}

            ${state.openPanel === 'compare' ? `
              <div class="absolute left-0 top-12 z-50 rounded-2xl border border-gray-200 bg-white shadow-floating p-4" style="width: 520px; max-width: calc(100vw - 2rem);">
                <div class="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-100">
                  <div>
                    <div class="text-xs font-bold text-gray-900">Comparar fechas</div>
                    <div class="text-[11px] text-gray-400 mt-0.5">
                      Actual: <span class="font-semibold text-gray-700">${fmtRangeShort(state.range.start, state.range.end)}</span>
                    </div>
                  </div>
                  <span class="text-[11px] font-semibold text-gray-500 px-2 py-0.5 rounded-md bg-gray-100">vs Período B</span>
                </div>

                <div class="flex flex-col sm:flex-row gap-4">
                  <!-- Atajos de comparación -->
                  <div class="sm:w-36 shrink-0 sm:border-r sm:border-gray-100 sm:pr-3 flex sm:flex-col gap-1 flex-wrap">
                    <span class="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2.5 pb-1">Comparar con</span>
                    ${[
                      { id: 'previous', label: 'Período anterior' },
                      { id: 'prev_month', label: 'Mes anterior' },
                      { id: 'prev_year', label: 'Año anterior' }
                    ].map(cp => `
                      <button
                        type="button"
                        data-action="select-compare-preset"
                        data-cpreset="${cp.id}"
                        class="text-left px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors cursor-pointer ${state.comparePreset === cp.id ? 'bg-gray-900 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100 font-medium'}"
                      >${cp.label}</button>
                    `).join('')}
                  </div>

                  <!-- Calendario interactivo Período B -->
                  <div class="flex-1 min-w-0 space-y-3">
                    ${renderCalendarGrid(state.compViewYear, state.compViewMonth, state.compDraftStart, state.compDraftEnd, 'slate', 'compare')}

                    <div class="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-gray-100">
                      <label class="block">
                        <span class="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Desde (vs)</span>
                        <input type="date" data-input="comp-start" value="${state.compDraftStart}" max="${todayISO}" class="w-full h-9 px-2 rounded-lg border border-gray-200 text-[11px] font-medium text-gray-800 focus:outline-none focus:border-gray-900">
                      </label>
                      <label class="block">
                        <span class="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Hasta (vs)</span>
                        <input type="date" data-input="comp-end" value="${state.compDraftEnd}" max="${todayISO}" class="w-full h-9 px-2 rounded-lg border border-gray-200 text-[11px] font-medium text-gray-800 focus:outline-none focus:border-gray-900">
                      </label>
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-gray-100">
                  <span class="text-[11px] text-gray-500 font-medium">
                    ${state.compPickingEnd ? 'Haz clic en la fecha final' : `${compDraftDays} ${compDraftDays === 1 ? 'día' : 'días'} a comparar`}
                  </span>
                  <div class="flex items-center gap-2">
                    ${state.compareEnabled ? `<button type="button" data-action="clear-compare" class="h-8 px-3 rounded-full text-xs font-semibold text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer">Quitar</button>` : `<button type="button" data-action="close-popover" class="h-8 px-3 rounded-full text-xs font-semibold text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer">Cancelar</button>`}
                    <button type="button" data-action="apply-compare" class="h-8 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer">Aplicar comparación</button>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    // Event delegation inside containerEl
    containerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');

      if (action === 'toggle-range') {
        openRangePopover();
        return;
      }
      if (action === 'toggle-compare') {
        openComparePopover();
        return;
      }
      if (action === 'close-popover') {
        state.openPanel = null;
        render();
        return;
      }
      if (action === 'select-preset') {
        const presetId = btn.getAttribute('data-preset');
        const next = getPresetDates(presetId);
        state.preset = presetId;
        state.draftStart = next.start;
        state.draftEnd = next.end;
        state.pickingEnd = false;
        const endD = parseISO(next.end);
        state.viewYear = endD.getFullYear();
        state.viewMonth = endD.getMonth();
        // Live apply while keeping calendar open so user sees dates highlighted
        state.range = { ...next };
        if (state.compareEnabled && state.comparePreset !== 'custom') {
          state.compareRange = getCompareDates(state.range, state.comparePreset);
        }
        render();
        emitChange();
        return;
      }
      if (action === 'select-compare-preset') {
        const cp = btn.getAttribute('data-cpreset');
        const next = getCompareDates(state.range, cp);
        state.comparePreset = cp;
        state.compDraftStart = next.start;
        state.compDraftEnd = next.end;
        state.compPickingEnd = false;
        const endD = parseISO(next.end);
        state.compViewYear = endD.getFullYear();
        state.compViewMonth = endD.getMonth();
        render();
        return;
      }
      if (action === 'prev-month' || action === 'next-month') {
        const kind = btn.getAttribute('data-kind');
        const delta = action === 'prev-month' ? -1 : 1;
        if (kind === 'range') {
          const d = new Date(state.viewYear, state.viewMonth + delta, 1);
          state.viewYear = d.getFullYear();
          state.viewMonth = d.getMonth();
        } else {
          const d = new Date(state.compViewYear, state.compViewMonth + delta, 1);
          state.compViewYear = d.getFullYear();
          state.compViewMonth = d.getMonth();
        }
        render();
        return;
      }
      if (action === 'pick-day') {
        const kind = btn.getAttribute('data-kind');
        const iso = btn.getAttribute('data-iso');
        if (!iso) return;
        if (kind === 'range') {
          state.preset = 'custom';
          if (!state.pickingEnd) {
            state.draftStart = iso;
            state.draftEnd = iso;
            state.pickingEnd = true;
          } else {
            if (iso < state.draftStart) {
              state.draftEnd = state.draftStart;
              state.draftStart = iso;
            } else {
              state.draftEnd = iso;
            }
            state.pickingEnd = false;
          }
        } else {
          state.comparePreset = 'custom';
          if (!state.compPickingEnd) {
            state.compDraftStart = iso;
            state.compDraftEnd = iso;
            state.compPickingEnd = true;
          } else {
            if (iso < state.compDraftStart) {
              state.compDraftEnd = state.compDraftStart;
              state.compDraftStart = iso;
            } else {
              state.compDraftEnd = iso;
            }
            state.compPickingEnd = false;
          }
        }
        render();
        return;
      }
      if (action === 'apply-range') {
        const s = state.draftStart <= state.draftEnd ? state.draftStart : state.draftEnd;
        const en = state.draftStart <= state.draftEnd ? state.draftEnd : state.draftStart;
        state.range = { start: s, end: en };
        if (state.compareEnabled && state.comparePreset !== 'custom') {
          state.compareRange = getCompareDates(state.range, state.comparePreset);
        }
        state.openPanel = null;
        render();
        emitChange();
        return;
      }
      if (action === 'apply-compare') {
        const s = state.compDraftStart <= state.compDraftEnd ? state.compDraftStart : state.compDraftEnd;
        const en = state.compDraftStart <= state.compDraftEnd ? state.compDraftEnd : state.compDraftStart;
        state.compareRange = { start: s, end: en };
        state.compareEnabled = true;
        state.openPanel = null;
        render();
        emitChange();
        return;
      }
      if (action === 'clear-compare') {
        state.compareEnabled = false;
        state.openPanel = null;
        render();
        emitChange();
      }
    });

    containerEl.addEventListener('change', (e) => {
      const inp = e.target.closest('[data-input]');
      if (!inp) return;
      const type = inp.getAttribute('data-input');
      const val = inp.value;
      if (!val) return;
      if (type === 'range-start') {
        state.preset = 'custom';
        state.draftStart = val;
        if (state.draftStart > state.draftEnd) state.draftEnd = val;
        const d = parseISO(state.draftStart);
        state.viewYear = d.getFullYear();
        state.viewMonth = d.getMonth();
        render();
      } else if (type === 'range-end') {
        state.preset = 'custom';
        state.draftEnd = val;
        if (state.draftEnd < state.draftStart) state.draftStart = val;
        const d = parseISO(state.draftEnd);
        state.viewYear = d.getFullYear();
        state.viewMonth = d.getMonth();
        render();
      } else if (type === 'comp-start') {
        state.comparePreset = 'custom';
        state.compDraftStart = val;
        if (state.compDraftStart > state.compDraftEnd) state.compDraftEnd = val;
        const d = parseISO(state.compDraftStart);
        state.compViewYear = d.getFullYear();
        state.compViewMonth = d.getMonth();
        render();
      } else if (type === 'comp-end') {
        state.comparePreset = 'custom';
        state.compDraftEnd = val;
        if (state.compDraftEnd < state.compDraftStart) state.compDraftStart = val;
        const d = parseISO(state.compDraftEnd);
        state.compViewYear = d.getFullYear();
        state.compViewMonth = d.getMonth();
        render();
      }
    });

    // Outside click & Escape to close popover
    document.addEventListener('click', (e) => {
      if (!state.openPanel) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      if (path.includes(containerEl) || containerEl.contains(e.target)) return;
      state.openPanel = null;
      render();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.openPanel) {
        state.openPanel = null;
        render();
      }
    });

    render();

    return {
      getState: () => ({
        range: { ...state.range },
        compareEnabled: state.compareEnabled,
        compareRange: state.compareEnabled ? { ...state.compareRange } : null
      })
    };
  }

  global.EnkaptaDatePicker = {
    mount,
    loadSavedState,
    getPresetDates,
    getCompareDates,
    fmtRangeShort,
    fmtRangeCompact
  };
})(window);
