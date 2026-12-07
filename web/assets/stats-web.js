/* ==========================================================================
   Enkapta Web — Shared Stats Dashboard Utilities
   Used by: web/estadisticas.html, web/estadisticas-propiedad.html
   ========================================================================== */
(function (global) {
  function applyDelta(el, val, suffix = '%') {
    if (!el) return;
    const n = Number(val) || 0;
    if (n === 0) {
      el.className = 'font-semibold text-gray-500';
      el.textContent = `0.0${suffix}`;
      return;
    }
    const positive = n > 0;
    el.className = positive ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-600';
    el.textContent = `${positive ? '+' : '-'}${Math.abs(n).toFixed(1)}${suffix}`;
  }

  let toastHideTimer = null;
  let toastRemoveTimer = null;
  function showToast(msg) {
    const toast = document.getElementById('toast-notification');
    const msgEl = document.getElementById('toast-message');
    if (!toast || !msgEl) return;

    clearTimeout(toastHideTimer);
    clearTimeout(toastRemoveTimer);
    msgEl.textContent = msg;
    toast.classList.remove('hidden');

    setTimeout(() => {
      toast.classList.remove('translate-y-4', 'opacity-0');
      toast.classList.add('translate-y-0', 'opacity-100');
    }, 10);

    toastHideTimer = setTimeout(() => {
      toast.classList.remove('translate-y-0', 'opacity-100');
      toast.classList.add('translate-y-4', 'opacity-0');
      toastRemoveTimer = setTimeout(() => toast.classList.add('hidden'), 300);
    }, 2400);
  }

  function alignSeriesValues(targetLen, sourceSeries, metricKey) {
    if (!sourceSeries || !sourceSeries.length) return Array(targetLen).fill(0);
    if (sourceSeries.length === targetLen) {
      return sourceSeries.map((pt) => pt[metricKey] || 0);
    }
    const out = [];
    for (let i = 0; i < targetLen; i++) {
      const idx = Math.min(
        sourceSeries.length - 1,
        Math.round((i / Math.max(1, targetLen - 1)) * (sourceSeries.length - 1))
      );
      out.push(sourceSeries[idx][metricKey] || 0);
    }
    return out;
  }

  function bindMobileMenu() {
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileBtn && mobileMenu) {
      mobileBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
    }
  }

  global.EnkaptaWebStats = {
    applyDelta,
    showToast,
    alignSeriesValues,
    bindMobileMenu
  };
})(window);
