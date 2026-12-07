/* ==========================================================================
   Enkapta App — Agentes Grid & Interactive Map Controller
   Syncs live with all Agentes filters in app/explorar.html
   ========================================================================== */
(function (global) {
  // Real coordinates for each Enkapta verified agent / agency across Venezuela
  const AGENT_GEO_CATALOG = {
    'milla de oro.ve': { lat: 10.4810, lng: -66.8580, zone: 'Las Mercedes, Miranda' },
    'lic. carlos mendoza': { lat: 10.4960, lng: -66.8490, zone: 'Altamira, Caracas' },
    'lolimar pérez': { lat: 10.4910, lng: -66.8630, zone: 'El Rosal, Caracas' },
    'idania carvallo': { lat: 10.4990, lng: -66.8830, zone: 'Plaza Venezuela, Caracas' },
    'lic. elena ramos': { lat: 10.4690, lng: -66.8650, zone: 'Valle Arriba, Caracas' },
    'josé rafael ravelo': { lat: 10.4310, lng: -66.8240, zone: 'La Lagunita, Miranda' },
    'jessica dueñas': { lat: 10.1945, lng: -64.6962, zone: 'Lechería, Anzoátegui' },
    'jose mujica': { lat: 10.0647, lng: -69.3570, zone: 'Barquisimeto, Lara' },
    'rubí soto': { lat: 10.5015, lng: -66.8425, zone: 'Los Palos Grandes, Miranda' },
    'projects group': { lat: 10.4495, lng: -66.8740, zone: 'Santa Fe, Miranda' }
  };

  let leafletMap = null;
  let markerLayer = null;
  let markerMap = {};
  let currentAgents = [];
  let selectedAgentId = null;
  let activeZone = 'caracas';

  function extractAgentsFromDOM() {
    const rows = Array.from(document.querySelectorAll('#view-agents .agent-row'));
    return rows.map((row, idx) => {
      const name = (row.querySelector('.agent-name')?.textContent || '').trim();
      const roleText = (row.querySelector('.agent-role')?.textContent || '').trim();
      const countText = (row.querySelector('.agent-count')?.textContent || '').trim();
      const countNum = parseInt(countText.replace(/[^\d]/g, ''), 10) || 0;
      const avatar = row.querySelector('.agent-avatar img')?.getAttribute('src') || 'assets/realtors/carlos.jpg';
      const geo = AGENT_GEO_CATALOG[name.toLowerCase()] || {
        lat: 10.488 + (idx * 0.008),
        lng: -66.86 + ((idx % 3) * 0.01),
        zone: (row.getAttribute('data-location') || 'Venezuela')
      };

      return {
        id: `agent-${idx}`,
        name,
        roleText,
        shortRole: roleText.split('·').slice(0, 2).join('·').trim() || roleText,
        countText,
        countNum,
        avatar,
        lat: geo.lat,
        lng: geo.lng,
        zone: geo.zone,
        visible: row.style.display !== 'none'
      };
    });
  }

  function ensureMapInstance() {
    const el = document.getElementById('agents-leaflet-map');
    if (!el || typeof L === 'undefined') return null;

    if (!leafletMap) {
      leafletMap = L.map(el, {
        center: [10.482, -66.858],
        zoom: 12,
        zoomControl: false,
        attributionControl: true
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19
      }).addTo(leafletMap);

      L.control.zoom({ position: 'topright' }).addTo(leafletMap);
      markerLayer = L.layerGroup().addTo(leafletMap);

      leafletMap.on('click', () => closePreview());
    }

    setTimeout(() => {
      if (leafletMap) leafletMap.invalidateSize();
    }, 60);

    return leafletMap;
  }

  function createAgentIcon(agent, isSelected) {
    return L.divIcon({
      className: 'agent-pin-wrapper',
      iconSize: [52, 54],
      iconAnchor: [26, 52],
      html: `
        <div class="agent-map-pin ${isSelected ? 'selected' : ''}" data-pin-id="${agent.id}">
          <div class="agent-pin-bubble">
            <img src="${agent.avatar}" alt="${agent.name}">
          </div>
          <span class="agent-pin-badge">${agent.countNum}</span>
          <span class="agent-pin-pointer"></span>
        </div>
      `
    });
  }

  function updatePinSelectionStyles() {
    currentAgents.forEach((a) => {
      const m = markerMap[a.id];
      if (!m) return;
      const isSel = a.id === selectedAgentId;
      m.setIcon(createAgentIcon(a, isSel));
      m.setZIndexOffset(isSel ? 1000 : 100);
    });
  }

  function selectAgent(agentId, panToPin = true) {
    const agent = currentAgents.find((a) => a.id === agentId);
    if (!agent) return;
    selectedAgentId = agent.id;
    updatePinSelectionStyles();

    if (panToPin && leafletMap) {
      leafletMap.flyTo([agent.lat - 0.008, agent.lng], Math.max(leafletMap.getZoom(), 13), {
        duration: 0.45
      });
    }

    const card = document.getElementById('agent-map-preview');
    if (!card) return;

    document.getElementById('amp-avatar').src = agent.avatar;
    document.getElementById('amp-name').textContent = agent.name;
    document.getElementById('amp-meta').textContent = agent.roleText;
    document.getElementById('amp-zone').textContent = `${agent.zone} · ${agent.countText}`;

    const waBtn = document.getElementById('amp-wa-btn');
    if (waBtn) {
      const msg = `Hola ${agent.name}, te vi en el mapa de agentes de Enkapta y quisiera asesoría inmobiliaria.`;
      waBtn.href = `https://wa.me/584248407372?text=${encodeURIComponent(msg)}`;
    }

    card.classList.add('open');
  }

  function closePreview() {
    selectedAgentId = null;
    updatePinSelectionStyles();
    const card = document.getElementById('agent-map-preview');
    if (card) card.classList.remove('open');
  }

  function focusZone(zone) {
    activeZone = zone;
    document.querySelectorAll('.map-zone-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-zone') === zone);
    });

    const map = ensureMapInstance();
    if (!map) return;

    if (zone === 'caracas') {
      map.flyTo([10.478, -66.856], 12, { duration: 0.5 });
    } else {
      fitVisibleAgents();
    }
  }

  function fitVisibleAgents() {
    const map = ensureMapInstance();
    if (!map) return;
    if (!currentAgents.length) {
      map.flyTo([10.48, -66.86], 11, { duration: 0.4 });
      return;
    }
    if (currentAgents.length === 1) {
      map.flyTo([currentAgents[0].lat, currentAgents[0].lng], 13, { duration: 0.45 });
      return;
    }
    const bounds = L.latLngBounds(currentAgents.map((a) => [a.lat, a.lng]));
    map.fitBounds(bounds, { padding: [55, 55], maxZoom: 13 });
  }

  function renderMap(agents, shouldFit = false) {
    const map = ensureMapInstance();
    if (!map || !markerLayer) return;

    markerLayer.clearLayers();
    markerMap = {};

    agents.forEach((agent) => {
      const marker = L.marker([agent.lat, agent.lng], {
        icon: createAgentIcon(agent, agent.id === selectedAgentId)
      });
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        selectAgent(agent.id, true);
      });
      marker.addTo(markerLayer);
      markerMap[agent.id] = marker;
    });

    if (selectedAgentId && !agents.some((a) => a.id === selectedAgentId)) {
      closePreview();
    }

    if (shouldFit) {
      if (activeZone === 'caracas' && agents.some((a) => a.lng < -66.7 && a.lng > -67.0)) {
        map.setView([10.478, -66.856], 12);
      } else {
        fitVisibleAgents();
      }
    }
  }

  function syncViews({ activeMode, fitMap = false } = {}) {
    const allAgents = extractAgentsFromDOM();
    currentAgents = allAgents.filter((a) => a.visible);

    if (activeMode === 'map') {
      renderMap(currentAgents, fitMap);
      if (!selectedAgentId && currentAgents.length > 0 && fitMap) {
        selectAgent(currentAgents[0].id, false);
      }
    }

    return currentAgents.length;
  }

  global.EnkaptaAgentsViews = {
    syncViews,
    selectAgent,
    closePreview,
    focusZone,
    fitVisibleAgents
  };
})(window);
