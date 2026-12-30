window.CarnetUtils = (function () {
  function normalize(str) {
    if (!str) return '';
    return String(str)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[œ]/g, 'oe')
      .replace(/[æ]/g, 'ae')
      .replace(/[’']/g, ' ')
      .trim();
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(val) {
    if (val === null || val === undefined || val === '' || isNaN(val)) return '';
    const num = Number(val);
    if (num === 0) return '';
    if (num >= 100) return String(Math.round(num));
    if (num >= 15) return String(Math.round(num * 2) / 2).replace('.5', ',5');

    const whole = Math.floor(num + 1e-6);
    const frac = num - whole;
    const fractions = [
      { v: 0, s: '' },
      { v: 0.25, s: '¼' },
      { v: 1 / 3, s: '⅓' },
      { v: 0.5, s: '½' },
      { v: 2 / 3, s: '⅔' },
      { v: 0.75, s: '¾' },
      { v: 1, s: '' }
    ];
    let best = fractions[0];
    let bestDiff = Infinity;
    for (const f of fractions) {
      const diff = Math.abs(frac - f.v);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = f;
      }
    }
    if (best.v === 1) return String(whole + 1);
    if (best.s) {
      return whole > 0 ? `${whole} ${best.s}` : best.s;
    }
    const rounded = Math.round(num * 10) / 10;
    return String(rounded).replace('.', ',');
  }

  function pluralizeUnit(unit, qty) {
    if (!unit) return '';
    const q = Number(qty) || 0;
    const fixed = ['g', 'kg', 'ml', 'cl', 'l', 'c. à s.', 'c. à c.', 'c. à soupe', 'c. à café'];
    if (fixed.includes(unit)) return unit;
    if (q < 2) return unit;

    const map = {
      'gousse': 'gousses',
      'tranche': 'tranches',
      'brin': 'brins',
      'feuille': 'feuilles',
      'pincée': 'pincées',
      'botte': 'bottes',
      'bouquet': 'bouquets',
      'boîte': 'boîtes',
      'bocal': 'bocaux',
      'pot': 'pots',
      'verre': 'verres',
      'tasse': 'tasses',
      'poignée': 'poignées',
      'filet': 'filets',
      'pavé': 'pavés',
      'morceau': 'morceaux',
      'branche': 'branches',
      'cube': 'cubes',
      'sachet': 'sachets',
      'boule': 'boules',
      'rouleau': 'rouleaux',
      'œuf': 'œufs',
      'pièce': 'pièces',
      'noisette': 'noisettes',
      'noix': 'noix',
      'zeste': 'zestes',
      'trait': 'traits',
      'pâte': 'pâtes',
      'bol': 'bols',
      'bâton': 'bâtons'
    };
    return map[unit] || unit;
  }

  function startsWithVowel(str) {
    return /^[aeiouyhàâäéèêëîïôöùûüœ]/i.test((str || '').trim());
  }

  function formatIngredientLine(ing, scale) {
    const rawQty = ing.qty;
    const scaled = (typeof rawQty === 'number' && !isNaN(rawQty)) ? rawQty * scale : null;
    const name = ing.name || '';
    const note = ing.note ? ` (${ing.note})` : '';

    if (scaled === null || scaled === 0) {
      return `${name}${note}`;
    }

    const qStr = formatNumber(scaled);
    const unit = pluralizeUnit(ing.unit || '', scaled);
    if (!unit) {
      return `${qStr} ${name}${note}`;
    }

    const noDeUnits = ['pièce', 'pièces', 'œuf', 'œufs'];
    if (noDeUnits.includes(unit)) {
      return `${qStr} ${name}${note}`;
    }
    const shortUnits = ['g', 'kg', 'ml', 'cl', 'l'];
    if (shortUnits.includes(unit)) {
      const link = startsWithVowel(name) ? 'd’' : 'de ';
      return `${qStr} ${unit} ${link}${name}${note}`;
    }
    const link = startsWithVowel(name) ? 'd’' : 'de ';
    return `${qStr} ${unit} ${link}${name}${note}`;
  }

  function formatMinutes(min) {
    const n = Number(min) || 0;
    if (n <= 0) return '—';
    if (n < 60) return `${n} min`;
    const h = Math.floor(n / 60);
    const m = n % 60;
    if (m === 0) return `${h} h`;
    return `${h} h ${String(m).padStart(2, '0')}`;
  }

  function formatTimer(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  // Highlight clickable minute/hour durations inside a recipe step
  function decorateStepWithTimers(text, recipeTitle) {
    const escaped = escapeHtml(text);
    const regex = /(\b\d+\s*(?:h|heure|heures)\s*(?:\d{1,2})?|\b\d+\s*(?:à\s*\d+\s*)?min(?:utes?)?\b)/gi;
    return escaped.replace(regex, function (match) {
      const minutes = parseDurationMinutes(match);
      if (!minutes || minutes < 1 || minutes > 480) return match;
      return `<button type="button" class="timer-chip" data-timer-minutes="${minutes}" data-timer-label="${escapeHtml(recipeTitle)}" title="Lancer un minuteur de ${minutes} min">⏱ ${match}</button>`;
    });
  }

  function parseDurationMinutes(label) {
    const s = label.toLowerCase();
    const hm = s.match(/(\d+)\s*(?:h|heure|heures)\s*(\d{1,2})?/);
    if (hm) {
      return parseInt(hm[1], 10) * 60 + (hm[2] ? parseInt(hm[2], 10) : 0);
    }
    const mm = s.match(/(\d+)/);
    return mm ? parseInt(mm[1], 10) : 0;
  }

  function getCurrentSeason() {
    const month = new Date().getMonth(); // 0-11
    if (month >= 2 && month <= 4) return 'printemps';
    if (month >= 5 && month <= 7) return 'ete';
    if (month >= 8 && month <= 10) return 'automne';
    return 'hiver';
  }

  function seasonLabel(id) {
    const map = {
      printemps: 'Printemps',
      ete: 'Été',
      automne: 'Automne',
      hiver: 'Hiver',
      toutes: 'Toute saison'
    };
    return map[id] || id;
  }

  function formatFrenchDate() {
    try {
      return new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
    } catch (e) {
      return 'Édition du jour';
    }
  }

  function safeGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Storage full or restricted; fail silently
    }
  }

  function recipeMatchesPantry(recipe, selectedPantry) {
    if (!selectedPantry.length) return { matched: [], missing: [], ratio: 0 };
    const normSelected = selectedPantry.map(normalize);
    const matched = [];
    const missing = [];

    const ignoredBasics = new Set([
      'sel', 'poivre', 'sel fin', 'poivre noir', 'eau', 'huile d olive',
      'huile', 'fleur de sel', 'glacons', 'eau froide', 'eau chaude', 'eau tiede'
    ]);

    for (const ing of recipe.ingredients) {
      const normName = normalize(ing.name);
      if (ignoredBasics.has(normName)) continue;
      const isHit = normSelected.some(p => normName.includes(p) || p.includes(normName));
      if (isHit) {
        matched.push(ing.name);
      } else {
        missing.push(ing.name);
      }
    }
    const total = matched.length + missing.length;
    return {
      matched,
      missing,
      ratio: total ? matched.length / total : 0
    };
  }

  function playChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const notes = [587.33, 880, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.16 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.16);
        osc.stop(ctx.currentTime + i * 0.16 + 0.6);
      });
    } catch (e) {
      // ignore audio errors
    }
  }

  function slugify(str) {
    return normalize(str).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function getCategory(id) {
    return (window.CARNET_META.categories || []).find(c => c.id === id) || {
      id: id,
      name: id,
      shortName: id,
      accent: '#7A5C48',
      tint: '#F5EFE9',
      icon: 'bowl',
      image: 'images/cat-mijotes.png'
    };
  }

  return {
    normalize,
    escapeHtml,
    formatNumber,
    pluralizeUnit,
    formatIngredientLine,
    formatMinutes,
    formatTimer,
    decorateStepWithTimers,
    getCurrentSeason,
    seasonLabel,
    formatFrenchDate,
    safeGet,
    safeSet,
    recipeMatchesPantry,
    playChime,
    slugify,
    getCategory
  };
})();
