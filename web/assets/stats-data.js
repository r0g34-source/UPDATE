// Enkapta Stats & Portfolio Metrics Engine (Custom Date Ranges + Period Comparison)
(function (global) {
  const PLANS = {
    'pixel': { id: 'pixel', name: 'Pixel', label: 'Plan Pixel', quota: 3, monthly: '$8.99/mes', annual: '$7.19/mes', sub: 'Hasta 3 propiedades' },
    'enfoque': { id: 'enfoque', name: 'Enfoque', label: 'Plan Enfoque', quota: 15, monthly: '$19.99/mes', annual: '$15.99/mes', sub: 'Hasta 15 propiedades' },
    'prisma': { id: 'prisma', name: 'Prisma', label: 'Plan Prisma', quota: 50, monthly: '$35.99/mes', annual: '$28.79/mes', sub: 'Hasta 50 propiedades' },
    'vision': { id: 'vision', name: 'Vision', label: 'Plan Vision', quota: 100, monthly: '$50.00/mes', annual: '$40.00/mes', sub: 'Hasta 100 propiedades' }
  };

  const SAMPLE_PROPERTIES = [
    {
      id: 'sample-oficina-plaza-vzla',
      title: 'Oficina Moderna en Plaza Venezuela',
      description: 'Oficina corporativa lista para ocupar en torre empresarial de alto flujo comercial con vista panorámica y planta eléctrica.',
      category: 'Venta',
      type: 'Oficina',
      price: 65000,
      address: 'Blvr. de Sabana Grande, Torre Empresarial, Plaza Venezuela',
      state: 'Distrito Capital',
      municipality: 'Libertador',
      city: 'Caracas',
      sector: 'Plaza Venezuela',
      country: 'Venezuela',
      area: 116,
      rooms: 4,
      baths: 2,
      parking: 2,
      amenities: ['Aire acondicionado', 'Ascensor', 'Seguridad', 'Estacionamiento', 'WiFi'],
      cover: 'assets/properties/prop-2.png',
      galleryCount: 9,
      status: 'active',
      hasTour360: true,
      createdAt: new Date(Date.now() - 24 * 86400000).toISOString(),
      isSample: true
    },
    {
      id: 'sample-apto-las-mercedes',
      title: 'Apartamento Contemporáneo en Las Mercedes',
      description: 'Elegante apartamento con terraza privada, cocina equipada, 2 puestos de estacionamiento y vigilancia 24/7.',
      category: 'Venta',
      type: 'Apartamento',
      price: 185000,
      address: 'Calle París, Res. Parque Las Mercedes',
      state: 'Miranda',
      municipality: 'Baruta',
      city: 'Caracas',
      sector: 'Las Mercedes',
      country: 'Venezuela',
      area: 142,
      rooms: 3,
      baths: 3,
      parking: 2,
      amenities: ['Gimnasio', 'Aire acondicionado', 'Ascensor', 'Seguridad', 'Terraza', 'Estacionamiento'],
      cover: 'assets/properties/fav-apto.jpg',
      galleryCount: 14,
      status: 'active',
      hasTour360: true,
      createdAt: new Date(Date.now() - 19 * 86400000).toISOString(),
      isSample: true
    },
    {
      id: 'sample-penthouse-altamira',
      title: 'Penthouse con Vista al Ávila en Altamira',
      description: 'Amplio penthouse dúplex con terraza panorámica, ascensor privado, planta eléctrica total y acabados de mármol.',
      category: 'Venta',
      type: 'Penthouse',
      price: 320000,
      address: 'Av. San Juan Bosco, Altamira',
      state: 'Miranda',
      municipality: 'Chacao',
      city: 'Caracas',
      sector: 'Altamira',
      country: 'Venezuela',
      area: 268,
      rooms: 4,
      baths: 4,
      parking: 3,
      amenities: ['Ascensor', 'Seguridad', 'Terraza', 'Aire acondicionado', 'Estacionamiento'],
      cover: 'assets/properties/prop-1.jpg',
      galleryCount: 16,
      status: 'active',
      hasTour360: true,
      createdAt: new Date(Date.now() - 32 * 86400000).toISOString(),
      isSample: true
    },
    {
      id: 'sample-local-el-rosal',
      title: 'Local Comercial a Pie de Calle en El Rosal',
      description: 'Local con excelente vitrina comercial, mezzanine operativo y alto tráfico peatonal y vehicular.',
      category: 'Alquiler',
      type: 'Local comercial',
      price: 2400,
      address: 'Av. Tamanaco, El Rosal',
      state: 'Miranda',
      municipality: 'Chacao',
      city: 'Caracas',
      sector: 'El Rosal',
      country: 'Venezuela',
      area: 110,
      rooms: 2,
      baths: 2,
      parking: 2,
      amenities: ['Aire acondicionado', 'Seguridad', 'WiFi', 'Estacionamiento'],
      cover: 'assets/properties/prop-2.png',
      galleryCount: 8,
      status: 'active',
      hasTour360: false,
      createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
      isSample: true
    },
    {
      id: 'sample-townhouse-lagunita',
      title: 'Townhouse Moderno en La Lagunita Country Club',
      description: 'Conjunto cerrado de pocas unidades con jardín privado, tanque subterráneo y vigilancia privada.',
      category: 'Venta',
      type: 'Townhouse',
      price: 245000,
      address: 'Urb. La Lagunita Country Club',
      state: 'Miranda',
      municipality: 'El Hatillo',
      city: 'Caracas',
      sector: 'La Lagunita',
      country: 'Venezuela',
      area: 230,
      rooms: 4,
      baths: 4,
      parking: 3,
      amenities: ['Jardín', 'Seguridad', 'Garaje', 'Terraza', 'Aire acondicionado'],
      cover: 'assets/properties/fav-apto.jpg',
      galleryCount: 12,
      status: 'active',
      hasTour360: true,
      createdAt: new Date(Date.now() - 9 * 86400000).toISOString(),
      isSample: true
    },
    {
      id: 'sample-casa-colinas',
      title: 'Casa Comercial en Colinas de Los Chaguaramos',
      description: 'Amplia casa comercial ideal para sede corporativa, clínica o showroom en zona estratégica.',
      category: 'Alquiler',
      type: 'Casa',
      price: 3800,
      address: 'Av. Principal de Colinas de Los Chaguaramos',
      state: 'Distrito Capital',
      municipality: 'Libertador',
      city: 'Caracas',
      sector: 'Los Chaguaramos',
      country: 'Venezuela',
      area: 420,
      rooms: 5,
      baths: 4,
      parking: 6,
      amenities: ['Estacionamiento', 'Seguridad', 'Aire acondicionado', 'Garaje', 'Jardín'],
      cover: 'assets/properties/prop-1.jpg',
      galleryCount: 11,
      status: 'paused',
      hasTour360: false,
      createdAt: new Date(Date.now() - 41 * 86400000).toISOString(),
      isSample: true
    }
  ];

  const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || 'enkapta');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seedStr) {
    let a = hashSeed(seedStr) || 123456789;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ensureTestSession() {
    if (!localStorage.getItem('enkapta_session') || localStorage.getItem('enkapta_session') === 'logged_out') {
      localStorage.setItem('enkapta_session', 'roger');
    }
  }

  function getUserData() {
    try {
      const saved = localStorage.getItem('enkapta_user_data');
      const base = (typeof ROGER_USER !== 'undefined') ? ROGER_USER : {
        name: 'Roger',
        email: 'rogeralejandroquijadaavilera@gmail.com',
        role: 'Cuenta verificada',
        plan: 'Cuenta verificada'
      };
      return saved ? { ...base, ...JSON.parse(saved) } : { ...base };
    } catch (e) {
      return { name: 'Roger', role: 'Cuenta verificada', planId: 'enfoque', quota: 15 };
    }
  }

  function getPlanInfo(user) {
    const u = user || getUserData();
    const pid = (u.planId && PLANS[u.planId]) ? u.planId : 'enfoque';
    return PLANS[pid];
  }

  function normalizeProperty(p) {
    return {
      status: 'active',
      hasTour360: true,
      galleryCount: p.galleryCount || 6,
      createdAt: p.createdAt || new Date().toISOString(),
      ...p
    };
  }

  // Ensures sample test properties exist so the test environment always has rich properties to inspect
  function seedSamplePropertiesIfNeeded() {
    if (localStorage.getItem('enkapta_samples_seeded_v2') === 'true') return;
    try {
      const raw = localStorage.getItem('enkapta_user_properties');
      const existing = raw ? JSON.parse(raw) : [];
      const existingIds = new Set(existing.map(p => p.id));
      const toAdd = SAMPLE_PROPERTIES.filter(s => !existingIds.has(s.id));
      const merged = [...existing, ...toAdd].map(normalizeProperty);
      localStorage.setItem('enkapta_user_properties', JSON.stringify(merged));
      localStorage.setItem('enkapta_samples_seeded_v2', 'true');
      const user = getUserData();
      user.properties = merged.map(p => p.id);
      localStorage.setItem('enkapta_user_data', JSON.stringify(user));
    } catch (e) {}
  }

  function getUserProperties() {
    seedSamplePropertiesIfNeeded();
    try {
      const raw = localStorage.getItem('enkapta_user_properties');
      const list = raw ? JSON.parse(raw) : [];
      return list.map(normalizeProperty);
    } catch (e) {
      return [];
    }
  }

  function saveUserProperties(list) {
    const normalized = list.map(normalizeProperty);
    localStorage.setItem('enkapta_user_properties', JSON.stringify(normalized));
    const user = getUserData();
    user.properties = normalized.map(p => p.id);
    localStorage.setItem('enkapta_user_data', JSON.stringify(user));
    return normalized;
  }

  function updatePropertyStatus(propId, updates) {
    const list = getUserProperties();
    const next = list.map(p => (p.id === propId ? { ...p, ...updates } : p));
    saveUserProperties(next);
    return next.find(p => p.id === propId) || null;
  }

  // Clean, understated status indicator (no flashy AI pill)
  function getStatusMeta(prop) {
    const p = normalizeProperty(prop);
    if (p.status === 'paused') {
      return {
        label: 'Pausada',
        textClass: 'text-gray-400 font-medium',
        dotClass: 'bg-gray-300',
        badgeClass: 'text-gray-500 font-medium'
      };
    }
    return {
      label: 'Activa',
      textClass: 'text-gray-900 font-semibold',
      dotClass: 'bg-emerald-600',
      badgeClass: 'text-gray-900 font-semibold'
    };
  }

  function formatNumber(n) {
    return Math.round(Number(n) || 0).toLocaleString('de-DE');
  }

  function formatCurrency(n) {
    return 'USD ' + Math.round(Number(n) || 0).toLocaleString('de-DE');
  }

  function formatDuration(totalSec) {
    const s = Math.max(0, Math.round(Number(totalSec) || 0));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    if (mins <= 0) return `${rem}s`;
    return `${mins}m ${String(rem).padStart(2, '0')}s`;
  }

  // Date helpers
  function toISODate(date) {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseISODate(iso) {
    if (!iso) return new Date();
    const parts = iso.split('-').map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0);
  }

  function formatShortDate(date) {
    const d = (typeof date === 'string') ? parseISODate(date) : new Date(date);
    return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  }

  function formatRangeLabel(startISO, endISO) {
    const s = parseISODate(startISO);
    const e = parseISODate(endISO);
    if (s.getFullYear() === e.getFullYear()) {
      return `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]}, ${e.getFullYear()}`;
    }
    return `${s.getDate()} ${MONTHS_SHORT[s.getMonth()]} ${s.getFullYear()} – ${e.getDate()} ${MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
  }

  function getPresetRange(days) {
    const end = new Date();
    const start = new Date(end.getTime() - (Math.max(1, Number(days) || 30) - 1) * 86400000);
    return { start: toISODate(start), end: toISODate(end) };
  }

  function getPreviousRange(startISO, endISO) {
    const s = parseISODate(startISO);
    const e = parseISODate(endISO);
    const spanDays = Math.max(1, Math.round((e - s) / 86400000) + 1);
    const compEnd = new Date(s.getTime() - 86400000);
    const compStart = new Date(compEnd.getTime() - (spanDays - 1) * 86400000);
    return { start: toISODate(compStart), end: toISODate(compEnd) };
  }

  function calcPercentDelta(currentVal, prevVal) {
    const c = Number(currentVal) || 0;
    const p = Number(prevVal) || 0;
    if (p === 0) return c > 0 ? 100 : 0;
    return Number((((c - p) / p) * 100).toFixed(1));
  }

  // Generate deterministic daily stats for a specific [startISO, endISO] date range
  function getPropertyStatsForRange(prop, startISO, endISO) {
    const p = normalizeProperty(prop);
    const sDate = parseISODate(startISO);
    const eDate = parseISODate(endISO);
    const actualStart = sDate <= eDate ? sDate : eDate;
    const actualEnd = sDate <= eDate ? eDate : sDate;
    const totalDays = Math.max(1, Math.min(365, Math.round((actualEnd - actualStart) / 86400000) + 1));

    const propRng = makeRng(p.id);
    let baseDailyImpr = 55 + Math.floor(propRng() * 85); // 55..140/day
    if (p.status === 'paused') baseDailyImpr = Math.round(baseDailyImpr * 0.32);
    const baseCtr = 0.064 + propRng() * 0.048;

    // Slight natural growth trend over calendar time so newer periods generally trend realistically vs older periods
    const nowMs = Date.now();
    const rawDays = [];

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(actualStart.getTime() + i * 86400000);
      const iso = toISODate(d);
      const dayRng = makeRng(`${p.id}-${iso}`);
      const ageDays = Math.max(0, (nowMs - d.getTime()) / 86400000);
      const recencyFactor = Math.max(0.72, 1.08 - ageDays * 0.0022);
      const weekdayBoost = (d.getDay() === 0 || d.getDay() === 6) ? 1.12 : 0.96;
      const noise = 0.78 + dayRng() * 0.44;

      const impressions = Math.max(6, Math.round(baseDailyImpr * recencyFactor * weekdayBoost * noise));
      const views = Math.max(1, Math.round(impressions * baseCtr * (0.85 + dayRng() * 0.3)));
      const contacts = Math.max(0, Math.round(views * (0.045 + dayRng() * 0.045)));

      rawDays.push({
        iso,
        label: formatShortDate(d),
        impressions,
        views,
        contacts
      });
    }

    // Group into clean readable points (up to 16 points) if range is very wide
    let dailySeries = rawDays;
    if (rawDays.length > 16) {
      const bucketSize = Math.ceil(rawDays.length / 15);
      const grouped = [];
      for (let i = 0; i < rawDays.length; i += bucketSize) {
        const slice = rawDays.slice(i, i + bucketSize);
        grouped.push({
          iso: slice[0].iso,
          label: slice[0].label,
          impressions: slice.reduce((a, b) => a + b.impressions, 0),
          views: slice.reduce((a, b) => a + b.views, 0),
          contacts: slice.reduce((a, b) => a + b.contacts, 0)
        });
      }
      dailySeries = grouped;
    }

    const totalImpr = rawDays.reduce((a, b) => a + b.impressions, 0);
    const totalViews = rawDays.reduce((a, b) => a + b.views, 0);
    const totalContactsRaw = rawDays.reduce((a, b) => a + b.contacts, 0);

    const rng = makeRng(`${p.id}-${startISO}-${endISO}`);
    const ctr = totalImpr > 0 ? Number(((totalViews / totalImpr) * 100).toFixed(1)) : 0;
    const favorites = Math.max(1, Math.round(totalViews * (0.14 + rng() * 0.07)));
    const contactsTotal = Math.max(1, totalContactsRaw);
    const contactsWhatsapp = Math.max(1, Math.round(contactsTotal * (0.62 + rng() * 0.14)));
    const contactsCall = Math.max(0, contactsTotal - contactsWhatsapp);
    const shares = Math.max(1, Math.round(favorites * (0.45 + rng() * 0.35)));
    const offersCount = Math.max(1, Math.round(contactsTotal * (0.18 + rng() * 0.14)));
    const tour360Views = p.hasTour360 ? Math.max(2, Math.round(totalViews * (0.36 + rng() * 0.15))) : 0;
    const tour360Rate = (p.hasTour360 && totalViews > 0) ? Number(Math.min(100, (tour360Views / totalViews) * 100).toFixed(1)) : 0;
    const galleryViews = Math.max(3, Math.round(totalViews * (0.72 + rng() * 0.16)));

    // Interés real del comprador: tiempo promedio en ficha y visitas recurrentes
    const baseSec = p.hasTour360 ? 96 : 68;
    const avgTimeOnPageSec = Math.round(baseSec + (Number(p.galleryCount) || 6) * 2.2 + rng() * 42);
    const returningRate = Number((18 + rng() * 16).toFixed(1));
    const returningVisitors = Math.max(1, Math.round(totalViews * (returningRate / 100)));

    const sSearch = 44 + Math.round(rng() * 14);
    const sExplore = 24 + Math.round(rng() * 10);
    const sShare = 12 + Math.round(rng() * 8);
    const sProfile = Math.max(4, 100 - sSearch - sExplore - sShare);

    const leadNames = [
      'Mariana Velásquez', 'Carlos Eduardo Rivas', 'Andrea Mendoza',
      'José Gregorio Peña', 'Valentina Castillo', 'Ricardo Alarcón',
      'Gabriel Domínguez', 'Sofía Herrera'
    ];
    const basePrice = Number(p.price) || 65000;
    const isRent = (p.category || '').toLowerCase().includes('alquiler');
    const recentOffers = [];
    const offerListCount = Math.min(6, Math.max(4, offersCount + 2));

    const offerNotesRent = [
      'Interesado en alquilar con contrato anual y depósito inmediato.',
      'Propuesta sujeta a revisión de canon y condiciones de condominio.',
      'Busca mudarse a principios de mes, perfil corporativo.'
    ];
    const offerNotesSale = [
      'Disponibilidad inmediata de fondos. Propuesta en firme.',
      'Propuesta condicionada a inspección técnica esta semana.',
      'Comprador directo, flexibilidad en fecha de firma.'
    ];
    const visitNotes = [
      'Solicita coordinar visita presencial esta semana en la tarde.',
      'Consultó disponibilidad para visitar el inmueble el sábado.',
      'Pidió más detalles de estacionamiento y horario de visita.'
    ];

    let cumulativeHours = 3 + Math.floor(rng() * 6);
    for (let j = 0; j < offerListCount; j++) {
      const nameIdx = Math.floor(rng() * leadNames.length);
      const isDirectOffer = j === 0 || j % 2 === 0;
      const discountFactor = 0.91 + rng() * 0.075;
      const offeredAmount = Math.round((basePrice * discountFactor) / (isRent ? 50 : 500)) * (isRent ? 50 : 500);
      const diffPct = basePrice > 0 ? Number((((offeredAmount - basePrice) / basePrice) * 100).toFixed(1)) : 0;

      if (j > 0) {
        cumulativeHours += 18 + Math.floor(rng() * 38);
      }
      const evDate = new Date(actualEnd.getTime() - cumulativeHours * 3600000);
      const daysAgo = Math.floor(cumulativeHours / 24);
      const timeLabel = cumulativeHours < 24
        ? `Hace ${cumulativeHours} h`
        : `Hace ${daysAgo} ${daysAgo === 1 ? 'día' : 'días'}`;

      const rawH = (9 + Math.floor(rng() * 10)); // 9am..6pm
      const rawM = [0, 10, 15, 20, 30, 40, 45, 50][Math.floor(rng() * 8)];
      const ampm = rawH >= 12 ? 'pm' : 'am';
      const h12 = rawH > 12 ? rawH - 12 : rawH;
      const timeClock = `${h12}:${String(rawM).padStart(2, '0')} ${ampm}`;
      const dateLabel = `${formatShortDate(evDate)} · ${timeClock}`;

      const status = j === 0
        ? 'Pendiente'
        : (isDirectOffer ? (j === 2 ? 'En revisión' : 'Respondida') : (j === 1 ? 'Visita agendada' : 'Respondida'));

      const notePool = isDirectOffer ? (isRent ? offerNotesRent : offerNotesSale) : visitNotes;
      const noteText = notePool[j % notePool.length];

      recentOffers.push({
        name: leadNames[(nameIdx + j) % leadNames.length],
        type: isDirectOffer ? 'Oferta' : 'Solicitud de visita',
        isOffer: isDirectOffer,
        amount: isDirectOffer ? offeredAmount : null,
        diffPct: isDirectOffer ? diffPct : null,
        message: noteText,
        channel: j % 3 === 0 ? 'Llamada' : 'WhatsApp',
        timeLabel,
        dateLabel,
        isoDate: toISODate(evDate),
        status
      });
    }

    // Negociación y precio: Precio por m² vs promedio de la zona + Oferta promedio vs publicado
    const areaSqm = Math.max(20, Number(p.area) || 100);
    const pricePerSqm = isRent
      ? Number((basePrice / areaSqm).toFixed(1))
      : Math.round(basePrice / areaSqm);

    const ZONE_BENCHMARKS_SALE = {
      'las mercedes': 1410,
      'altamira': 1290,
      'plaza venezuela': 610,
      'la lagunita': 1140,
      'el rosal': 1340,
      'los chaguaramos': 780
    };
    const ZONE_BENCHMARKS_RENT = {
      'el rosal': 23.5,
      'los chaguaramos': 9.8,
      'las mercedes': 18.5,
      'altamira': 17.0,
      'plaza venezuela': 11.5
    };
    const zoneKey = String(p.sector || p.municipality || p.city || '').trim().toLowerCase();
    const zoneName = p.sector || p.municipality || p.city || p.state || 'tu zona';
    const zoneRng = makeRng(`zone-${p.id}`);
    let zoneAvgPerSqm;
    if (isRent) {
      zoneAvgPerSqm = ZONE_BENCHMARKS_RENT[zoneKey] || Number((pricePerSqm * (0.92 + zoneRng() * 0.18)).toFixed(1));
    } else {
      zoneAvgPerSqm = ZONE_BENCHMARKS_SALE[zoneKey] || Math.round(pricePerSqm * (0.91 + zoneRng() * 0.2));
    }
    const priceVsZonePct = zoneAvgPerSqm > 0
      ? Number((((pricePerSqm - zoneAvgPerSqm) / zoneAvgPerSqm) * 100).toFixed(1))
      : 0;

    const monetaryOffers = recentOffers.filter(o => o.amount && o.amount > 0);
    const avgOfferAmount = monetaryOffers.length
      ? Math.round(monetaryOffers.reduce((s, o) => s + o.amount, 0) / monetaryOffers.length)
      : Math.round(basePrice * 0.94);
    const offerGapPct = basePrice > 0
      ? Number((((avgOfferAmount - basePrice) / basePrice) * 100).toFixed(1))
      : 0;

    const daysPublished = Math.max(1, Math.round((Date.now() - new Date(p.createdAt).getTime()) / 86400000));

    const peakSlots = [
      'Viernes y sábados · 10:00 – 14:00',
      'Jueves y viernes · 15:00 – 19:00',
      'Sábados y domingos · 09:00 – 13:00',
      'Martes y jueves · 11:00 – 16:00',
      'Miércoles y sábados · 14:00 – 18:00'
    ];
    const peakActivityLabel = peakSlots[hashSeed(p.id) % peakSlots.length];

    return {
      property: p,
      startISO: toISODate(actualStart),
      endISO: toISODate(actualEnd),
      rangeDays: totalDays,
      daysPublished,
      peakActivityLabel,
      isRent,
      impressions: totalImpr,
      views: totalViews,
      ctr,
      favorites,
      contactsTotal,
      contactsWhatsapp,
      contactsCall,
      shares,
      offersCount,
      tour360Views,
      tour360Rate,
      avgTimeOnPageSec,
      avgTimeOnPageFormatted: formatDuration(avgTimeOnPageSec),
      returningVisitors,
      returningRate,
      areaSqm,
      pricePerSqm,
      zoneAvgPerSqm,
      zoneName,
      priceVsZonePct,
      avgOfferAmount,
      offerGapPct,
      directOffersCount: monetaryOffers.length,
      galleryViews,
      dailySeries,
      trafficSources: [
        { label: 'Búsqueda en Enkapta', pct: sSearch },
        { label: 'Sección Explorar', pct: sExplore },
        { label: 'Enlace compartido', pct: sShare },
        { label: 'Perfil del agente', pct: sProfile }
      ],
      recentOffers
    };
  }

  // Backward-compatible wrapper accepting either days number OR { start, end }
  function getPropertyStats(prop, rangeOrDays) {
    if (rangeOrDays && typeof rangeOrDays === 'object' && rangeOrDays.start && rangeOrDays.end) {
      return getPropertyStatsForRange(prop, rangeOrDays.start, rangeOrDays.end);
    }
    const r = getPresetRange(Number(rangeOrDays) || 30);
    return getPropertyStatsForRange(prop, r.start, r.end);
  }

  function getAggregateStats(properties, rangeOrDays) {
    const list = (properties || getUserProperties()).map(normalizeProperty);
    const range = (rangeOrDays && typeof rangeOrDays === 'object' && rangeOrDays.start && rangeOrDays.end)
      ? rangeOrDays
      : getPresetRange(Number(rangeOrDays) || 30);

    const perProperty = list.map(p => getPropertyStatsForRange(p, range.start, range.end));

    const totals = {
      impressions: 0,
      views: 0,
      favorites: 0,
      contactsTotal: 0,
      contactsWhatsapp: 0,
      contactsCall: 0,
      shares: 0,
      offersCount: 0,
      tour360Views: 0,
      tour360EligibleViews: 0,
      returningVisitors: 0,
      weightedTimeSec: 0
    };

    let dailySeries = [];

    perProperty.forEach((st, idx) => {
      totals.impressions += st.impressions;
      totals.views += st.views;
      totals.favorites += st.favorites;
      totals.contactsTotal += st.contactsTotal;
      totals.contactsWhatsapp += st.contactsWhatsapp;
      totals.contactsCall += st.contactsCall;
      totals.shares += st.shares;
      totals.offersCount += st.offersCount;
      totals.tour360Views += st.tour360Views;
      if (st.property.hasTour360) totals.tour360EligibleViews += st.views;
      totals.returningVisitors += st.returningVisitors;
      totals.weightedTimeSec += st.avgTimeOnPageSec * st.views;

      if (idx === 0) {
        dailySeries = st.dailySeries.map(pt => ({ ...pt }));
      } else {
        st.dailySeries.forEach((pt, i) => {
          if (dailySeries[i]) {
            dailySeries[i].impressions += pt.impressions;
            dailySeries[i].views += pt.views;
            dailySeries[i].contacts += pt.contacts;
          }
        });
      }
    });

    const avgCtr = totals.impressions > 0
      ? Number(((totals.views / totals.impressions) * 100).toFixed(1))
      : 0;
    const tour360Rate = totals.tour360EligibleViews > 0
      ? Number(Math.min(100, (totals.tour360Views / totals.tour360EligibleViews) * 100).toFixed(1))
      : 0;
    const avgTimeOnPageSec = totals.views > 0
      ? Math.round(totals.weightedTimeSec / totals.views)
      : 0;
    const returningRate = totals.views > 0
      ? Number(((totals.returningVisitors / totals.views) * 100).toFixed(1))
      : 0;

    const portfolio = {
      total: list.length,
      active: list.filter(p => p.status !== 'paused').length,
      paused: list.filter(p => p.status === 'paused').length,
      venta: list.filter(p => (p.category || '').toLowerCase() === 'venta').length,
      alquiler: list.filter(p => (p.category || '').toLowerCase().includes('alquiler')).length
    };

    return {
      startISO: range.start,
      endISO: range.end,
      totals: {
        ...totals,
        ctr: avgCtr,
        tour360Rate,
        avgTimeOnPageSec,
        avgTimeOnPageFormatted: formatDuration(avgTimeOnPageSec),
        returningRate
      },
      dailySeries,
      perProperty,
      portfolio
    };
  }

  global.EnkaptaStats = {
    PLANS,
    SAMPLE_PROPERTIES,
    ensureTestSession,
    getUserData,
    getPlanInfo,
    getUserProperties,
    saveUserProperties,
    updatePropertyStatus,
    getStatusMeta,
    getPropertyStats,
    getPropertyStatsForRange,
    getAggregateStats,
    getPresetRange,
    getPreviousRange,
    formatRangeLabel,
    formatShortDate,
    toISODate,
    calcPercentDelta,
    formatNumber,
    formatCurrency,
    formatDuration
  };
})(window);
