/* NUNKI — progetto astronomico personale per Ilaria.
   Calcoli locali: tempo siderale, precessione, moto proprio, coordinate orizzontali.
   Nessuna posizione GPS viene trasmessa a un server. */
(() => {
  'use strict';

  const STAR = {
    name: 'Nunki', designation: 'Sigma Sagittarii', hip: '92855',
    raHoursJ2000: 18 + 55 / 60 + 15.92650 / 3600,
    decDegJ2000: -(26 + 17 / 60 + 48.2068 / 3600),
    pmRaCosDecMasYr: 15.14, pmDecMasYr: -53.43,
    magnitude: 2.05, distanceLy: 228, spectralType: 'B2.5 V'
  };

  const $ = (id) => document.getElementById(id);
  const ui = {
    locationName: $('locationName'), locationCoords: $('locationCoords'), feedback: $('locationFeedback'),
    gpsButton: $('gpsButton'), cityInput: $('cityInput'), citySearchButton: $('citySearchButton'),
    manualLat: $('manualLat'), manualLon: $('manualLon'), manualCoordsButton: $('manualCoordsButton'),
    altitudeValue: $('altitudeValue'), altitudeHint: $('altitudeHint'), azimuthValue: $('azimuthValue'), azimuthHint: $('azimuthHint'),
    visibilityValue: $('visibilityValue'), visibilityHint: $('visibilityHint'), compassNeedle: $('compassNeedle'), compassCaption: $('compassCaption'),
    horizonFill: $('horizonFill'), horizonMarker: $('horizonMarker'), horizonPositionText: $('horizonPositionText'),
    localClock: $('localClock'), localDate: $('localDate'), utcClock: $('utcClock'),
    riseTime: $('riseTime'), riseDate: $('riseDate'), transitTime: $('transitTime'), transitDate: $('transitDate'), setTime: $('setTime'), setDate: $('setDate'),
    toast: $('toast')
  };

  let observer = null;
  let observerLabel = '';
  let lastToastTimer = null;
  let lastCalcAt = 0;

  const radians = (deg) => deg * Math.PI / 180;
  const degrees = (rad) => rad * 180 / Math.PI;
  const norm360 = (value) => ((value % 360) + 360) % 360;
  const norm24 = (value) => ((value % 24) + 24) % 24;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const jd = (date) => date.getTime() / 86400000 + 2440587.5;

  function showToast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add('show');
    clearTimeout(lastToastTimer);
    lastToastTimer = setTimeout(() => ui.toast.classList.remove('show'), 3600);
  }

  function formatCoords(lat, lon) {
    const fmt = (n, positive, negative) => {
      const abs = Math.abs(n);
      const d = Math.floor(abs);
      const mFloat = (abs - d) * 60;
      const m = Math.floor(mFloat);
      const s = ((mFloat - m) * 60).toFixed(1);
      return `${d}° ${String(m).padStart(2, '0')}′ ${String(s).padStart(4, '0')}″ ${n >= 0 ? positive : negative}`;
    };
    return `${fmt(lat, 'N', 'S')} · ${fmt(lon, 'E', 'O')}`;
  }

  function setObserver(lat, lon, label) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      showToast('Coordinate non valide. Controlla latitudine e longitudine.');
      return;
    }
    observer = { latitude: lat, longitude: lon };
    observerLabel = label || 'Posizione inserita manualmente';
    ui.locationName.textContent = observerLabel;
    ui.locationCoords.textContent = formatCoords(lat, lon);
    ui.feedback.textContent = 'Posizione impostata: i calcoli restano su questo dispositivo.';
    ui.feedback.style.color = '#a6b69b';
    recalculate(true);
  }

  function getCurrentStarEquatorial(date) {
    // Propagazione lineare del moto proprio dal riferimento J2000.
    const years = (jd(date) - 2451545.0) / 365.25;
    const ra0 = radians(STAR.raHoursJ2000 * 15);
    const dec0 = radians(STAR.decDegJ2000);
    const pmRaDeg = (STAR.pmRaCosDecMasYr * years) / (1000 * 3600 * Math.cos(dec0));
    const pmDecDeg = (STAR.pmDecMasYr * years) / (1000 * 3600);
    const raPm = ra0 + radians(pmRaDeg);
    const decPm = dec0 + radians(pmDecDeg);

    // Precessione IAU 1976: coordinate medie J2000 -> equatore medio della data.
    const T = (jd(date) - 2451545.0) / 36525;
    const T2 = T * T;
    const T3 = T2 * T;
    const zeta = radians((2306.2181 * T + 0.30188 * T2 + 0.017998 * T3) / 3600);
    const z = radians((2306.2181 * T + 1.09468 * T2 + 0.018203 * T3) / 3600);
    const theta = radians((2004.3109 * T - 0.42665 * T2 - 0.041833 * T3) / 3600);
    const A = Math.cos(decPm) * Math.sin(raPm + zeta);
    const B = Math.cos(theta) * Math.cos(decPm) * Math.cos(raPm + zeta) - Math.sin(theta) * Math.sin(decPm);
    const C = Math.sin(theta) * Math.cos(decPm) * Math.cos(raPm + zeta) + Math.cos(theta) * Math.sin(decPm);
    return { raDeg: norm360(degrees(Math.atan2(A, B) + z)), decDeg: degrees(Math.asin(clamp(C, -1, 1))) };
  }

  function greenwichMeanSiderealDegrees(date) {
    const d = jd(date) - 2451545.0;
    const T = d / 36525;
    return norm360(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38710000);
  }

  function horizontalFromEquatorial(raDeg, decDeg, latDeg, lonDeg, date) {
    const lst = norm360(greenwichMeanSiderealDegrees(date) + lonDeg);
    const hourAngleDeg = ((lst - raDeg + 540) % 360) - 180;
    const H = radians(hourAngleDeg);
    const dec = radians(decDeg);
    const lat = radians(latDeg);
    const sinAlt = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
    const altitude = degrees(Math.asin(clamp(sinAlt, -1, 1)));
    const cosAlt = Math.cos(radians(altitude));
    const sinAz = cosAlt === 0 ? 0 : (-Math.cos(dec) * Math.sin(H)) / cosAlt;
    const cosAzDen = Math.cos(lat) * cosAlt;
    const cosAz = Math.abs(cosAzDen) < 1e-12 ? 0 : (Math.sin(dec) - Math.sin(lat) * Math.sin(radians(altitude))) / cosAzDen;
    const azimuth = norm360(degrees(Math.atan2(sinAz, cosAz)));
    return { altitude, azimuth, hourAngleDeg, lst };
  }

  function sunEquatorial(date) {
    // Approssimazione solare a bassa precisione, sufficiente per classificare giorno/notte.
    const n = jd(date) - 2451545.0;
    const L = norm360(280.460 + 0.9856474 * n);
    const g = radians(norm360(357.528 + 0.9856003 * n));
    const lambda = radians(norm360(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)));
    const epsilon = radians(23.439 - 0.0000004 * n);
    const ra = norm360(degrees(Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda))));
    const dec = degrees(Math.asin(Math.sin(epsilon) * Math.sin(lambda)));
    return { raDeg: ra, decDeg: dec };
  }

  function sunAltitude(date, lat, lon) {
    const sun = sunEquatorial(date);
    return horizontalFromEquatorial(sun.raDeg, sun.decDeg, lat, lon, date).altitude;
  }

  function signedHourAngle(date, lat, lon) {
    const star = getCurrentStarEquatorial(date);
    const lst = norm360(greenwichMeanSiderealDegrees(date) + lon);
    return ((lst - star.raDeg + 540) % 360) - 180;
  }

  function findNextCrossing(type, start, lat, lon) {
    const end = new Date(start.getTime() + 72 * 3600000);
    const stepMs = 4 * 60000;
    let t0 = new Date(start);
    const eq0 = getCurrentStarEquatorial(t0);
    let h0 = type === 'transit' ? signedHourAngle(t0, lat, lon) : horizontalFromEquatorial(eq0.raDeg, eq0.decDeg, lat, lon, t0).altitude;
    for (let t = new Date(start.getTime() + stepMs); t <= end; t = new Date(t.getTime() + stepMs)) {
      const eq = getCurrentStarEquatorial(t);
      const h1 = type === 'transit' ? signedHourAngle(t, lat, lon) : horizontalFromEquatorial(eq.raDeg, eq.decDeg, lat, lon, t).altitude;
      const crossed = type === 'rise' ? (h0 < 0 && h1 >= 0) : type === 'set' ? (h0 > 0 && h1 <= 0) : (h0 < 0 && h1 >= 0);
      if (crossed) {
        const fraction = Math.abs(h1 - h0) < 1e-9 ? 0.5 : clamp(-h0 / (h1 - h0), 0, 1);
        return new Date(t0.getTime() + fraction * (t.getTime() - t0.getTime()));
      }
      t0 = t; h0 = h1;
    }
    return null;
  }

  function cardinal(az) {
    const labels = ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-ovest', 'Ovest', 'Nord-ovest'];
    return labels[Math.round(norm360(az) / 45) % 8];
  }

  function localTime(date, options = {}) {
    return new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', ...options }).format(date);
  }

  function eventDate(date) {
    if (!date) return 'Non disponibile nelle prossime 72 ore';
    const today = new Date();
    const sameDay = date.toDateString() === today.toDateString();
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    const isTomorrow = date.toDateString() === tomorrow.toDateString();
    const day = sameDay ? 'Oggi' : isTomorrow ? 'Domani' : new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: '2-digit', month: 'short' }).format(date);
    return `${day} · ${localTime(date)}`;
  }

  function renderClock() {
    const now = new Date();
    ui.localClock.textContent = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now);
    ui.localDate.textContent = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(now);
    ui.utcClock.textContent = `UTC ${new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(now)}`;
  }

  function renderPosition(now) {
    if (!observer) return;
    const eq = getCurrentStarEquatorial(now);
    const p = horizontalFromEquatorial(eq.raDeg, eq.decDeg, observer.latitude, observer.longitude, now);
    const sunAlt = sunAltitude(now, observer.latitude, observer.longitude);
    const alt = p.altitude;
    const az = p.azimuth;
    ui.altitudeValue.innerHTML = `${alt.toFixed(1).replace('.', ',')}<small>°</small>`;
    ui.altitudeHint.textContent = alt >= 0 ? (alt >= 10 ? 'Sopra l’orizzonte' : 'Molto bassa sull’orizzonte') : 'Sotto l’orizzonte';
    ui.azimuthValue.innerHTML = `${az.toFixed(1).replace('.', ',')}<small>°</small>`;
    ui.azimuthHint.textContent = cardinal(az);
    ui.compassNeedle.style.transform = `translate(-50%,-50%) rotate(${az}deg)`;
    ui.compassCaption.textContent = `${cardinal(az)} · ${az.toFixed(0)}° dall’orizzonte Nord`;
    const markerPct = clamp((alt / 90) * 100, 0, 100);
    ui.horizonMarker.style.left = `${markerPct}%`;
    ui.horizonFill.style.width = `${markerPct}%`;
    ui.horizonPositionText.textContent = alt >= 0 ? `${alt.toFixed(1).replace('.', ',')}° sopra l’orizzonte` : `${Math.abs(alt).toFixed(1).replace('.', ',')}° sotto l’orizzonte`;

    let state, hint, color = '#d8b979';
    if (alt < 0) {
      state = 'Sotto l’orizzonte'; hint = 'Attendi la prossima levata'; color = '#a7b3c3';
    } else if (sunAlt > -6) {
      state = 'Cielo chiaro'; hint = alt > 10 ? 'Stella sopra l’orizzonte, ma il cielo è luminoso' : 'È ancora troppo bassa e c’è luce'; color = '#d5b978';
    } else if (alt < 10) {
      state = 'Bassa'; hint = 'Serve un orizzonte libero'; color = '#d5b978';
    } else if (sunAlt > -12) {
      state = 'Crepuscolo'; hint = 'La luce del cielo riduce il contrasto'; color = '#d5b978';
    } else {
      state = 'Potenzialmente visibile'; hint = 'Cielo buio e orizzonte libero consigliati'; color = '#b7d5b3';
    }
    ui.visibilityValue.textContent = state;
    ui.visibilityValue.style.color = color;
    ui.visibilityHint.textContent = hint;
  }

  function renderEvents(now) {
    if (!observer) return;
    const lat = observer.latitude, lon = observer.longitude;
    const rise = findNextCrossing('rise', now, lat, lon);
    const transit = findNextCrossing('transit', now, lat, lon);
    const set = findNextCrossing('set', now, lat, lon);
    ui.riseTime.textContent = rise ? localTime(rise) : '—'; ui.riseDate.textContent = eventDate(rise);
    ui.transitTime.textContent = transit ? localTime(transit) : '—'; ui.transitDate.textContent = eventDate(transit);
    ui.setTime.textContent = set ? localTime(set) : '—'; ui.setDate.textContent = eventDate(set);
  }

  function recalculate(forceEvents = false) {
    const now = new Date();
    renderClock();
    if (!observer) return;
    renderPosition(now);
    if (forceEvents || now.getTime() - lastCalcAt > 60000) {
      renderEvents(now);
      lastCalcAt = now.getTime();
    }
  }

  function setFeedback(message, isError = false) {
    ui.feedback.textContent = message;
    ui.feedback.style.color = isError ? '#d99a91' : '#9aab9a';
  }

  function getGPS() {
    if (!('geolocation' in navigator)) {
      setFeedback('Questo browser non espone la geolocalizzazione. Usa la ricerca città o le coordinate manuali.', true);
      return;
    }
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      setFeedback('Il GPS richiede una pagina HTTPS o localhost. Avvia il server locale indicato nel README.', true);
      return;
    }
    ui.gpsButton.disabled = true;
    ui.gpsButton.textContent = 'Ricerca posizione…';
    setFeedback('In attesa del permesso di localizzazione del dispositivo…');
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude, accuracy } = position.coords;
      setObserver(latitude, longitude, 'Posizione del dispositivo');
      setFeedback(`Posizione acquisita con precisione indicativa di ±${Math.round(accuracy)} m. Non viene inviata a un server.`);
      ui.gpsButton.disabled = false;
      ui.gpsButton.innerHTML = '<span>◎</span> Aggiorna posizione';
    }, (error) => {
      let message = 'Impossibile ottenere la posizione.';
      if (error.code === error.PERMISSION_DENIED) message = 'Permesso GPS negato. Puoi attivarlo nelle impostazioni del browser oppure inserire una città.';
      else if (error.code === error.POSITION_UNAVAILABLE) message = 'Posizione non disponibile. Controlla GPS e connessione oppure inserisci una città.';
      else if (error.code === error.TIMEOUT) message = 'La richiesta GPS è scaduta. Riprova o inserisci una città.';
      setFeedback(message, true);
      ui.gpsButton.disabled = false;
      ui.gpsButton.innerHTML = '<span>◎</span> Riprova GPS';
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }

  async function searchCity() {
    const query = ui.cityInput.value.trim();
    if (query.length < 2) { setFeedback('Scrivi il nome di una città o di un paese.', true); return; }
    ui.citySearchButton.disabled = true;
    ui.citySearchButton.textContent = '…';
    setFeedback('Ricerca della località…');
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
      const response = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!response.ok) throw new Error(`Servizio di geocodifica: ${response.status}`);
      const results = await response.json();
      if (!results.length) throw new Error('Nessuna località trovata. Prova con città e paese.');
      const place = results[0];
      setObserver(Number(place.lat), Number(place.lon), place.display_name.split(',').slice(0, 2).join(', '));
      setFeedback('Località trovata tramite Nominatim / OpenStreetMap. La ricerca ha inviato il nome della città al servizio esterno.');
    } catch (error) {
      setFeedback(`${error.message || 'Ricerca non riuscita.'} Puoi inserire le coordinate manualmente.`, true);
    } finally {
      ui.citySearchButton.disabled = false;
      ui.citySearchButton.textContent = '↗';
    }
  }

  function useManualCoords() {
    const lat = Number(ui.manualLat.value);
    const lon = Number(ui.manualLon.value);
    if (ui.manualLat.value.trim() === '' || ui.manualLon.value.trim() === '') {
      setFeedback('Inserisci sia la latitudine sia la longitudine.', true); return;
    }
    setObserver(lat, lon, 'Posizione inserita manualmente');
    setFeedback('Coordinate manuali impostate. I calcoli vengono eseguiti nel browser.');
  }

  function initStarfield() {
    const canvas = $('starfield');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0, height = 0, stars = [], raf = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(140, Math.floor(width * height / 8500));
      stars = Array.from({ length: count }, () => ({ x: Math.random() * width, y: Math.random() * height, r: Math.random() * 1.25 + .25, alpha: Math.random() * .6 + .18, phase: Math.random() * Math.PI * 2, speed: Math.random() * .0009 + .0002 }));
      draw(performance.now());
    }
    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        const twinkle = reduced ? 1 : .72 + .28 * Math.sin(time * star.speed + star.phase);
        ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(222, 211, 186, ${star.alpha * twinkle})`; ctx.fill();
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    }
    window.addEventListener('resize', resize, { passive: true }); resize();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && raf) cancelAnimationFrame(raf);
      else if (!document.hidden && !reduced) raf = requestAnimationFrame(draw);
    });
  }

  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach(el => el.classList.add('visible')); return;
    }
    const observerIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); observerIO.unobserve(entry.target); }
      });
    }, { threshold: .12 });
    items.forEach(el => observerIO.observe(el));
  }

  function init() {
    $('yearNow').textContent = String(new Date().getFullYear());
    renderClock();
    ui.gpsButton.addEventListener('click', getGPS);
    ui.citySearchButton.addEventListener('click', searchCity);
    ui.cityInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') searchCity(); });
    ui.manualCoordsButton.addEventListener('click', useManualCoords);
    initStarfield(); initReveal();
    setInterval(() => recalculate(false), 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
