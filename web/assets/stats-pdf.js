// Enkapta Stats PDF Report Generator & Share/Download Modal
// Uses jsPDF (loaded via CDN) + live Chart.js canvas export (works cleanly on file:// and http://)
(function (global) {
  const ORANGE = [255, 121, 0];
  const DARK = [17, 24, 39];
  const MUTED = [107, 114, 128];
  const LIGHT_TEXT = [156, 163, 175];
  const BORDER = [229, 231, 235];
  const BG_SOFT = [249, 250, 251];
  const GREEN = [4, 120, 87];
  const RED = [225, 29, 72];

  function slugify(str) {
    return String(str || 'reporte')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 48) || 'reporte';
  }

  function formatDeltaStr(val, suffix = '%') {
    const n = Number(val) || 0;
    if (n === 0) return `0.0${suffix}`;
    return `${n > 0 ? '+' : '-'}${Math.abs(n).toFixed(1)}${suffix}`;
  }

  function deltaColor(val) {
    const n = Number(val) || 0;
    if (n > 0) return GREEN;
    if (n < 0) return RED;
    return MUTED;
  }

  // Keep WinAnsi-safe Latin-1 characters (áéíóúñÁÉÍÓÚÑ°²¿¡·–) for jsPDF Helvetica
  function safeText(str) {
    return String(str == null ? '' : str)
      .replace(/[\u2014]/g, '-')
      .replace(/[\u2013]/g, '-')
      .replace(/[^\x20-\xFF]/g, '');
  }

  function getAdvisorLine(user) {
    const u = user || (typeof EnkaptaStats !== 'undefined' ? EnkaptaStats.getUserData() : {}) || {};
    const parts = [];
    if (u.name) parts.push(u.name);
    if (u.agency) parts.push(u.agency);
    if (u.phone) parts.push(u.phone);
    else if (u.email) parts.push(u.email);
    return parts.join(' · ');
  }

  function drawRoundedCard(doc, x, y, w, h, r = 3, fill = [255, 255, 255]) {
    doc.setFillColor(fill[0], fill[1], fill[2]);
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, w, h, r, r, 'FD');
  }

  function drawHeader(doc, { title, subtitle, periodText, compareText, advisorLine }) {
    const pageW = doc.internal.pageSize.getWidth();
    // Top orange accent bar
    doc.setFillColor(ORANGE[0], ORANGE[1], ORANGE[2]);
    doc.rect(0, 0, pageW, 3, 'F');

    // Enkapta brand + date
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(ORANGE[0], ORANGE[1], ORANGE[2]);
    doc.text('Enkapta', 14, 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    const todayStr = new Date().toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
    doc.text(safeText(`Reporte generado el ${todayStr}`), pageW - 14, 12.2, { align: 'right' });

    if (advisorLine) {
      doc.setFontSize(7.8);
      doc.setTextColor(DARK[0], DARK[1], DARK[2]);
      doc.text(safeText(advisorLine), pageW - 14, 16.5, { align: 'right' });
    }

    // Report title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    const wrappedTitle = doc.splitTextToSize(safeText(title), pageW - 28);
    doc.text(wrappedTitle, 14, 23);

    let y = 23 + wrappedTitle.length * 5.8;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
      const wrappedSub = doc.splitTextToSize(safeText(subtitle), pageW - 28);
      doc.text(wrappedSub, 14, y);
      y += wrappedSub.length * 4.5 + 1;
    }

    // Period line
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    let rangeLine = `Período: ${periodText}`;
    if (compareText) rangeLine += `   |   Comparado vs: ${compareText}`;
    doc.text(safeText(rangeLine), 14, y);

    y += 3.5;
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
    doc.setLineWidth(0.35);
    doc.line(14, y, pageW - 14, y);

    return y + 5;
  }

  function drawCustomNote(doc, y, noteText) {
    const clean = safeText(noteText).trim();
    if (!clean) return y;
    const pageW = doc.internal.pageSize.getWidth();
    const lines = doc.splitTextToSize(clean, pageW - 36);
    const boxH = 10 + lines.length * 4.2;

    if (y + boxH > doc.internal.pageSize.getHeight() - 16) {
      doc.addPage();
      y = 16;
    }

    drawRoundedCard(doc, 14, y, pageW - 28, boxH, 2.5, BG_SOFT);
    doc.setFillColor(ORANGE[0], ORANGE[1], ORANGE[2]);
    doc.rect(14, y + 1.5, 1.5, boxH - 3, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text('NOTA DEL ASESOR', 19, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text(lines, 19, y + 10.2);

    return y + boxH + 4;
  }

  function drawFooter(doc, advisorLine) {
    const pageCount = doc.internal.getNumberOfPages();
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
      doc.setLineWidth(0.25);
      doc.line(14, pageH - 12, pageW - 14, pageH - 12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(LIGHT_TEXT[0], LIGHT_TEXT[1], LIGHT_TEXT[2]);
      const leftFooter = advisorLine ? `Enkapta · ${advisorLine}` : 'Enkapta · Reporte de estadísticas inmobiliarias';
      doc.text(safeText(leftFooter), 14, pageH - 7);
      doc.text(safeText(`Página ${i} de ${pageCount}`), pageW - 14, pageH - 7, { align: 'right' });
    }
  }

  function drawKpiGrid(doc, y, items, cols = 3) {
    const pageW = doc.internal.pageSize.getWidth();
    const gap = 4;
    const cardW = (pageW - 28 - gap * (cols - 1)) / cols;
    const cardH = 21;

    items.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 14 + col * (cardW + gap);
      const cy = y + row * (cardH + gap);

      drawRoundedCard(doc, x, cy, cardW, cardH, 2.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
      doc.text(safeText(item.label).toUpperCase(), x + 3.5, cy + 5.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(DARK[0], DARK[1], DARK[2]);
      doc.text(safeText(item.value), x + 3.5, cy + 12.5);

      const dc = item.deltaColor || deltaColor(item.deltaNum);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(dc[0], dc[1], dc[2]);
      doc.text(safeText(item.deltaText || ''), x + 3.5, cy + 18);

      if (item.sub) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(LIGHT_TEXT[0], LIGHT_TEXT[1], LIGHT_TEXT[2]);
        const maxSub = doc.splitTextToSize(safeText(item.sub), cardW - 22)[0] || '';
        doc.text(maxSub, x + cardW - 3.5, cy + 18, { align: 'right' });
      }
    });

    const totalRows = Math.ceil(items.length / cols);
    return y + totalRows * (cardH + gap);
  }

  function embedChartCanvas(doc, canvasId, y, sectionTitle) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return y;
    try {
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const pageW = doc.internal.pageSize.getWidth();
      const boxW = pageW - 28;
      const boxH = 50;

      if (y + boxH + 10 > doc.internal.pageSize.getHeight() - 16) {
        doc.addPage();
        y = 16;
      }

      drawRoundedCard(doc, 14, y, boxW, boxH, 3);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(DARK[0], DARK[1], DARK[2]);
      doc.text(safeText(sectionTitle), 18, y + 6.8);

      doc.addImage(dataUrl, 'PNG', 18, y + 9.5, boxW - 8, boxH - 12.5, undefined, 'FAST');
      return y + boxH + 4.5;
    } catch (e) {
      return y;
    }
  }

  function buildPropertyPdf(ctx) {
    const { jsPDF } = global.jspdf || {};
    if (!jsPDF) throw new Error('jsPDF no disponible');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const { prop, stats, prevStats, currentRange, compareEnabled, compareRange, chartCanvasId, customNote } = ctx;
    const user = ctx.user || EnkaptaStats.getUserData();
    const advisorLine = getAdvisorLine(user);

    const loc = [prop.sector, prop.municipality || prop.city, prop.state].filter(Boolean).join(', ') || 'Venezuela';
    const specs = [
      prop.rooms ? `${prop.rooms} hab.` : '',
      prop.baths ? `${prop.baths} baños` : '',
      prop.area ? `${prop.area} m²` : ''
    ].filter(Boolean).join(' · ');

    const periodText = EnkaptaStats.formatRangeLabel(currentRange.start, currentRange.end);
    const compareText = (compareEnabled && compareRange)
      ? EnkaptaStats.formatRangeLabel(compareRange.start, compareRange.end)
      : '';

    let y = drawHeader(doc, {
      title: prop.title,
      subtitle: `${EnkaptaStats.formatCurrency(prop.price)} · ${loc}${specs ? ' · ' + specs : ''} · Estado: ${prop.status === 'paused' ? 'Pausada' : 'Activa'}`,
      periodText,
      compareText,
      advisorLine
    });

    if (customNote) {
      y = drawCustomNote(doc, y, customNote);
    }

    // 6 Main KPIs
    const mainKpis = [
      {
        label: 'Impresiones',
        value: EnkaptaStats.formatNumber(stats.impressions),
        deltaNum: EnkaptaStats.calcPercentDelta(stats.impressions, prevStats.impressions),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(stats.impressions, prevStats.impressions)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevStats.impressions)}` : 'vs anterior'
      },
      {
        label: 'Tasa de clics',
        value: `${stats.ctr.toFixed(1)}%`,
        deltaNum: Number((stats.ctr - prevStats.ctr).toFixed(1)),
        deltaText: formatDeltaStr(Number((stats.ctr - prevStats.ctr).toFixed(1)), ' pts'),
        sub: `${EnkaptaStats.formatNumber(stats.views)} visitas`
      },
      {
        label: 'Favoritos',
        value: EnkaptaStats.formatNumber(stats.favorites),
        deltaNum: EnkaptaStats.calcPercentDelta(stats.favorites, prevStats.favorites),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(stats.favorites, prevStats.favorites)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevStats.favorites)}` : 'guardados'
      },
      {
        label: 'Contactos',
        value: EnkaptaStats.formatNumber(stats.contactsTotal),
        deltaNum: EnkaptaStats.calcPercentDelta(stats.contactsTotal, prevStats.contactsTotal),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(stats.contactsTotal, prevStats.contactsTotal)),
        sub: `${stats.contactsWhatsapp} WA · ${stats.contactsCall} ll.`
      },
      {
        label: 'Compartidos',
        value: EnkaptaStats.formatNumber(stats.shares),
        deltaNum: EnkaptaStats.calcPercentDelta(stats.shares, prevStats.shares),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(stats.shares, prevStats.shares)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevStats.shares)}` : 'enlaces'
      },
      {
        label: 'Ofertas',
        value: EnkaptaStats.formatNumber(stats.offersCount),
        deltaNum: EnkaptaStats.calcPercentDelta(stats.offersCount, prevStats.offersCount),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(stats.offersCount, prevStats.offersCount)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevStats.offersCount)}` : 'recibidas'
      }
    ];
    y = drawKpiGrid(doc, y, mainKpis, 3);

    // 3 Interés real KPIs
    const interestKpis = [
      {
        label: 'Interacción Tour 360°',
        value: prop.hasTour360 ? `${stats.tour360Rate.toFixed(1)}%` : 'Sin 360°',
        deltaNum: prop.hasTour360 ? Number((stats.tour360Rate - prevStats.tour360Rate).toFixed(1)) : 0,
        deltaText: prop.hasTour360 ? formatDeltaStr(Number((stats.tour360Rate - prevStats.tour360Rate).toFixed(1)), ' pts') : 'No activo',
        sub: prop.hasTour360 ? `${EnkaptaStats.formatNumber(stats.tour360Views)} aperturas` : ''
      },
      {
        label: 'Tiempo en la ficha',
        value: stats.avgTimeOnPageFormatted,
        deltaNum: EnkaptaStats.calcPercentDelta(stats.avgTimeOnPageSec, prevStats.avgTimeOnPageSec),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(stats.avgTimeOnPageSec, prevStats.avgTimeOnPageSec)),
        sub: compareEnabled ? `vs ${prevStats.avgTimeOnPageFormatted}` : 'por visita'
      },
      {
        label: 'Visitas recurrentes',
        value: EnkaptaStats.formatNumber(stats.returningVisitors),
        deltaNum: EnkaptaStats.calcPercentDelta(stats.returningVisitors, prevStats.returningVisitors),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(stats.returningVisitors, prevStats.returningVisitors)),
        sub: `${stats.returningRate}% del total`
      }
    ];
    y = drawKpiGrid(doc, y + 0.5, interestKpis, 3);

    // 2 Price & Negotiation cards side-by-side
    const pageW = doc.internal.pageSize.getWidth();
    const halfW = (pageW - 32) / 2;
    const priceH = 30;
    const sqmUnit = stats.isRent ? '/m²/mes' : '/m²';
    const fmtSqm = (v) => stats.isRent
      ? `USD ${Number(v).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${sqmUnit}`
      : `USD ${Math.round(v).toLocaleString('de-DE')}${sqmUnit}`;

    // Left: Precio por m² vs zona
    drawRoundedCard(doc, 14, y + 0.5, halfW, priceH, 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(safeText('PRECIO POR M² VS. ZONA'), 18, y + 6.5);

    const zDiff = stats.priceVsZonePct;
    const zColor = zDiff <= -2 ? GREEN : (zDiff >= 2 ? [180, 83, 9] : MUTED);
    doc.setTextColor(zColor[0], zColor[1], zColor[2]);
    doc.text(safeText(`${zDiff > 0 ? '+' : ''}${zDiff.toFixed(1)}% vs zona`), 14 + halfW - 4, y + 6.5, { align: 'right' });

    doc.setFontSize(12.5);
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text(safeText(fmtSqm(stats.pricePerSqm)), 18, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(safeText(`Promedio en ${stats.zoneName}: ${fmtSqm(stats.zoneAvgPerSqm)}`), 18, y + 19.5);

    const maxSqm = Math.max(1, stats.pricePerSqm, stats.zoneAvgPerSqm);
    const barMaxW = halfW - 8;
    doc.setFillColor(ORANGE[0], ORANGE[1], ORANGE[2]);
    doc.roundedRect(18, y + 22.5, Math.max(8, (stats.pricePerSqm / maxSqm) * barMaxW), 2.1, 1, 1, 'F');
    doc.setFillColor(209, 213, 219);
    doc.roundedRect(18, y + 26, Math.max(8, (stats.zoneAvgPerSqm / maxSqm) * barMaxW), 2.1, 1, 1, 'F');

    // Right: Oferta promedio vs publicado
    const rx = 14 + halfW + 4;
    const pubPrice = Number(prop.price) || 0;
    const fmtPrice = (v) => stats.isRent ? `${EnkaptaStats.formatCurrency(v)}/mes` : EnkaptaStats.formatCurrency(v);

    drawRoundedCard(doc, rx, y + 0.5, halfW, priceH, 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text('OFERTA PROMEDIO VS. PUBLICADO', rx + 4, y + 6.5);

    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text(safeText(`${stats.offerGapPct > 0 ? '+' : ''}${stats.offerGapPct.toFixed(1)}% vs publicado`), rx + halfW - 4, y + 6.5, { align: 'right' });

    doc.setFontSize(12.5);
    doc.text(safeText(fmtPrice(stats.avgOfferAmount)), rx + 4, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(safeText(`Precio publicado: ${fmtPrice(pubPrice)} (${stats.directOffersCount} ${stats.directOffersCount === 1 ? 'oferta' : 'ofertas'})`), rx + 4, y + 19.5);

    const maxOff = Math.max(1, stats.avgOfferAmount, pubPrice);
    doc.setFillColor(ORANGE[0], ORANGE[1], ORANGE[2]);
    doc.roundedRect(rx + 4, y + 22.5, Math.max(8, (stats.avgOfferAmount / maxOff) * barMaxW), 2.1, 1, 1, 'F');
    doc.setFillColor(209, 213, 219);
    doc.roundedRect(rx + 4, y + 26, Math.max(8, (pubPrice / maxOff) * barMaxW), 2.1, 1, 1, 'F');

    y += priceH + 5;

    // Chart image
    y = embedChartCanvas(doc, chartCanvasId || 'property-line-chart', y, 'Evolución por días');

    // Traffic sources + peak activity
    const pageH = doc.internal.pageSize.getHeight();
    if (y + 30 > pageH - 16) {
      doc.addPage();
      y = 16;
    }

    drawRoundedCard(doc, 14, y, pageW - 28, 28, 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text(safeText('Origen del tráfico'), 18, y + 6.8);

    if (stats.peakActivityLabel) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
      doc.text(safeText(`Mayor actividad: ${stats.peakActivityLabel}`), pageW - 18, y + 6.8, { align: 'right' });
    }

    const srcColW = (pageW - 36) / 4;
    stats.trafficSources.forEach((src, i) => {
      const sx = 18 + i * srcColW;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(DARK[0], DARK[1], DARK[2]);
      doc.text(`${src.pct}%`, sx, y + 15.8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
      doc.text(doc.splitTextToSize(safeText(src.label), srcColW - 3)[0], sx, y + 21.8);
    });

    y += 33;

    // Recent offers & inquiries table
    if (stats.recentOffers && stats.recentOffers.length) {
      const tableNeedH = 14 + stats.recentOffers.length * 8.2;
      if (y + tableNeedH > pageH - 16) {
        doc.addPage();
        y = 16;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(DARK[0], DARK[1], DARK[2]);
      doc.text(safeText('Historial de ofertas y solicitudes'), 14, y + 3.5);
      y += 6.5;

      doc.setFillColor(BG_SOFT[0], BG_SOFT[1], BG_SOFT[2]);
      doc.rect(14, y, pageW - 28, 6.8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
      doc.text('INTERESADO', 16, y + 4.5);
      doc.text('TIPO / MONTO', 86, y + 4.5);
      doc.text('CANAL', 148, y + 4.5);
      doc.text('FECHA', pageW - 16, y + 4.5, { align: 'right' });
      y += 6.8;

      stats.recentOffers.forEach((o) => {
        if (y + 8 > pageH - 16) {
          doc.addPage();
          y = 16;
        }
        doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
        doc.setLineWidth(0.2);
        doc.line(14, y + 7.8, pageW - 14, y + 7.8);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(DARK[0], DARK[1], DARK[2]);
        doc.text(safeText(o.name), 16, y + 5.1);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        const typeTxt = o.amount ? `${o.type} · USD ${o.amount.toLocaleString('de-DE')}` : o.type;
        doc.setTextColor(o.type === 'Oferta' ? ORANGE[0] : DARK[0], o.type === 'Oferta' ? ORANGE[1] : DARK[1], o.type === 'Oferta' ? ORANGE[2] : DARK[2]);
        doc.text(safeText(typeTxt), 86, y + 5.1);

        doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
        doc.text(safeText(o.channel), 148, y + 5.1);
        doc.text(safeText(o.dateLabel || o.timeLabel), pageW - 16, y + 5.1, { align: 'right' });
        y += 8.2;
      });
    }

    drawFooter(doc, advisorLine);

    const filename = `Enkapta-Estadisticas-${slugify(prop.title)}-${currentRange.end}.pdf`;
    return { doc, filename };
  }

  function buildGeneralPdf(ctx) {
    const { jsPDF } = global.jspdf || {};
    if (!jsPDF) throw new Error('jsPDF no disponible');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const { user, agg, prevAgg, currentRange, compareEnabled, compareRange, chartCanvasId, customNote } = ctx;
    const advisorLine = getAdvisorLine(user);

    const periodText = EnkaptaStats.formatRangeLabel(currentRange.start, currentRange.end);
    const compareText = (compareEnabled && compareRange)
      ? EnkaptaStats.formatRangeLabel(compareRange.start, compareRange.end)
      : '';

    let y = drawHeader(doc, {
      title: `Resumen de estadísticas — ${(user && user.name) || 'Mi cartera'}`,
      subtitle: `${agg.portfolio.total} propiedades cargadas (${agg.portfolio.active} activas · ${agg.portfolio.paused} pausadas · ${agg.portfolio.venta} venta · ${agg.portfolio.alquiler} alquiler)`,
      periodText,
      compareText,
      advisorLine
    });

    if (customNote) {
      y = drawCustomNote(doc, y, customNote);
    }

    const mainKpis = [
      {
        label: 'Impresiones',
        value: EnkaptaStats.formatNumber(agg.totals.impressions),
        deltaNum: EnkaptaStats.calcPercentDelta(agg.totals.impressions, prevAgg.totals.impressions),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(agg.totals.impressions, prevAgg.totals.impressions)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevAgg.totals.impressions)}` : 'vs anterior'
      },
      {
        label: 'Tasa de clics',
        value: `${agg.totals.ctr.toFixed(1)}%`,
        deltaNum: Number((agg.totals.ctr - prevAgg.totals.ctr).toFixed(1)),
        deltaText: formatDeltaStr(Number((agg.totals.ctr - prevAgg.totals.ctr).toFixed(1)), ' pts'),
        sub: `${EnkaptaStats.formatNumber(agg.totals.views)} visitas`
      },
      {
        label: 'Favoritos',
        value: EnkaptaStats.formatNumber(agg.totals.favorites),
        deltaNum: EnkaptaStats.calcPercentDelta(agg.totals.favorites, prevAgg.totals.favorites),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(agg.totals.favorites, prevAgg.totals.favorites)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevAgg.totals.favorites)}` : 'guardados'
      },
      {
        label: 'Contactos',
        value: EnkaptaStats.formatNumber(agg.totals.contactsTotal),
        deltaNum: EnkaptaStats.calcPercentDelta(agg.totals.contactsTotal, prevAgg.totals.contactsTotal),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(agg.totals.contactsTotal, prevAgg.totals.contactsTotal)),
        sub: `${agg.totals.contactsWhatsapp} WA · ${agg.totals.contactsCall} ll.`
      },
      {
        label: 'Compartidos',
        value: EnkaptaStats.formatNumber(agg.totals.shares),
        deltaNum: EnkaptaStats.calcPercentDelta(agg.totals.shares, prevAgg.totals.shares),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(agg.totals.shares, prevAgg.totals.shares)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevAgg.totals.shares)}` : 'enlaces'
      },
      {
        label: 'Ofertas',
        value: EnkaptaStats.formatNumber(agg.totals.offersCount),
        deltaNum: EnkaptaStats.calcPercentDelta(agg.totals.offersCount, prevAgg.totals.offersCount),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(agg.totals.offersCount, prevAgg.totals.offersCount)),
        sub: compareEnabled ? `vs ${EnkaptaStats.formatNumber(prevAgg.totals.offersCount)}` : 'recibidas'
      }
    ];
    y = drawKpiGrid(doc, y, mainKpis, 3);

    const interestKpis = [
      {
        label: 'Interacción Tour 360°',
        value: `${agg.totals.tour360Rate.toFixed(1)}%`,
        deltaNum: Number((agg.totals.tour360Rate - prevAgg.totals.tour360Rate).toFixed(1)),
        deltaText: formatDeltaStr(Number((agg.totals.tour360Rate - prevAgg.totals.tour360Rate).toFixed(1)), ' pts'),
        sub: `${EnkaptaStats.formatNumber(agg.totals.tour360Views)} aperturas`
      },
      {
        label: 'Tiempo en la ficha',
        value: agg.totals.avgTimeOnPageFormatted,
        deltaNum: EnkaptaStats.calcPercentDelta(agg.totals.avgTimeOnPageSec, prevAgg.totals.avgTimeOnPageSec),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(agg.totals.avgTimeOnPageSec, prevAgg.totals.avgTimeOnPageSec)),
        sub: 'promedio cartera'
      },
      {
        label: 'Visitas recurrentes',
        value: EnkaptaStats.formatNumber(agg.totals.returningVisitors),
        deltaNum: EnkaptaStats.calcPercentDelta(agg.totals.returningVisitors, prevAgg.totals.returningVisitors),
        deltaText: formatDeltaStr(EnkaptaStats.calcPercentDelta(agg.totals.returningVisitors, prevAgg.totals.returningVisitors)),
        sub: `${agg.totals.returningRate}% del total`
      }
    ];
    y = drawKpiGrid(doc, y + 0.5, interestKpis, 3);

    // Chart image
    y = embedChartCanvas(doc, chartCanvasId || 'general-line-chart', y + 1, 'Evolución por días');

    // Properties table
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    if (y + 30 > pageH - 16) {
      doc.addPage();
      y = 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(DARK[0], DARK[1], DARK[2]);
    doc.text('Detalle por propiedad', 14, y + 4);
    y += 7;

    doc.setFillColor(BG_SOFT[0], BG_SOFT[1], BG_SOFT[2]);
    doc.rect(14, y, pageW - 28, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text('PROPIEDAD', 16, y + 4.7);
    doc.text('ESTADO', 102, y + 4.7);
    doc.text('IMPR.', 130, y + 4.7, { align: 'right' });
    doc.text('CTR', 147, y + 4.7, { align: 'right' });
    doc.text('FAV.', 163, y + 4.7, { align: 'right' });
    doc.text('CONT.', 179, y + 4.7, { align: 'right' });
    doc.text('OFERT.', pageW - 16, y + 4.7, { align: 'right' });
    y += 7;

    agg.perProperty.forEach((item) => {
      if (y + 9 > pageH - 16) {
        doc.addPage();
        y = 16;
      }
      const p = item.property;
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
      doc.setLineWidth(0.2);
      doc.line(14, y + 8.5, pageW - 14, y + 8.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(DARK[0], DARK[1], DARK[2]);
      const shortTitle = doc.splitTextToSize(safeText(p.title), 82)[0] || '';
      doc.text(shortTitle, 16, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(p.status === 'paused' ? LIGHT_TEXT[0] : DARK[0], p.status === 'paused' ? LIGHT_TEXT[1] : DARK[1], p.status === 'paused' ? LIGHT_TEXT[2] : DARK[2]);
      doc.text(p.status === 'paused' ? 'Pausada' : 'Activa', 102, y + 5.5);

      doc.setTextColor(DARK[0], DARK[1], DARK[2]);
      doc.text(EnkaptaStats.formatNumber(item.impressions), 130, y + 5.5, { align: 'right' });
      doc.text(`${item.ctr}%`, 147, y + 5.5, { align: 'right' });
      doc.text(EnkaptaStats.formatNumber(item.favorites), 163, y + 5.5, { align: 'right' });
      doc.text(EnkaptaStats.formatNumber(item.contactsTotal), 179, y + 5.5, { align: 'right' });
      doc.text(EnkaptaStats.formatNumber(item.offersCount), pageW - 16, y + 5.5, { align: 'right' });
      y += 8.8;
    });

    drawFooter(doc, advisorLine);

    const filename = `Enkapta-Estadisticas-Cartera-${currentRange.end}.pdf`;
    return { doc, filename };
  }

  function buildSummaryText(mode, ctx, customNote) {
    const periodText = EnkaptaStats.formatRangeLabel(ctx.currentRange.start, ctx.currentRange.end);
    const lines = [];
    if (mode === 'property') {
      const { prop, stats } = ctx;
      const sqmUnit = stats.isRent ? '/m²/mes' : '/m²';
      lines.push(
        `📊 *Reporte de estadísticas — Enkapta*`,
        `🏠 *${prop.title}*`,
        `📅 Período: ${periodText}`,
        ``,
        `• Impresiones: ${EnkaptaStats.formatNumber(stats.impressions)}`,
        `• Tasa de clics: ${stats.ctr.toFixed(1)}% (${EnkaptaStats.formatNumber(stats.views)} visitas)`,
        `• Favoritos: ${EnkaptaStats.formatNumber(stats.favorites)}`,
        `• Contactos: ${EnkaptaStats.formatNumber(stats.contactsTotal)} (${stats.contactsWhatsapp} WhatsApp · ${stats.contactsCall} ${stats.contactsCall === 1 ? 'llamada' : 'llamadas'})`,
        `• Ofertas recibidas: ${EnkaptaStats.formatNumber(stats.offersCount)}`,
        `• Tiempo promedio en ficha: ${stats.avgTimeOnPageFormatted}`,
        `• Precio por m²: USD ${Math.round(stats.pricePerSqm).toLocaleString('de-DE')}${sqmUnit} (promedio en ${stats.zoneName}: USD ${Math.round(stats.zoneAvgPerSqm).toLocaleString('de-DE')}${sqmUnit})`
      );
    } else {
      const { agg } = ctx;
      lines.push(
        `📊 *Resumen general de estadísticas — Enkapta*`,
        `📅 Período: ${periodText}`,
        `🏠 Cartera: ${agg.portfolio.active} activas · ${agg.portfolio.paused} pausadas`,
        ``,
        `• Impresiones: ${EnkaptaStats.formatNumber(agg.totals.impressions)}`,
        `• Tasa de clics: ${agg.totals.ctr.toFixed(1)}% (${EnkaptaStats.formatNumber(agg.totals.views)} visitas)`,
        `• Favoritos: ${EnkaptaStats.formatNumber(agg.totals.favorites)}`,
        `• Contactos: ${EnkaptaStats.formatNumber(agg.totals.contactsTotal)}`,
        `• Ofertas: ${EnkaptaStats.formatNumber(agg.totals.offersCount)}`,
        `• Tiempo promedio en ficha: ${agg.totals.avgTimeOnPageFormatted}`
      );
    }
    if (customNote && customNote.trim()) {
      lines.push(``, `📝 *Nota:* ${customNote.trim()}`);
    }
    return lines.join('\n');
  }

  function ensureModal() {
    let modal = document.getElementById('enkapta-share-pdf-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'enkapta-share-pdf-modal';
    modal.className = 'fixed inset-0 z-[70] hidden items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-2xl bg-white border border-gray-200 shadow-floating overflow-hidden" onclick="event.stopPropagation()">
        <!-- Encabezado sobrio -->
        <div class="px-6 pt-5 pb-4 flex items-start justify-between gap-4">
          <div class="min-w-0">
            <h3 class="text-base font-bold text-gray-900 tracking-tight">Exportar reporte</h3>
            <p id="share-pdf-subtitle" class="text-xs text-gray-500 mt-1 leading-relaxed"></p>
          </div>
          <button type="button" id="share-pdf-close-btn" class="w-8 h-8 -mr-1 -mt-1 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0" aria-label="Cerrar">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <div class="px-6 pb-5 space-y-4">
          <!-- Archivo PDF a generar + vista previa inline -->
          <div class="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-gray-50 border border-gray-200/70">
            <div class="flex items-center gap-3 min-w-0">
              <span class="px-2 py-1 rounded-md bg-white border border-gray-200 text-[10px] font-extrabold tracking-wider text-primary shrink-0">PDF</span>
              <div class="min-w-0">
                <div id="share-pdf-filename" class="text-xs font-semibold text-gray-800 truncate">Enkapta-Reporte.pdf</div>
                <div class="text-[11px] text-gray-400">KPIs, gráfico diario y comparativas</div>
              </div>
            </div>
            <button type="button" id="share-action-preview" class="text-xs font-semibold text-gray-600 hover:text-primary inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer">
              <span>Vista previa</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"></path><path d="M7 7h10v10"></path></svg>
            </button>
          </div>

          <!-- Nota opcional -->
          <div>
            <label for="share-pdf-note" class="block text-xs font-medium text-gray-600 mb-1.5">
              Nota para el destinatario <span class="text-gray-400 font-normal">(opcional)</span>
            </label>
            <textarea
              id="share-pdf-note"
              rows="2"
              maxlength="240"
              placeholder="Ej. Actualizamos las fotos esta semana y aumentaron las consultas..."
              class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white focus:border-primary focus:outline-none text-xs text-gray-800 placeholder:text-gray-400 resize-none transition-colors"
            ></textarea>
          </div>

          <!-- Acciones principales limpias lado a lado -->
          <div class="grid grid-cols-2 gap-2.5 pt-1">
            <button type="button" id="share-action-download" class="h-10 px-4 rounded-full bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" x2="12" y1="15" y2="3"></line></svg>
              <span>Descargar PDF</span>
            </button>

            <button type="button" id="share-action-native" class="h-10 px-4 rounded-full border border-gray-200 hover:border-gray-300 hover:bg-gray-50 bg-white text-gray-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-gray-500"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"></line><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"></line></svg>
              <span>Compartir</span>
            </button>
          </div>
        </div>

        <!-- Pie discreto: envío por WhatsApp -->
        <div class="px-6 py-3.5 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between gap-3">
          <span class="text-xs text-gray-400">¿Prefieres enviarlo directo?</span>
          <button type="button" id="share-action-whatsapp" class="text-xs font-semibold text-gray-700 hover:text-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer">
            <span>Enviar por WhatsApp</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
          </button>
        </div>

        <div id="share-pdf-status" class="hidden px-6 py-2.5 bg-white border-t border-gray-100 text-xs font-medium text-emerald-700"></div>
      </div>
    `;

    document.body.appendChild(modal);

    function closeModal() {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    modal.addEventListener('click', closeModal);
    modal.querySelector('#share-pdf-close-btn').addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
    });

    return modal;
  }

  function openShareModal(mode, getContextFn, notifyFn) {
    const modal = ensureModal();
    const ctx = typeof getContextFn === 'function' ? getContextFn() : getContextFn;
    if (!ctx) return;

    const notify = typeof notifyFn === 'function' ? notifyFn : function () {};
    const statusEl = modal.querySelector('#share-pdf-status');
    const subEl = modal.querySelector('#share-pdf-subtitle');
    const fileEl = modal.querySelector('#share-pdf-filename');
    const noteEl = modal.querySelector('#share-pdf-note');

    const periodText = EnkaptaStats.formatRangeLabel(ctx.currentRange.start, ctx.currentRange.end);
    subEl.textContent = mode === 'property'
      ? `${ctx.prop.title} · ${periodText}`
      : `Resumen general de cartera · ${periodText}`;
    if (fileEl) {
      fileEl.textContent = mode === 'property'
        ? `Enkapta-${slugify(ctx.prop.title)}-${ctx.currentRange.end}.pdf`
        : `Enkapta-Cartera-${ctx.currentRange.end}.pdf`;
    }

    statusEl.classList.add('hidden');
    statusEl.textContent = '';

    const getNote = () => (noteEl ? noteEl.value.trim() : '');
    const generate = () => {
      const payload = { ...ctx, customNote: getNote() };
      return mode === 'property' ? buildPropertyPdf(payload) : buildGeneralPdf(payload);
    };

    function setStatus(msg) {
      statusEl.textContent = msg;
      statusEl.classList.remove('hidden');
    }

    modal.querySelector('#share-action-download').onclick = () => {
      try {
        const { doc, filename } = generate();
        doc.save(filename);
        setStatus(`PDF descargado: ${filename}`);
        notify('Reporte PDF descargado');
      } catch (err) {
        setStatus('No se pudo generar el PDF. Intenta recargar la página.');
      }
    };

    modal.querySelector('#share-action-native').onclick = async () => {
      try {
        const { doc, filename } = generate();
        const blob = doc.output('blob');
        const file = new File([blob], filename, { type: 'application/pdf' });
        const summary = buildSummaryText(mode, ctx, getNote());

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: mode === 'property' ? `Estadísticas — ${ctx.prop.title}` : 'Estadísticas Enkapta',
            text: summary,
            files: [file]
          });
          setStatus('PDF compartido correctamente.');
          notify('Reporte compartido');
        } else {
          doc.save(filename);
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(summary);
            }
          } catch (e) {}
          setStatus(`PDF descargado (${filename}) y resumen copiado al portapapeles para adjuntar.`);
          notify('PDF listo y resumen copiado');
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        setStatus('Se descargó el PDF para que puedas compartirlo manualmente.');
      }
    };

    modal.querySelector('#share-action-preview').onclick = () => {
      try {
        const { doc } = generate();
        const blobUrl = URL.createObjectURL(doc.output('blob'));
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        setStatus('Vista previa del PDF abierta en una nueva pestaña.');
      } catch (err) {
        setStatus('No se pudo abrir la vista previa del PDF.');
      }
    };

    modal.querySelector('#share-action-whatsapp').onclick = () => {
      try {
        const { doc, filename } = generate();
        doc.save(filename);
        const summary = buildSummaryText(mode, ctx, getNote());
        const waUrl = `https://wa.me/?text=${encodeURIComponent(summary)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        setStatus(`PDF descargado (${filename}). Adjúntalo en el chat de WhatsApp.`);
        notify('PDF descargado y WhatsApp abierto');
      } catch (err) {
        setStatus('No se pudo preparar el envío por WhatsApp.');
      }
    };

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  global.EnkaptaStatsPDF = {
    openShareModal,
    buildPropertyPdf,
    buildGeneralPdf
  };
})(window);
