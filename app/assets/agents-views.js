/* ==========================================================================
   Enkapta App — Agentes "Lista & Fichas" Renderer
   Syncs live with all Agentes filters in app/explorar.html
   ========================================================================== */
(function (global) {
  const PORTFOLIO_THUMBS = [
    ['assets/properties/prop-1.jpg', 'assets/properties/prop-2.png', 'assets/properties/prop-3.jpg'],
    ['assets/replica/prop-oasis.png', 'assets/properties/prop-1.jpg', 'assets/properties/prop-3.jpg'],
    ['assets/properties/prop-2.png', 'assets/properties/prop-3.jpg', 'assets/replica/prop-oasis.png'],
    ['assets/properties/prop-3.jpg', 'assets/replica/prop-oasis.png', 'assets/properties/prop-1.jpg']
  ];

  function extractVisibleAgents() {
    const rows = Array.from(document.querySelectorAll('#view-agents .agent-row'));
    return rows
      .map((row, idx) => {
        if (row.style.display === 'none') return null;
        const name = (row.querySelector('.agent-name')?.textContent || '').trim();
        const rawRole = (row.querySelector('.agent-role')?.textContent || '').trim();
        const parts = rawRole.split('·').map((s) => s.trim()).filter(Boolean);
        const roleType = parts[0] || 'Agente';
        const location = parts[1] || 'Venezuela';
        const specialty = parts[2] || 'Venta y Alquiler';
        const countText = (row.querySelector('.agent-count')?.textContent || '').trim();
        const countNum = parseInt(countText.replace(/[^\d]/g, ''), 10) || 0;
        const avatar = row.querySelector('.agent-avatar img')?.getAttribute('src') || 'assets/realtors/carlos.jpg';
        const thumbs = PORTFOLIO_THUMBS[idx % PORTFOLIO_THUMBS.length];
        return { name, roleType, location, specialty, countText, countNum, avatar, thumbs };
      })
      .filter(Boolean);
  }

  function renderCards() {
    const container = document.getElementById('view-agents-cards');
    if (!container) return 0;

    const agents = extractVisibleAgents();
    if (!agents.length) {
      container.innerHTML = '<div class="agents-cards-empty">No encontramos agentes con los filtros seleccionados.</div>';
      return 0;
    }

    container.innerHTML = agents.map((a) => {
      const remaining = Math.max(0, a.countNum - 3);
      const waMsg = encodeURIComponent(`Hola ${a.name}, te encontré en Enkapta y quisiera asesoría inmobiliaria.`);

      return `
        <article class="agent-ficha-card" onclick="if (!event.target.closest('a') && !event.target.closest('button')) window.location.href='perfil-realtor.html'">
          <div class="ficha-collage">
            <div class="ficha-top-badges">
              <span class="ficha-role-pill">${a.roleType}</span>
              <span class="ficha-stock-pill">${a.countText}</span>
            </div>
            <div class="ficha-collage-hero">
              <img src="${a.thumbs[0]}" alt="Portafolio de ${a.name}">
            </div>
            <div class="ficha-collage-stack">
              <div class="ficha-collage-tile">
                <img src="${a.thumbs[1]}" alt="Propiedad de ${a.name}">
              </div>
              <div class="ficha-collage-tile">
                <img src="${a.thumbs[2]}" alt="Propiedad de ${a.name}">
                ${remaining > 0 ? `<span class="ficha-thumb-more">+${remaining}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="ficha-body">
            <div class="ficha-avatar-bar">
              <div class="ficha-avatar-wrap">
                <img src="${a.avatar}" alt="${a.name}" class="ficha-avatar">
              </div>
              <div class="ficha-quick-actions">
                <a href="tel:+584248407372" class="ficha-contact-btn" title="Llamar a ${a.name}" onclick="event.stopPropagation()">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                </a>
                <a href="https://wa.me/584248407372?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="ficha-contact-btn" title="Escribir por WhatsApp" onclick="event.stopPropagation()">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                </a>
              </div>
            </div>

            <div class="ficha-name-row">
              <span class="ficha-name">${a.name}</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FF7900" stroke-width="2.4" style="flex-shrink:0;" aria-label="Verificado">
                <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
            </div>

            <div class="ficha-meta-row">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FF7900" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">
                <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              <span class="ficha-meta-text">${a.location} <span class="ficha-meta-dot">·</span> ${a.specialty}</span>
            </div>
          </div>

          <a href="perfil-realtor.html" class="ficha-footer" onclick="event.stopPropagation()">
            <span class="ficha-footer-label">Ver perfil y propiedades</span>
            <span class="ficha-footer-arrow" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </span>
          </a>
        </article>
      `;
    }).join('');

    return agents.length;
  }

  global.EnkaptaAgentsCards = { renderCards };
})(window);
