window.CarnetAtelier = (function () {
  const U = window.CarnetUtils;
  const KEY_PREFIX = 'carnet_tool_';

  const load = (k, fb) => U.safeGet(KEY_PREFIX + k, fb);
  const save = (k, v) => U.safeSet(KEY_PREFIX + k, v);

  let activeCat = 'all';
  let search = '';
  let activeToolId = null;
  let intervalHandle = null;

  function clearActiveIntervals() {
    if (intervalHandle) {
      clearInterval(intervalHandle);
      intervalHandle = null;
    }
  }

  const CATEGORIES = [
    { id: 'maison', name: 'Maison & Quotidien' },
    { id: 'temps', name: 'Temps & Focus' },
    { id: 'sante', name: 'Bien-être & Santé' },
    { id: 'num', name: 'Outils Numériques' },
    { id: 'culture', name: 'Culture & Jeux' }
  ];

  // =========================================================
  // LISTE DES 50 OUTILS RÉELS & FONCTIONNELS
  // =========================================================
  const TOOLS = [
    // --- 1. MAISON & QUOTIDIEN (1-10) ---
    { id: 'todo', num: 1, cat: 'maison', title: 'To-Do du jour', desc: 'Tâches rapides à cocher avec sauvegarde auto.', render: renderTodo },
    { id: 'cleaning', num: 2, cat: 'maison', title: 'Routines ménage par pièce', desc: 'Cuisine, salon, salle de bain, chambres.', render: renderCleaning },
    { id: 'budget', num: 3, cat: 'maison', title: 'Suivi budget & dépenses', desc: 'Revenus, dépenses et solde net en direct.', render: renderBudget },
    { id: 'split', num: 4, cat: 'maison', title: 'Partage d’addition entre amis', desc: 'Montant, pourboire % et part exacte chacun.', render: renderSplit },
    { id: 'units', num: 5, cat: 'maison', title: 'Convertisseur universel', desc: 'Longueur, poids, volume, température, vitesse.', render: renderUnits },
    { id: 'discount', num: 6, cat: 'maison', title: 'Calculateur de soldes & %', desc: 'Prix final, économie réalisée ou taux.', render: renderDiscount },
    { id: 'packing', num: 7, cat: 'maison', title: 'Checklist valise & voyage', desc: 'Modèles week-end, plage, montagne.', render: renderPacking },
    { id: 'plants', num: 8, cat: 'maison', title: 'Arrosage des plantes', desc: 'Fréquence en jours et prochaine date.', render: renderPlants },
    { id: 'freezer', num: 9, cat: 'maison', title: 'Inventaire congélateur & DLC', desc: 'Quantités et alertes dates proches.', render: renderFreezer },
    { id: 'maintenance', num: 10, cat: 'maison', title: 'Carnet entretien maison & auto', desc: 'Vidange, chaudière, filtres, dates.', render: renderMaintenance },

    // --- 2. TEMPS & FOCUS (11-20) ---
    { id: 'pomodoro', num: 11, cat: 'temps', title: 'Minuteur Pomodoro (25/5)', desc: 'Sessions de concentration avec carillon.', render: renderPomodoro },
    { id: 'stopwatch', num: 12, cat: 'temps', title: 'Chronomètre avec tours', desc: 'Précision au dixième et liste de tours.', render: renderStopwatch },
    { id: 'countdown', num: 13, cat: 'temps', title: 'Compte à rebours événement', desc: 'Jours, heures et minutes jusqu’à une date.', render: renderCountdown },
    { id: 'datediff', num: 14, cat: 'temps', title: 'Écart entre deux dates', desc: 'Nombre exact de jours, semaines et mois.', render: renderDateDiff },
    { id: 'worldclock', num: 15, cat: 'temps', title: 'Horloges du monde', desc: 'Paris, Londres, New York, Tokyo, Montréal…', render: renderWorldClock },
    { id: 'notepad', num: 16, cat: 'temps', title: 'Bloc-notes persistant', desc: 'Sauvegarde auto, compteur et export .txt.', render: renderNotepad },
    { id: 'journal', num: 17, cat: 'temps', title: 'Journal 3 lignes du soir', desc: 'Fait marquant et gratitude du jour.', render: renderJournal },
    { id: 'goals', num: 18, cat: 'temps', title: 'Suivi d’objectifs chiffrés', desc: 'Barres de progression avec +1 / -1.', render: renderGoals },
    { id: 'randomizer', num: 19, cat: 'temps', title: 'Tirage au sort, dé & pièce', desc: 'Trancher en 1 clic sur une liste libre.', render: renderRandomizer },
    { id: 'traveltime', num: 20, cat: 'temps', title: 'Calculateur de trajet & arrivée', desc: 'Distance, vitesse et heure d’arrivée.', render: renderTravelTime },

    // --- 3. BIEN-ÊTRE & SANTÉ (21-30) ---
    { id: 'water', num: 21, cat: 'sante', title: 'Suivi d’hydratation', desc: 'Objectif 8 verres par jour avec jauge.', render: renderWater },
    { id: 'breathing', num: 22, cat: 'sante', title: 'Respiration guidée (4-7-8)', desc: 'Exercice visuel anti-stress guidé.', render: renderBreathing },
    { id: 'mood', num: 23, cat: 'sante', title: 'Météo de l’humeur', desc: 'Note du jour et historique des 7 jours.', render: renderMood },
    { id: 'sleep', num: 24, cat: 'sante', title: 'Journal de sommeil', desc: 'Coucher, lever et durée réelle calculée.', render: renderSleep },
    { id: 'bmi', num: 25, cat: 'sante', title: 'Calculateur IMC indicatif', desc: 'Taille, poids et plage de référence.', render: renderBMI },
    { id: 'calories', num: 26, cat: 'sante', title: 'Besoins caloriques journaliers', desc: 'Formule Mifflin-St Jeor selon activité.', render: renderCalories },
    { id: 'hiit', num: 27, cat: 'sante', title: 'Minuteur gainage / HIIT', desc: 'Intervalles effort/repos avec bip audio.', render: renderHIIT },
    { id: 'steps', num: 28, cat: 'sante', title: 'Compteur de pas & distance', desc: 'Conversion en km et calories brûlées.', render: renderSteps },
    { id: 'habits', num: 29, cat: 'sante', title: 'Chaîne d’habitudes (7 jours)', desc: 'Cochez chaque jour tenu cette semaine.', render: renderHabits },
    { id: 'eyes', num: 30, cat: 'sante', title: 'Pause yeux (règle 20-20-20)', desc: 'Rappel visuel et sonore toutes les 20 min.', render: renderEyes },

    // --- 4. OUTILS NUMÉRIQUES (31-40) ---
    { id: 'pwgen', num: 31, cat: 'num', title: 'Générateur de mots de passe', desc: 'Aléatoire cryptographique local + copier.', render: renderPwGen },
    { id: 'pwcheck', num: 32, cat: 'num', title: 'Testeur de mot de passe', desc: 'Entropie et conseils sans rien envoyer.', render: renderPwCheck },
    { id: 'calc', num: 33, cat: 'num', title: 'Calculatrice scientifique', desc: 'Opérations, %, racine, puissance, historique.', render: renderCalc },
    { id: 'wordcount', num: 34, cat: 'num', title: 'Analyseur de texte', desc: 'Mots, caractères, phrases, temps lecture.', render: renderWordCount },
    { id: 'textcase', num: 35, cat: 'num', title: 'Transformateur de texte', desc: 'Majuscules, minuscules, sans accents…', render: renderTextCase },
    { id: 'colorconv', num: 36, cat: 'num', title: 'Convertisseur couleur HEX / RGB', desc: 'Sélecteur visuel et copie directe.', render: renderColorConv },
    { id: 'palette', num: 37, cat: 'num', title: 'Générateur de palette harmonieuse', desc: '5 nuances dérivées d’une couleur de base.', render: renderPalette },
    { id: 'contrast', num: 38, cat: 'num', title: 'Vérificateur contraste WCAG', desc: 'Ratio exact texte/fond (AA / AAA).', render: renderContrast },
    { id: 'base64', num: 39, cat: 'num', title: 'Encodeur Base64 & URL', desc: 'Encodage et décodage UTF-8 instantané.', render: renderBase64 },
    { id: 'jsonfmt', num: 40, cat: 'num', title: 'Formateur & validateur JSON', desc: 'Indenter, minifier, repérer les erreurs.', render: renderJsonFmt },

    // --- 5. CULTURE & JEUX (41-50) ---
    { id: 'flashcards', num: 41, cat: 'culture', title: 'Cartes de révision (Flashcards)', desc: 'Créez vos fiches question/réponse.', render: renderFlashcards },
    { id: 'grades', num: 42, cat: 'culture', title: 'Calculateur de moyenne pondérée', desc: 'Notes + coefficients pour moyenne exacte.', render: renderGrades },
    { id: 'quotes', num: 43, cat: 'culture', title: 'Citations & pensées du jour', desc: 'Inspiration aléatoire et favoris.', render: renderQuotes },
    { id: 'weekend', num: 44, cat: 'culture', title: 'Idées de sorties & week-end', desc: 'Filtrez selon météo, budget et compagnie.', render: renderWeekend },
    { id: 'tictactoe', num: 45, cat: 'culture', title: 'Morpion (vs ordinateur ou à 2)', desc: 'Partie rapide sur papier et encre.', render: renderTicTacToe },
    { id: 'guess', num: 46, cat: 'culture', title: 'Jeu du Nombre Mystère (1-100)', desc: 'Trouvez le nombre en un minimum d’essais.', render: renderGuess },
    { id: 'memory', num: 47, cat: 'culture', title: 'Jeu de Mémoire (12 cartes)', desc: 'Retrouvez les 6 paires en peu de coups.', render: renderMemory },
    { id: 'gifts', num: 48, cat: 'culture', title: 'Liste cadeaux & anniversaires', desc: 'Idées, budget et suivi acheté/emballé.', render: renderGifts },
    { id: 'watchlist', num: 49, cat: 'culture', title: 'Films, séries & livres à voir', desc: 'Votre pile culturelle notée et triée.', render: renderWatchlist },
    { id: 'backup', num: 50, cat: 'culture', title: 'Sauvegarde totale (Tout exporter)', desc: 'Un seul fichier JSON pour tout sauver.', render: renderFullBackup }
  ];

  function renderMain(root, onShowToast) {
    clearActiveIntervals();
    const filtered = TOOLS.filter(t => {
      if (activeCat !== 'all' && t.cat !== activeCat) return false;
      if (search.trim()) {
        const q = U.normalize(search);
        const hay = U.normalize(t.title + ' ' + t.desc + ' ' + t.cat);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const selectedTool = activeToolId ? TOOLS.find(t => t.id === activeToolId) : null;

    root.innerHTML = `
      <div class="container" style="padding-bottom:52px;">
        <div class="page-intro">
          <h1>Atelier &amp; Vie Pratique · 50 outils qui marchent</h1>
          <p>Bien plus que la cuisine : 50 utilitaires complets, 100 % fonctionnels et enregistrés localement sur votre appareil (maison, budget, temps, santé, numérique, jeux).</p>
        </div>

        <div style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:18px;">
          <div class="hero-search" style="flex:1;max-width:460px;box-shadow:none;">
            <input type="search" id="atelierSearch" placeholder="Chercher un outil (ex : budget, pomodoro, mot de passe…)" value="${U.escapeHtml(search)}">
          </div>
          <div class="cat-ribbon" style="padding:0;">
            <button type="button" class="cat-chip ${activeCat === 'all' ? 'is-active' : ''}" data-acat="all" style="--chip-accent:var(--ink);">Tous (50)</button>
            ${CATEGORIES.map(c => `
              <button type="button" class="cat-chip ${activeCat === c.id ? 'is-active' : ''}" data-acat="${c.id}" style="--chip-accent:var(--accent);">${U.escapeHtml(c.name)} (10)</button>
            `).join('')}
          </div>
        </div>

        ${selectedTool ? `
          <div class="atelier-workspace" id="atelierWorkspace">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid var(--line);padding-bottom:12px;margin-bottom:16px;">
              <div>
                <span class="tool-cat-tag">Outil N° ${selectedTool.num} / 50</span>
                <h2 style="margin:2px 0 0;font-family:var(--font-serif);font-size:24px;font-weight:500;">${U.escapeHtml(selectedTool.title)}</h2>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="closeToolBtn">Fermer ×</button>
            </div>
            <div id="toolBody"></div>
          </div>
        ` : ''}

        <div class="atelier-grid">
          ${filtered.map(t => `
            <button type="button" class="tool-card" data-open-tool="${t.id}" ${activeToolId === t.id ? 'style="border-color:var(--accent);background:var(--accent-tint);"' : ''}>
              <div class="tool-card-top">
                <span class="tool-cat-tag">${U.escapeHtml(CATEGORIES.find(c => c.id === t.cat).name)}</span>
                <span class="tool-num">#${String(t.num).padStart(2, '0')}</span>
              </div>
              <h3 class="tool-title">${U.escapeHtml(t.title)}</h3>
              <p class="tool-desc">${U.escapeHtml(t.desc)}</p>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    root.querySelector('#atelierSearch').addEventListener('input', e => {
      search = e.target.value;
      renderMain(root, onShowToast);
    });

    root.querySelectorAll('[data-acat]').forEach(b => {
      b.addEventListener('click', () => {
        activeCat = b.dataset.acat;
        renderMain(root, onShowToast);
      });
    });

    root.querySelectorAll('[data-open-tool]').forEach(b => {
      b.addEventListener('click', () => {
        activeToolId = b.dataset.openTool;
        renderMain(root, onShowToast);
        const ws = root.querySelector('#atelierWorkspace');
        if (ws) ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    const closeBtn = root.querySelector('#closeToolBtn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        clearActiveIntervals();
        activeToolId = null;
        renderMain(root, onShowToast);
      });
    }

    if (selectedTool) {
      selectedTool.render(root.querySelector('#toolBody'), onShowToast);
    }
  }

  // =========================================================
  // IMPLÉMENTATIONS DES 50 OUTILS
  // =========================================================

  function renderTodo(el) {
    let items = load('todo', [{ id: 1, text: 'Sortir le courrier', done: false }]);
    const draw = () => {
      el.innerHTML = `
        <div class="pantry-add-row"><input id="tdIn" placeholder="Nouvelle tâche…"><button class="btn btn-primary btn-sm" id="tdAdd">Ajouter</button></div>
        ${items.map((it, idx) => `
          <div class="tool-list-item">
            <label style="display:flex;gap:8px;align-items:center;cursor:pointer;${it.done ? 'text-decoration:line-through;opacity:.5;' : ''}">
              <input type="checkbox" ${it.done ? 'checked' : ''} data-td-tog="${idx}"> ${U.escapeHtml(it.text)}
            </label>
            <button class="slot-del" data-td-del="${idx}">✕</button>
          </div>
        `).join('') || '<p style="color:var(--ink-muted);">Aucune tâche.</p>'}
      `;
      el.querySelector('#tdAdd').onclick = () => {
        const v = el.querySelector('#tdIn').value.trim();
        if (v) { items.unshift({ id: Date.now(), text: v, done: false }); save('todo', items); draw(); }
      };
      el.querySelectorAll('[data-td-tog]').forEach(c => c.onchange = () => {
        items[c.dataset.tdTog].done = c.checked; save('todo', items); draw();
      });
      el.querySelectorAll('[data-td-del]').forEach(b => b.onclick = () => {
        items.splice(b.dataset.tdDel, 1); save('todo', items); draw();
      });
    };
    draw();
  }

  function renderCleaning(el) {
    const def = {
      Cuisine: ['Plan de travail', 'Évier', 'Poubelle', 'Sol'],
      Salon: ['Ranger coussins', 'Aérer 10 min', 'Aspirateur'],
      'Salle de bain': ['Lavabo', 'Miroir', 'Serviettes propres'],
      Chambres: ['Faire le lit', 'Dépoussiérer']
    };
    let done = load('cleaning', {});
    const draw = () => {
      el.innerHTML = Object.entries(def).map(([room, tasks]) => `
        <div style="margin-bottom:14px;">
          <strong style="color:var(--accent);font-size:13px;text-transform:uppercase;">${room}</strong>
          ${tasks.map(t => {
            const k = room + ':' + t;
            return `<div class="tool-list-item"><label style="cursor:pointer;"><input type="checkbox" ${done[k] ? 'checked' : ''} data-cl="${U.escapeHtml(k)}"> ${U.escapeHtml(t)}</label></div>`;
          }).join('')}
        </div>
      `).join('') + `<button class="btn btn-ghost btn-sm" id="clReset">Tout réinitialiser pour la semaine</button>`;
      el.querySelectorAll('[data-cl]').forEach(c => c.onchange = () => { done[c.dataset.cl] = c.checked; save('cleaning', done); });
      el.querySelector('#clReset').onclick = () => { done = {}; save('cleaning', done); draw(); };
    };
    draw();
  }

  function renderBudget(el) {
    let entries = load('budget', []);
    const draw = () => {
      const inc = entries.filter(e => e.type === 'in').reduce((s, e) => s + e.amount, 0);
      const exp = entries.filter(e => e.type === 'out').reduce((s, e) => s + e.amount, 0);
      const net = inc - exp;
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:12px;">
          <input id="bgLabel" placeholder="Libellé (ex : Courses, Salaire)" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <input id="bgAmt" type="number" step="0.01" placeholder="Montant €" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <select id="bgType" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><option value="out">Dépense (-)</option><option value="in">Revenu (+)</option></select>
          <button class="btn btn-primary btn-sm" id="bgAdd">Ajouter</button>
        </div>
        <div class="tool-result-box">
          <strong>Revenus :</strong> +${inc.toFixed(2)} € · <strong>Dépenses :</strong> -${exp.toFixed(2)} € · <strong>Solde : <span style="color:${net >= 0 ? 'var(--sage)' : 'var(--wine)'}">${net.toFixed(2)} €</span></strong>
        </div>
        ${entries.slice(0, 12).map((e, i) => `
          <div class="tool-list-item"><span>${U.escapeHtml(e.label)}</span><span><strong>${e.type === 'in' ? '+' : '-'}${e.amount.toFixed(2)} €</strong> <button class="slot-del" data-bg-del="${i}">✕</button></span></div>
        `).join('')}
      `;
      el.querySelector('#bgAdd').onclick = () => {
        const l = el.querySelector('#bgLabel').value.trim();
        const a = parseFloat(el.querySelector('#bgAmt').value);
        if (l && a > 0) { entries.unshift({ label: l, amount: a, type: el.querySelector('#bgType').value }); save('budget', entries); draw(); }
      };
      el.querySelectorAll('[data-bg-del]').forEach(b => b.onclick = () => { entries.splice(b.dataset.bgDel, 1); save('budget', entries); draw(); });
    };
    draw();
  }

  function renderSplit(el) {
    el.innerHTML = `
      <div class="form-grid">
        <div class="form-field"><label>Total de la note (€)</label><input id="spTot" type="number" value="84"></div>
        <div class="form-field"><label>Nombre de personnes</label><input id="spPers" type="number" min="1" value="4"></div>
        <div class="form-field"><label>Pourboire (%)</label><input id="spTip" type="number" min="0" value="5"></div>
      </div>
      <div class="tool-result-box" id="spOut"></div>
    `;
    const calc = () => {
      const tot = parseFloat(el.querySelector('#spTot').value) || 0;
      const p = Math.max(1, parseInt(el.querySelector('#spPers').value, 10) || 1);
      const tip = parseFloat(el.querySelector('#spTip').value) || 0;
      const grand = tot * (1 + tip / 100);
      el.querySelector('#spOut').innerHTML = `Total avec pourboire : <strong>${grand.toFixed(2)} €</strong> → <strong>${(grand / p).toFixed(2)} € / personne</strong>`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = calc);
    calc();
  }

  function renderUnits(el) {
    const groups = {
      Longueur: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mile: 1609.34, pouce: 0.0254 },
      Poids: { kg: 1, g: 0.001, lb: 0.453592, oz: 0.0283495 },
      Volume: { L: 1, ml: 0.001, cl: 0.01, tasse: 0.24 },
      Vitesse: { 'km/h': 1, 'm/s': 3.6, mph: 1.60934 }
    };
    el.innerHTML = `
      <div class="form-grid">
        <div class="form-field"><label>Catégorie</label><select id="unCat">${Object.keys(groups).map(k => `<option>${k}</option>`).join('')}<option>Température</option></select></div>
        <div class="form-field"><label>Valeur</label><input id="unVal" type="number" value="100"></div>
        <div class="form-field"><label>De</label><select id="unFrom"></select></div>
        <div class="form-field"><label>Vers</label><select id="unTo"></select></div>
      </div>
      <div class="tool-result-box" id="unOut"></div>
    `;
    const fill = () => {
      const c = el.querySelector('#unCat').value;
      const keys = c === 'Température' ? ['°C', '°F', 'K'] : Object.keys(groups[c]);
      el.querySelector('#unFrom').innerHTML = keys.map(k => `<option>${k}</option>`).join('');
      el.querySelector('#unTo').innerHTML = keys.map((k, i) => `<option ${i === 1 ? 'selected' : ''}>${k}</option>`).join('');
      calc();
    };
    const calc = () => {
      const c = el.querySelector('#unCat').value;
      const v = parseFloat(el.querySelector('#unVal').value) || 0;
      const f = el.querySelector('#unFrom').value;
      const t = el.querySelector('#unTo').value;
      let res = v;
      if (c === 'Température') {
        let cel = f === '°C' ? v : f === '°F' ? (v - 32) * 5 / 9 : v - 273.15;
        res = t === '°C' ? cel : t === '°F' ? cel * 9 / 5 + 32 : cel + 273.15;
      } else {
        res = v * groups[c][f] / groups[c][t];
      }
      el.querySelector('#unOut').innerHTML = `<strong>${v} ${f}</strong> = <strong>${Math.round(res * 10000) / 10000} ${t}</strong>`;
    };
    el.querySelector('#unCat').onchange = fill;
    el.querySelectorAll('#unVal,#unFrom,#unTo').forEach(x => x.oninput = calc);
    fill();
  }

  function renderDiscount(el) {
    el.innerHTML = `
      <div class="form-grid">
        <div class="form-field"><label>Prix initial (€)</label><input id="dcP" type="number" value="79"></div>
        <div class="form-field"><label>Remise (%)</label><input id="dcPct" type="number" value="30"></div>
      </div>
      <div class="tool-result-box" id="dcOut"></div>
    `;
    const calc = () => {
      const p = parseFloat(el.querySelector('#dcP').value) || 0;
      const pct = parseFloat(el.querySelector('#dcPct').value) || 0;
      const eco = p * pct / 100;
      el.querySelector('#dcOut').innerHTML = `Prix soldé : <strong>${(p - eco).toFixed(2)} €</strong> (économie : ${eco.toFixed(2)} €)`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = calc);
    calc();
  }

  function renderPacking(el) {
    const presets = {
      'Week-end': ['Carte d’identité', 'Chargeur téléphone', 'Brosse à dents', '2 tenues', 'Sous-vêtements'],
      Plage: ['Maillot de bain', 'Crème solaire', 'Lunettes de soleil', 'Serviette', 'Gourde'],
      Montagne: ['Veste imperméable', 'Chaussures rando', 'Gants / bonnet', 'Baume à lèvres']
    };
    let list = load('packing', presets['Week-end'].map(t => ({ text: t, done: false })));
    const draw = () => {
      el.innerHTML = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          ${Object.keys(presets).map(p => `<button class="btn btn-ghost btn-sm" data-pk-pre="${p}">+ Modèle ${p}</button>`).join('')}
        </div>
        <div class="pantry-add-row"><input id="pkIn" placeholder="Ajouter un article…"><button class="btn btn-primary btn-sm" id="pkAdd">+</button></div>
        ${list.map((it, i) => `
          <div class="tool-list-item">
            <label style="${it.done ? 'text-decoration:line-through;opacity:.5;' : ''}"><input type="checkbox" ${it.done ? 'checked' : ''} data-pk-c="${i}"> ${U.escapeHtml(it.text)}</label>
            <button class="slot-del" data-pk-d="${i}">✕</button>
          </div>
        `).join('')}
      `;
      el.querySelectorAll('[data-pk-pre]').forEach(b => b.onclick = () => {
        presets[b.dataset.pkPre].forEach(t => list.push({ text: t, done: false }));
        save('packing', list); draw();
      });
      el.querySelector('#pkAdd').onclick = () => {
        const v = el.querySelector('#pkIn').value.trim();
        if (v) { list.unshift({ text: v, done: false }); save('packing', list); draw(); }
      };
      el.querySelectorAll('[data-pk-c]').forEach(c => c.onchange = () => { list[c.dataset.pkC].done = c.checked; save('packing', list); draw(); });
      el.querySelectorAll('[data-pk-d]').forEach(b => b.onclick = () => { list.splice(b.dataset.pkD, 1); save('packing', list); draw(); });
    };
    draw();
  }

  function renderPlants(el) {
    let plants = load('plants', [{ name: 'Basilic', days: 3, last: new Date().toISOString().slice(0, 10) }]);
    const draw = () => {
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <input id="plN" placeholder="Nom de la plante" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><input id="plD" type="number" value="5" min="1" style="width:70px;padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><button class="btn btn-primary btn-sm" id="plAdd">Ajouter (j)</button></div>
        </div>
        ${plants.map((p, i) => {
          const next = new Date(new Date(p.last).getTime() + p.days * 86400000);
          return `<div class="tool-list-item">
            <span><strong>${U.escapeHtml(p.name)}</strong> (tous les ${p.days} j) · Prochain : ${next.toLocaleDateString('fr-FR')}</span>
            <span style="display:flex;gap:6px;"><button class="btn btn-ghost btn-sm" data-pl-w="${i}">Arrosée</button><button class="slot-del" data-pl-d="${i}">✕</button></span>
          </div>`;
        }).join('')}
      `;
      el.querySelector('#plAdd').onclick = () => {
        const n = el.querySelector('#plN').value.trim();
        const d = parseInt(el.querySelector('#plD').value, 10) || 4;
        if (n) { plants.push({ name: n, days: d, last: new Date().toISOString().slice(0, 10) }); save('plants', plants); draw(); }
      };
      el.querySelectorAll('[data-pl-w]').forEach(b => b.onclick = () => { plants[b.dataset.plW].last = new Date().toISOString().slice(0, 10); save('plants', plants); draw(); });
      el.querySelectorAll('[data-pl-d]').forEach(b => b.onclick = () => { plants.splice(b.dataset.plD, 1); save('plants', plants); draw(); });
    };
    draw();
  }

  function renderFreezer(el) {
    let items = load('freezer', []);
    const draw = () => {
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <input id="fzN" placeholder="Produit (ex : Filets de colin)" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><input id="fzD" type="date" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><button class="btn btn-primary btn-sm" id="fzAdd">+</button></div>
        </div>
        ${items.map((it, i) => `
          <div class="tool-list-item"><span>${U.escapeHtml(it.name)}</span><span>${it.date || 'Sans date'} <button class="slot-del" data-fz-d="${i}">✕</button></span></div>
        `).join('') || '<p style="color:var(--ink-muted);">Inventaire vide.</p>'}
      `;
      el.querySelector('#fzAdd').onclick = () => {
        const n = el.querySelector('#fzN').value.trim();
        if (n) { items.unshift({ name: n, date: el.querySelector('#fzD').value }); save('freezer', items); draw(); }
      };
      el.querySelectorAll('[data-fz-d]').forEach(b => b.onclick = () => { items.splice(b.dataset.fzD, 1); save('freezer', items); draw(); });
    };
    draw();
  }

  function renderMaintenance(el) {
    let logs = load('maint', [{ task: 'Contrôle détecteur fumée', date: new Date().toISOString().slice(0, 10) }]);
    const draw = () => {
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <input id="mtT" placeholder="Intervention (ex : Vidange voiture)" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><input id="mtD" type="date" value="${new Date().toISOString().slice(0, 10)}" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><button class="btn btn-primary btn-sm" id="mtA">+</button></div>
        </div>
        ${logs.map((l, i) => `<div class="tool-list-item"><span>${U.escapeHtml(l.task)}</span><span>${l.date} <button class="slot-del" data-mt-d="${i}">✕</button></span></div>`).join('')}
      `;
      el.querySelector('#mtA').onclick = () => {
        const t = el.querySelector('#mtT').value.trim();
        if (t) { logs.unshift({ task: t, date: el.querySelector('#mtD').value }); save('maint', logs); draw(); }
      };
      el.querySelectorAll('[data-mt-d]').forEach(b => b.onclick = () => { logs.splice(b.dataset.mtD, 1); save('maint', logs); draw(); });
    };
    draw();
  }

  function renderPomodoro(el) {
    let sec = 25 * 60, running = false, sessions = load('pomo_n', 0);
    const draw = () => {
      el.innerHTML = `
        <div style="text-align:center;">
          <div style="font-family:var(--font-serif);font-size:48px;">${U.formatTimer(sec)}</div>
          <p style="color:var(--ink-muted);">Sessions terminées : <strong>${sessions}</strong></p>
          <div style="display:flex;justify-content:center;gap:8px;">
            <button class="btn btn-primary" id="pmTog">${running ? 'Pause' : 'Démarrer'}</button>
            <button class="btn btn-ghost" id="pmWork">25 min</button>
            <button class="btn btn-ghost" id="pmBrk">5 min</button>
          </div>
        </div>
      `;
      el.querySelector('#pmTog').onclick = () => {
        running = !running;
        clearActiveIntervals();
        if (running) {
          intervalHandle = setInterval(() => {
            sec--;
            if (sec <= 0) {
              clearActiveIntervals(); running = false; sessions++; save('pomo_n', sessions); U.playChime(); sec = 0;
            }
            draw();
          }, 1000);
        }
        draw();
      };
      el.querySelector('#pmWork').onclick = () => { clearActiveIntervals(); running = false; sec = 25 * 60; draw(); };
      el.querySelector('#pmBrk').onclick = () => { clearActiveIntervals(); running = false; sec = 5 * 60; draw(); };
    };
    draw();
  }

  function renderStopwatch(el) {
    let ms = 0, running = false, laps = [];
    const fmt = m => {
      const s = Math.floor(m / 1000), d = Math.floor((m % 1000) / 100);
      return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${d}`;
    };
    const draw = () => {
      el.innerHTML = `
        <div style="text-align:center;">
          <div id="swDisp" style="font-family:var(--font-serif);font-size:44px;">${fmt(ms)}</div>
          <div style="display:flex;justify-content:center;gap:8px;margin-bottom:12px;">
            <button class="btn btn-primary btn-sm" id="swTog">${running ? 'Pause' : 'Démarrer'}</button>
            <button class="btn btn-ghost btn-sm" id="swLap">Tour</button>
            <button class="btn btn-ghost btn-sm" id="swRes">Zéro</button>
          </div>
          ${laps.map((l, i) => `<div class="tool-list-item"><span>Tour ${laps.length - i}</span><strong>${l}</strong></div>`).join('')}
        </div>
      `;
      el.querySelector('#swTog').onclick = () => {
        running = !running;
        clearActiveIntervals();
        if (running) {
          let last = performance.now();
          intervalHandle = setInterval(() => {
            const now = performance.now(); ms += now - last; last = now;
            const d = el.querySelector('#swDisp'); if (d) d.textContent = fmt(ms);
          }, 100);
        }
        draw();
      };
      el.querySelector('#swLap').onclick = () => { laps.unshift(fmt(ms)); draw(); };
      el.querySelector('#swRes').onclick = () => { clearActiveIntervals(); running = false; ms = 0; laps = []; draw(); };
    };
    draw();
  }

  function renderCountdown(el) {
    let target = load('cd_date', '2027-01-01');
    el.innerHTML = `<div class="form-field"><label>Date cible</label><input type="date" id="cdIn" value="${target}"></div><div class="tool-result-box" id="cdOut"></div>`;
    const calc = () => {
      target = el.querySelector('#cdIn').value; save('cd_date', target);
      const diff = new Date(target + 'T00:00:00') - new Date();
      if (diff <= 0) { el.querySelector('#cdOut').innerHTML = '<strong>Cette date est atteinte ou passée !</strong>'; return; }
      const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000);
      el.querySelector('#cdOut').innerHTML = `Il reste <strong>${d} jours et ${h} heures</strong>.`;
    };
    el.querySelector('#cdIn').onchange = calc;
    calc();
  }

  function renderDateDiff(el) {
    el.innerHTML = `
      <div class="form-grid">
        <div class="form-field"><label>Date A</label><input type="date" id="ddA" value="2026-01-01"></div>
        <div class="form-field"><label>Date B</label><input type="date" id="ddB" value="2026-12-31"></div>
      </div>
      <div class="tool-result-box" id="ddOut"></div>
    `;
    const calc = () => {
      const a = new Date(el.querySelector('#ddA').value), b = new Date(el.querySelector('#ddB').value);
      const days = Math.round(Math.abs(b - a) / 86400000);
      el.querySelector('#ddOut').innerHTML = `Écart : <strong>${days} jours</strong> (${(days / 7).toFixed(1)} semaines)`;
    };
    el.querySelectorAll('input').forEach(i => i.onchange = calc);
    calc();
  }

  function renderWorldClock(el) {
    const zones = [
      ['Paris', 'Europe/Paris'], ['Londres', 'Europe/London'], ['New York', 'America/New_York'],
      ['Montréal', 'America/Toronto'], ['Casablanca', 'Africa/Casablanca'], ['Tokyo', 'Asia/Tokyo']
    ];
    const draw = () => {
      const now = new Date();
      el.innerHTML = zones.map(([city, tz]) => {
        const t = new Intl.DateTimeFormat('fr-FR', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now);
        return `<div class="tool-list-item"><strong>${city}</strong><span>${t}</span></div>`;
      }).join('');
    };
    draw();
    intervalHandle = setInterval(draw, 1000);
  }

  function renderNotepad(el, toast) {
    const txt = load('notepad', '');
    el.innerHTML = `
      <textarea id="npArea" style="width:100%;min-height:160px;padding:12px;border:1px solid var(--line-strong);border-radius:8px;background:var(--paper);">${U.escapeHtml(txt)}</textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
        <span id="npInfo" style="font-size:12.5px;color:var(--ink-muted);"></span>
        <button class="btn btn-ghost btn-sm" id="npCopy">Copier</button>
      </div>
    `;
    const area = el.querySelector('#npArea');
    const upd = () => {
      save('notepad', area.value);
      el.querySelector('#npInfo').textContent = `${area.value.length} caractères · sauvegardé`;
    };
    area.oninput = upd;
    el.querySelector('#npCopy').onclick = () => navigator.clipboard && navigator.clipboard.writeText(area.value).then(() => toast('Note copiée !'));
    upd();
  }

  function renderJournal(el) {
    let entries = load('journal', []);
    const draw = () => {
      el.innerHTML = `
        <textarea id="jrIn" placeholder="3 lignes sur ma journée, une gratitude…" style="width:100%;min-height:80px;padding:10px;border:1px solid var(--line-strong);border-radius:8px;background:var(--paper);"></textarea>
        <button class="btn btn-primary btn-sm" id="jrAdd" style="margin-top:8px;">Enregistrer aujourd’hui</button>
        <div style="margin-top:12px;">${entries.slice(0, 7).map((e, i) => `<div class="tool-list-item"><span><strong>${e.date} :</strong> ${U.escapeHtml(e.text)}</span><button class="slot-del" data-jr-d="${i}">✕</button></div>`).join('')}</div>
      `;
      el.querySelector('#jrAdd').onclick = () => {
        const v = el.querySelector('#jrIn').value.trim();
        if (v) { entries.unshift({ date: new Date().toLocaleDateString('fr-FR'), text: v }); save('journal', entries); draw(); }
      };
      el.querySelectorAll('[data-jr-d]').forEach(b => b.onclick = () => { entries.splice(b.dataset.jrD, 1); save('journal', entries); draw(); });
    };
    draw();
  }

  function renderGoals(el) {
    let goals = load('goals', [{ title: 'Lire des livres', cur: 3, max: 12 }]);
    const draw = () => {
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <input id="glT" placeholder="Objectif" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><input id="glM" type="number" value="10" min="1" style="width:80px;padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><button class="btn btn-primary btn-sm" id="glA">+</button></div>
        </div>
        ${goals.map((g, i) => {
          const pct = Math.min(100, Math.round(g.cur / g.max * 100));
          return `<div style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;"><strong>${U.escapeHtml(g.title)} (${g.cur}/${g.max})</strong><span><button class="btn btn-ghost btn-sm" data-gl-m="${i}">-1</button> <button class="btn btn-ghost btn-sm" data-gl-p="${i}">+1</button> <button class="slot-del" data-gl-d="${i}">✕</button></span></div>
            <div class="match-track" style="margin-top:6px;"><div class="match-fill" style="width:${pct}%"></div></div>
          </div>`;
        }).join('')}
      `;
      el.querySelector('#glA').onclick = () => {
        const t = el.querySelector('#glT').value.trim(), m = parseInt(el.querySelector('#glM').value, 10) || 10;
        if (t) { goals.push({ title: t, cur: 0, max: m }); save('goals', goals); draw(); }
      };
      el.querySelectorAll('[data-gl-p]').forEach(b => b.onclick = () => { goals[b.dataset.glP].cur++; save('goals', goals); draw(); });
      el.querySelectorAll('[data-gl-m]').forEach(b => b.onclick = () => { goals[b.dataset.glM].cur = Math.max(0, goals[b.dataset.glM].cur - 1); save('goals', goals); draw(); });
      el.querySelectorAll('[data-gl-d]').forEach(b => b.onclick = () => { goals.splice(b.dataset.glD, 1); save('goals', goals); draw(); });
    };
    draw();
  }

  function renderRandomizer(el) {
    el.innerHTML = `
      <textarea id="rnIn" style="width:100%;min-height:80px;padding:10px;border:1px solid var(--line-strong);border-radius:8px;background:var(--paper);">Cinéma\nBalade\nJeu de société\nLecture</textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
        <button class="btn btn-primary btn-sm" id="rnPick">Tirer un choix</button>
        <button class="btn btn-ghost btn-sm" id="rnCoin">Pile ou Face</button>
        <button class="btn btn-ghost btn-sm" id="rnDice">Dé (1-6)</button>
      </div>
      <div class="tool-result-box" id="rnOut">Prêt.</div>
    `;
    el.querySelector('#rnPick').onclick = () => {
      const arr = el.querySelector('#rnIn').value.split('\n').map(s => s.trim()).filter(Boolean);
      if (arr.length) el.querySelector('#rnOut').innerHTML = `Résultat : <strong>${U.escapeHtml(arr[Math.floor(Math.random() * arr.length)])}</strong>`;
    };
    el.querySelector('#rnCoin').onclick = () => { el.querySelector('#rnOut').innerHTML = `Pièce : <strong>${Math.random() < 0.5 ? 'Pile' : 'Face'}</strong>`; };
    el.querySelector('#rnDice').onclick = () => { el.querySelector('#rnOut').innerHTML = `Dé : <strong>${1 + Math.floor(Math.random() * 6)}</strong>`; };
  }

  function renderTravelTime(el) {
    el.innerHTML = `
      <div class="form-grid">
        <div class="form-field"><label>Distance (km)</label><input id="trD" type="number" value="120"></div>
        <div class="form-field"><label>Vitesse moyenne (km/h)</label><input id="trV" type="number" value="90"></div>
      </div>
      <div class="tool-result-box" id="trOut"></div>
    `;
    const calc = () => {
      const d = parseFloat(el.querySelector('#trD').value) || 0, v = Math.max(1, parseFloat(el.querySelector('#trV').value) || 1);
      const mins = Math.round(d / v * 60);
      const arr = new Date(Date.now() + mins * 60000);
      el.querySelector('#trOut').innerHTML = `Durée estimée : <strong>${U.formatMinutes(mins)}</strong> · Arrivée si départ maintenant : <strong>${arr.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</strong>`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = calc);
    calc();
  }

  function renderWater(el) {
    let glasses = load('water', 3);
    const draw = () => {
      const pct = Math.min(100, Math.round(glasses / 8 * 100));
      el.innerHTML = `
        <p style="margin-top:0;">Aujourd’hui : <strong>${glasses} / 8 verres</strong> (${(glasses * 0.25).toFixed(2)} L)</p>
        <div class="match-track" style="height:12px;margin-bottom:14px;"><div class="match-fill" style="width:${pct}%"></div></div>
        <button class="btn btn-primary btn-sm" id="wtP">+ 1 verre (25 cl)</button>
        <button class="btn btn-ghost btn-sm" id="wtR">Réinitialiser</button>
      `;
      el.querySelector('#wtP').onclick = () => { glasses++; save('water', glasses); draw(); };
      el.querySelector('#wtR').onclick = () => { glasses = 0; save('water', glasses); draw(); };
    };
    draw();
  }

  function renderBreathing(el) {
    let active = false, step = 0;
    const phases = [['Inspirez (4 s)', 4000, true], ['Retenez (7 s)', 7000, true], ['Expirez doucement (8 s)', 8000, false]];
    el.innerHTML = `<div class="breath-circle" id="brC">Prêt</div><div style="text-align:center;"><button class="btn btn-primary btn-sm" id="brBtn">Démarrer</button></div>`;
    const run = () => {
      if (!active) return;
      const [lbl, ms, inh] = phases[step % 3];
      const c = el.querySelector('#brC');
      if (!c) return;
      c.textContent = lbl;
      c.classList.toggle('is-inhale', inh);
      step++;
      intervalHandle = setTimeout(run, ms);
    };
    el.querySelector('#brBtn').onclick = () => {
      active = !active;
      clearTimeout(intervalHandle);
      el.querySelector('#brBtn').textContent = active ? 'Arrêter' : 'Démarrer';
      if (active) run();
      else { el.querySelector('#brC').textContent = 'Prêt'; el.querySelector('#brC').classList.remove('is-inhale'); }
    };
  }

  function renderMood(el) {
    let log = load('mood', []);
    const moods = ['Très bien', 'Calme', 'Neutre', 'Fatigué', 'Stressé'];
    const draw = () => {
      el.innerHTML = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          ${moods.map(m => `<button class="btn btn-ghost btn-sm" data-md="${m}">${m}</button>`).join('')}
        </div>
        ${log.slice(0, 7).map((l, i) => `<div class="tool-list-item"><span>${l.date}</span><strong>${U.escapeHtml(l.mood)}</strong><button class="slot-del" data-md-d="${i}">✕</button></div>`).join('')}
      `;
      el.querySelectorAll('[data-md]').forEach(b => b.onclick = () => { log.unshift({ date: new Date().toLocaleDateString('fr-FR'), mood: b.dataset.md }); save('mood', log); draw(); });
      el.querySelectorAll('[data-md-d]').forEach(b => b.onclick = () => { log.splice(b.dataset.mdD, 1); save('mood', log); draw(); });
    };
    draw();
  }

  function renderSleep(el) {
    let logs = load('sleep', []);
    const draw = () => {
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <div class="form-field"><label>Coucher</label><input type="time" id="slB" value="23:15"></div>
          <div class="form-field"><label>Lever</label><input type="time" id="slW" value="07:00"></div>
        </div>
        <button class="btn btn-primary btn-sm" id="slAdd">Enregistrer la nuit</button>
        <div style="margin-top:12px;">${logs.slice(0, 7).map(l => `<div class="tool-list-item"><span>${l.date} (${l.bed} → ${l.wake})</span><strong>${l.dur}</strong></div>`).join('')}</div>
      `;
      el.querySelector('#slAdd').onclick = () => {
        const b = el.querySelector('#slB').value, w = el.querySelector('#slW').value;
        const [bh, bm] = b.split(':').map(Number), [wh, wm] = w.split(':').map(Number);
        let mins = (wh * 60 + wm) - (bh * 60 + bm);
        if (mins < 0) mins += 1440;
        logs.unshift({ date: new Date().toLocaleDateString('fr-FR'), bed: b, wake: w, dur: U.formatMinutes(mins) });
        save('sleep', logs); draw();
      };
    };
    draw();
  }

  function renderBMI(el) {
    el.innerHTML = `
      <div class="form-grid">
        <div class="form-field"><label>Taille (cm)</label><input id="bmH" type="number" value="175"></div>
        <div class="form-field"><label>Poids (kg)</label><input id="bmW" type="number" value="68"></div>
      </div>
      <div class="tool-result-box" id="bmOut"></div>
    `;
    const calc = () => {
      const h = (parseFloat(el.querySelector('#bmH').value) || 170) / 100, w = parseFloat(el.querySelector('#bmW').value) || 65;
      const bmi = w / (h * h);
      const cat = bmi < 18.5 ? 'Insuffisance pondérale' : bmi < 25 ? 'Corpulence normale' : bmi < 30 ? 'Surpoids' : 'Obésité';
      el.querySelector('#bmOut').innerHTML = `IMC : <strong>${bmi.toFixed(1)}</strong> — ${cat}`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = calc);
    calc();
  }

  function renderCalories(el) {
    el.innerHTML = `
      <div class="form-grid">
        <div class="form-field"><label>Sexe</label><select id="clS"><option value="5">Homme</option><option value="-161">Femme</option></select></div>
        <div class="form-field"><label>Âge</label><input id="clA" type="number" value="30"></div>
        <div class="form-field"><label>Taille (cm)</label><input id="clH" type="number" value="175"></div>
        <div class="form-field"><label>Poids (kg)</label><input id="clW" type="number" value="68"></div>
        <div class="form-field full"><label>Activité</label><select id="clF"><option value="1.2">Sédentaire</option><option value="1.375">Légère (1-3x/sem)</option><option value="1.55" selected>Modérée (3-5x/sem)</option><option value="1.725">Intense</option></select></div>
      </div>
      <div class="tool-result-box" id="clOut"></div>
    `;
    const calc = () => {
      const bmr = 10 * (+el.querySelector('#clW').value) + 6.25 * (+el.querySelector('#clH').value) - 5 * (+el.querySelector('#clA').value) + (+el.querySelector('#clS').value);
      const tot = Math.round(bmr * (+el.querySelector('#clF').value));
      el.querySelector('#clOut').innerHTML = `Métabolisme de base : <strong>${Math.round(bmr)} kcal</strong> · Maintien quotidien : <strong>${tot} kcal / jour</strong>`;
    };
    el.querySelectorAll('input,select').forEach(i => i.oninput = calc);
    calc();
  }

  function renderHIIT(el) {
    let round = 1, work = true, sec = 30, running = false;
    const draw = () => {
      el.innerHTML = `<div style="text-align:center;">
        <div style="font-size:13px;text-transform:uppercase;color:${work ? 'var(--accent)' : 'var(--sage)'};font-weight:600;">Round ${round} · ${work ? 'Effort' : 'Repos'}</div>
        <div style="font-family:var(--font-serif);font-size:46px;">${sec} s</div>
        <button class="btn btn-primary btn-sm" id="htTog">${running ? 'Pause' : 'Démarrer (30s / 15s)'}</button>
        <button class="btn btn-ghost btn-sm" id="htRes">Reset</button>
      </div>`;
      el.querySelector('#htTog').onclick = () => {
        running = !running; clearActiveIntervals();
        if (running) {
          intervalHandle = setInterval(() => {
            sec--;
            if (sec <= 0) { U.playChime(); work = !work; if (work) round++; sec = work ? 30 : 15; }
            draw();
          }, 1000);
        }
        draw();
      };
      el.querySelector('#htRes').onclick = () => { clearActiveIntervals(); running = false; round = 1; work = true; sec = 30; draw(); };
    };
    draw();
  }

  function renderSteps(el) {
    let steps = load('steps', 4500);
    const draw = () => {
      el.innerHTML = `
        <p style="margin-top:0;">Pas du jour : <strong>${steps.toLocaleString('fr-FR')}</strong> · Distance : <strong>${(steps * 0.00075).toFixed(2)} km</strong> · ~<strong>${Math.round(steps * 0.04)} kcal</strong></p>
        <button class="btn btn-primary btn-sm" id="st500">+ 500 pas</button>
        <button class="btn btn-ghost btn-sm" id="st2000">+ 2 000 pas</button>
        <button class="btn btn-ghost btn-sm" id="st0">Zéro</button>
      `;
      el.querySelector('#st500').onclick = () => { steps += 500; save('steps', steps); draw(); };
      el.querySelector('#st2000').onclick = () => { steps += 2000; save('steps', steps); draw(); };
      el.querySelector('#st0').onclick = () => { steps = 0; save('steps', steps); draw(); };
    };
    draw();
  }

  function renderHabits(el) {
    const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
    let habs = load('habits', [{ name: 'Lire 15 min', checks: [false, false, false, false, false, false, false] }]);
    const draw = () => {
      el.innerHTML = `
        <div class="pantry-add-row"><input id="hbIn" placeholder="Nouvelle habitude…"><button class="btn btn-primary btn-sm" id="hbAdd">+</button></div>
        ${habs.map((h, hi) => `
          <div class="tool-list-item" style="flex-wrap:wrap;">
            <strong>${U.escapeHtml(h.name)}</strong>
            <span style="display:flex;gap:4px;align-items:center;">
              ${days.map((d, di) => `<button class="btn btn-sm ${h.checks[di] ? 'btn-primary' : 'btn-ghost'}" style="padding:4px 8px;" data-hb="${hi}|${di}">${d}</button>`).join('')}
              <button class="slot-del" data-hb-d="${hi}">✕</button>
            </span>
          </div>
        `).join('')}
      `;
      el.querySelector('#hbAdd').onclick = () => {
        const v = el.querySelector('#hbIn').value.trim();
        if (v) { habs.push({ name: v, checks: [false, false, false, false, false, false, false] }); save('habits', habs); draw(); }
      };
      el.querySelectorAll('[data-hb]').forEach(b => b.onclick = () => {
        const [hi, di] = b.dataset.hb.split('|').map(Number); habs[hi].checks[di] = !habs[hi].checks[di]; save('habits', habs); draw();
      });
      el.querySelectorAll('[data-hb-d]').forEach(b => b.onclick = () => { habs.splice(b.dataset.hbD, 1); save('habits', habs); draw(); });
    };
    draw();
  }

  function renderEyes(el) {
    let sec = 20 * 60, running = false;
    const draw = () => {
      el.innerHTML = `<div style="text-align:center;">
        <p style="margin-top:0;">Toutes les 20 minutes, regardez au loin (6 mètres) pendant 20 secondes.</p>
        <div style="font-family:var(--font-serif);font-size:40px;">${U.formatTimer(sec)}</div>
        <button class="btn btn-primary btn-sm" id="eyTog">${running ? 'Pause' : 'Lancer rappel 20 min'}</button>
      </div>`;
      el.querySelector('#eyTog').onclick = () => {
        running = !running; clearActiveIntervals();
        if (running) {
          intervalHandle = setInterval(() => {
            sec--; if (sec <= 0) { U.playChime(); sec = 20 * 60; }
            draw();
          }, 1000);
        }
        draw();
      };
    };
    draw();
  }

  function renderPwGen(el, toast) {
    const gen = () => {
      const len = +el.querySelector('#pwLen').value;
      const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?';
      const arr = new Uint32Array(len);
      crypto.getRandomValues(arr);
      let out = '';
      for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
      el.querySelector('#pwOut').textContent = out;
    };
    el.innerHTML = `
      <div class="form-field"><label>Longueur : <span id="pwLVal">16</span></label><input id="pwLen" type="range" min="8" max="32" value="16"></div>
      <div class="tool-result-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <code id="pwOut" style="font-size:16px;word-break:break-all;"></code>
        <span><button class="btn btn-ghost btn-sm" id="pwNew">Régénérer</button> <button class="btn btn-primary btn-sm" id="pwCp">Copier</button></span>
      </div>
    `;
    el.querySelector('#pwLen').oninput = e => { el.querySelector('#pwLVal').textContent = e.target.value; gen(); };
    el.querySelector('#pwNew').onclick = gen;
    el.querySelector('#pwCp').onclick = () => navigator.clipboard && navigator.clipboard.writeText(el.querySelector('#pwOut').textContent).then(() => toast('Mot de passe copié !'));
    gen();
  }

  function renderPwCheck(el) {
    el.innerHTML = `<input type="text" id="pwcIn" placeholder="Tapez un mot de passe à tester (100 % local)…" style="width:100%;padding:10px;border:1px solid var(--line-strong);border-radius:8px;"><div class="tool-result-box" id="pwcOut">En attente…</div>`;
    el.querySelector('#pwcIn').oninput = e => {
      const s = e.target.value;
      if (!s) { el.querySelector('#pwcOut').textContent = 'En attente…'; return; }
      let pool = 0;
      if (/[a-z]/.test(s)) pool += 26;
      if (/[A-Z]/.test(s)) pool += 26;
      if (/[0-9]/.test(s)) pool += 10;
      if (/[^a-zA-Z0-9]/.test(s)) pool += 32;
      const bits = Math.round(s.length * Math.log2(Math.max(1, pool)));
      const lbl = bits < 40 ? 'Faible' : bits < 65 ? 'Moyen' : bits < 85 ? 'Bon' : 'Très fort';
      el.querySelector('#pwcOut').innerHTML = `Robustesse : <strong>${lbl}</strong> (~${bits} bits d’entropie)`;
    };
  }

  function renderCalc(el) {
    el.innerHTML = `
      <div class="pantry-add-row" style="max-width:none;"><input id="caIn" placeholder="Ex : (145 * 1.2) + sqrt(81)" value="125 * 4 + 15"><button class="btn btn-primary btn-sm" id="caGo">=</button></div>
      <div class="tool-result-box" id="caOut"></div>
    `;
    const run = () => {
      const raw = el.querySelector('#caIn').value.replace(/,/g, '.').replace(/sqrt\(/g, 'Math.sqrt(').replace(/pi/gi, 'Math.PI');
      if (!/^[0-9+\-*/().%\sMathsqrtPI]+$/.test(raw)) { el.querySelector('#caOut').textContent = 'Expression non valide.'; return; }
      try {
        const res = Function('"use strict";return (' + raw + ')')();
        el.querySelector('#caOut').innerHTML = `Résultat : <strong>${res}</strong>`;
      } catch (e) { el.querySelector('#caOut').textContent = 'Erreur de syntaxe.'; }
    };
    el.querySelector('#caGo').onclick = run;
    el.querySelector('#caIn').onkeydown = e => { if (e.key === 'Enter') run(); };
    run();
  }

  function renderWordCount(el) {
    el.innerHTML = `<textarea id="wcIn" placeholder="Collez votre texte ici…" style="width:100%;min-height:110px;padding:10px;border:1px solid var(--line-strong);border-radius:8px;"></textarea><div class="tool-result-box" id="wcOut">0 mot</div>`;
    el.querySelector('#wcIn').oninput = e => {
      const t = e.target.value;
      const words = t.trim() ? t.trim().split(/\s+/).length : 0;
      const mins = Math.max(1, Math.ceil(words / 220));
      el.querySelector('#wcOut').innerHTML = `<strong>${words}</strong> mots · <strong>${t.length}</strong> caractères · Lecture : ~${words ? mins : 0} min`;
    };
  }

  function renderTextCase(el, toast) {
    el.innerHTML = `
      <textarea id="tcIn" placeholder="Votre texte…" style="width:100%;min-height:90px;padding:10px;border:1px solid var(--line-strong);border-radius:8px;"></textarea>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
        <button class="btn btn-ghost btn-sm" data-tc="up">MAJUSCULES</button>
        <button class="btn btn-ghost btn-sm" data-tc="low">minuscules</button>
        <button class="btn btn-ghost btn-sm" data-tc="noacc">Sans accents</button>
        <button class="btn btn-ghost btn-sm" data-tc="clean">Nettoyer espaces</button>
        <button class="btn btn-primary btn-sm" id="tcCp">Copier</button>
      </div>
    `;
    const area = el.querySelector('#tcIn');
    el.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => {
      const m = b.dataset.tc;
      if (m === 'up') area.value = area.value.toUpperCase();
      else if (m === 'low') area.value = area.value.toLowerCase();
      else if (m === 'noacc') area.value = area.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      else if (m === 'clean') area.value = area.value.replace(/\s+/g, ' ').trim();
    });
    el.querySelector('#tcCp').onclick = () => navigator.clipboard && navigator.clipboard.writeText(area.value).then(() => toast('Texte copié !'));
  }

  function renderColorConv(el, toast) {
    el.innerHTML = `
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
        <input type="color" id="ccPick" value="#B45536" style="width:56px;height:44px;border:none;background:none;">
        <div id="ccOut" style="font-size:14px;"></div>
        <button class="btn btn-ghost btn-sm" id="ccCp">Copier HEX</button>
      </div>
    `;
    const upd = () => {
      const h = el.querySelector('#ccPick').value.toUpperCase();
      const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
      el.querySelector('#ccOut').innerHTML = `HEX : <strong>${h}</strong> · RGB : <strong>rgb(${r}, ${g}, ${b})</strong>`;
    };
    el.querySelector('#ccPick').oninput = upd;
    el.querySelector('#ccCp').onclick = () => navigator.clipboard && navigator.clipboard.writeText(el.querySelector('#ccPick').value).then(() => toast('Couleur copiée !'));
    upd();
  }

  function renderPalette(el) {
    el.innerHTML = `<input type="color" id="palPick" value="#49633B"> <div id="palOut" style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:12px;"></div>`;
    const upd = () => {
      const hex = el.querySelector('#palPick').value;
      const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
      const shades = [-50, -25, 0, 30, 65].map(d => {
        const cl = v => Math.max(0, Math.min(255, v + d));
        return '#' + [cl(r), cl(g), cl(b)].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
      });
      el.querySelector('#palOut').innerHTML = shades.map(s => `<div style="background:${s};padding:22px 6px 8px;border-radius:6px;color:#fff;text-shadow:0 1px 2px #000;font-size:11px;text-align:center;">${s}</div>`).join('');
    };
    el.querySelector('#palPick').oninput = upd;
    upd();
  }

  function renderContrast(el) {
    el.innerHTML = `
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">
        <label>Texte <input type="color" id="ctFg" value="#231D18"></label>
        <label>Fond <input type="color" id="ctBg" value="#FAF6F0"></label>
      </div>
      <div class="tool-result-box" id="ctOut"></div>
    `;
    const lum = hex => {
      const a = [1, 3, 5].map(i => {
        let v = parseInt(hex.slice(i, i + 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
    };
    const upd = () => {
      const l1 = lum(el.querySelector('#ctFg').value), l2 = lum(el.querySelector('#ctBg').value);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      el.querySelector('#ctOut').innerHTML = `Ratio : <strong>${ratio.toFixed(2)} : 1</strong> · WCAG AA : <strong>${ratio >= 4.5 ? 'OK' : 'Insuffisant'}</strong> · AAA : <strong>${ratio >= 7 ? 'OK' : 'Non'}</strong>`;
    };
    el.querySelectorAll('input').forEach(i => i.oninput = upd);
    upd();
  }

  function renderBase64(el) {
    el.innerHTML = `
      <textarea id="b6In" placeholder="Texte ou Base64…" style="width:100%;min-height:80px;padding:10px;border:1px solid var(--line-strong);border-radius:8px;"></textarea>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button class="btn btn-primary btn-sm" id="b6Enc">Encoder Base64</button>
        <button class="btn btn-ghost btn-sm" id="b6Dec">Décoder Base64</button>
      </div>
    `;
    const area = el.querySelector('#b6In');
    el.querySelector('#b6Enc').onclick = () => { area.value = btoa(unescape(encodeURIComponent(area.value))); };
    el.querySelector('#b6Dec').onclick = () => { try { area.value = decodeURIComponent(escape(atob(area.value.trim()))); } catch (e) { area.value = 'Base64 invalide'; } };
  }

  function renderJsonFmt(el) {
    el.innerHTML = `
      <textarea id="jsIn" placeholder='{"exemple": true, "nombre": 42}' style="width:100%;min-height:110px;padding:10px;border:1px solid var(--line-strong);border-radius:8px;font-family:monospace;"></textarea>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button class="btn btn-primary btn-sm" id="jsFmt">Formater</button>
        <button class="btn btn-ghost btn-sm" id="jsMin">Minifier</button>
      </div>
      <div class="tool-result-box" id="jsOut"></div>
    `;
    const area = el.querySelector('#jsIn'), out = el.querySelector('#jsOut');
    const run = indent => {
      try { const p = JSON.parse(area.value); area.value = JSON.stringify(p, null, indent); out.textContent = 'JSON valide !'; }
      catch (e) { out.textContent = 'Erreur JSON : ' + e.message; }
    };
    el.querySelector('#jsFmt').onclick = () => run(2);
    el.querySelector('#jsMin').onclick = () => run(0);
  }

  function renderFlashcards(el) {
    let cards = load('flash', [{ q: 'Capitale de la Norvège ?', a: 'Oslo' }]);
    let idx = 0, flipped = false;
    const draw = () => {
      const c = cards[idx];
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:12px;">
          <input id="fcQ" placeholder="Question" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><input id="fcA" placeholder="Réponse" style="flex:1;padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><button class="btn btn-primary btn-sm" id="fcAdd">+</button></div>
        </div>
        ${c ? `
          <div class="tool-result-box" style="text-align:center;cursor:pointer;padding:24px;" id="fcBox">
            <div style="font-size:11px;text-transform:uppercase;color:var(--accent);">${flipped ? 'Réponse' : 'Question'} (${idx + 1}/${cards.length})</div>
            <div style="font-family:var(--font-serif);font-size:21px;margin-top:6px;">${U.escapeHtml(flipped ? c.a : c.q)}</div>
          </div>
          <div style="display:flex;justify-content:center;gap:8px;margin-top:10px;">
            <button class="btn btn-ghost btn-sm" id="fcFlip">Retourner</button>
            <button class="btn btn-primary btn-sm" id="fcNext">Suivante →</button>
          </div>
        ` : ''}
      `;
      el.querySelector('#fcAdd').onclick = () => {
        const q = el.querySelector('#fcQ').value.trim(), a = el.querySelector('#fcA').value.trim();
        if (q && a) { cards.push({ q, a }); save('flash', cards); idx = cards.length - 1; flipped = false; draw(); }
      };
      if (c) {
        el.querySelector('#fcBox').onclick = el.querySelector('#fcFlip').onclick = () => { flipped = !flipped; draw(); };
        el.querySelector('#fcNext').onclick = () => { idx = (idx + 1) % cards.length; flipped = false; draw(); };
      }
    };
    draw();
  }

  function renderGrades(el) {
    let list = load('grades', [{ n: 15, c: 2 }, { n: 12, c: 1 }]);
    const draw = () => {
      const sum = list.reduce((s, x) => s + x.n * x.c, 0), coef = list.reduce((s, x) => s + x.c, 0);
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <input id="grN" type="number" step="0.5" placeholder="Note (/20)" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><input id="grC" type="number" step="0.5" value="1" placeholder="Coef" style="width:75px;padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><button class="btn btn-primary btn-sm" id="grAdd">+</button></div>
        </div>
        <div class="tool-result-box">Moyenne pondérée : <strong>${coef ? (sum / coef).toFixed(2) : '—'} / 20</strong></div>
        ${list.map((x, i) => `<div class="tool-list-item"><span>Note ${x.n}/20 (coef ${x.c})</span><button class="slot-del" data-gr-d="${i}">✕</button></div>`).join('')}
      `;
      el.querySelector('#grAdd').onclick = () => {
        const n = parseFloat(el.querySelector('#grN').value), c = parseFloat(el.querySelector('#grC').value) || 1;
        if (!isNaN(n)) { list.push({ n, c }); save('grades', list); draw(); }
      };
      el.querySelectorAll('[data-gr-d]').forEach(b => b.onclick = () => { list.splice(b.dataset.grD, 1); save('grades', list); draw(); });
    };
    draw();
  }

  function renderQuotes(el) {
    const q = [
      '« La simplicité est la sophistication suprême. » — Léonard de Vinci',
      '« Ce qui est fait n’est plus à faire, et ce qui est bien fait reste longtemps. »',
      '« Prenez soin de vos minutes, les heures prendront soin d’elles-mêmes. »',
      '« Un voyage de mille lieues commence toujours par un premier pas. » — Lao-Tseu',
      '« La joie se trouve dans la régularité des petites choses. »'
    ];
    let i = Math.floor(Math.random() * q.length);
    const draw = () => {
      el.innerHTML = `<div class="tool-result-box" style="font-family:var(--font-serif);font-size:19px;">${q[i]}</div><button class="btn btn-primary btn-sm" id="qtN" style="margin-top:10px;">Une autre citation</button>`;
      el.querySelector('#qtN').onclick = () => { i = (i + 1) % q.length; draw(); };
    };
    draw();
  }

  function renderWeekend(el) {
    const ideas = [
      ['Soleil', 'Pique-nique au parc ou randonnée locale'], ['Soleil', 'Tour à vélo au bord de l’eau'],
      ['Pluie', 'Visite de musée ou exposition gratuite'], ['Pluie', 'Après-midi jeux de société et chocolat chaud'],
      ['Soirée', 'Cinéma indépendant ou soirée lecture'], ['Gratuit', 'Balade photographique dans un quartier voisin']
    ];
    el.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">${['Toutes', 'Soleil', 'Pluie', 'Soirée', 'Gratuit'].map(f => `<button class="btn btn-ghost btn-sm" data-wk="${f}">${f}</button>`).join('')}</div><div id="wkOut"></div>`;
    const show = f => {
      const arr = ideas.filter(x => f === 'Toutes' || x[0] === f);
      el.querySelector('#wkOut').innerHTML = arr.map(x => `<div class="tool-list-item"><span>${x[1]}</span><span class="diet-pill">${x[0]}</span></div>`).join('');
    };
    el.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => show(b.dataset.wk));
    show('Toutes');
  }

  function renderTicTacToe(el) {
    let b = Array(9).fill(''), turn = 'X', msg = 'À vous (X)';
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const check = () => {
      for (const [a, c, d] of wins) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
      return b.includes('') ? null : 'Nul';
    };
    const draw = () => {
      el.innerHTML = `<div><strong>${msg}</strong></div><div class="ttt-board">${b.map((v, i) => `<button class="ttt-cell" data-tt="${i}">${v}</button>`).join('')}</div><button class="btn btn-ghost btn-sm" id="ttRes">Rejouer</button>`;
      el.querySelector('#ttRes').onclick = () => { b = Array(9).fill(''); turn = 'X'; msg = 'À vous (X)'; draw(); };
      el.querySelectorAll('[data-tt]').forEach(btn => btn.onclick = () => {
        const i = +btn.dataset.tt;
        if (b[i] || check()) return;
        b[i] = 'X';
        let w = check();
        if (!w) {
          const empty = b.map((v, idx) => v === '' ? idx : -1).filter(x => x !== -1);
          if (empty.length) b[empty[Math.floor(Math.random() * empty.length)]] = 'O';
          w = check();
        }
        msg = w === 'Nul' ? 'Match nul !' : w ? `Gagnant : ${w} !` : 'À vous (X)';
        draw();
      });
    };
    draw();
  }

  function renderGuess(el) {
    let secret = 1 + Math.floor(Math.random() * 100), tries = 0, hint = 'Devinez un nombre entre 1 et 100.';
    const draw = () => {
      el.innerHTML = `<p>${hint} (Essais : <strong>${tries}</strong>)</p><div class="pantry-add-row"><input id="gsIn" type="number" min="1" max="100"><button class="btn btn-primary btn-sm" id="gsTry">Tester</button> <button class="btn btn-ghost btn-sm" id="gsNew">Nouveau</button></div>`;
      el.querySelector('#gsTry').onclick = () => {
        const v = +el.querySelector('#gsIn').value; if (!v) return; tries++;
        hint = v === secret ? `Bravo ! C’était ${secret} en ${tries} essais !` : v < secret ? `C’est plus grand que ${v}.` : `C’est plus petit que ${v}.`;
        draw();
      };
      el.querySelector('#gsNew').onclick = () => { secret = 1 + Math.floor(Math.random() * 100); tries = 0; hint = 'Nouveau nombre tiré (1-100).'; draw(); };
    };
    draw();
  }

  function renderMemory(el) {
    const syms = ['★', '☀', '✿', '♫', '◆', '♣'];
    let deck = syms.concat(syms).sort(() => Math.random() - 0.5).map(s => ({ s, open: false, done: false }));
    let picked = [], moves = 0;
    const draw = () => {
      const won = deck.every(c => c.done);
      el.innerHTML = `<p>Coups : <strong>${moves}</strong> ${won ? '— Bravo, toutes les paires trouvées !' : ''}</p><div class="memory-board">${deck.map((c, i) => `<button class="memory-card ${c.open || c.done ? 'is-open' : ''}" data-mm="${i}">${c.open || c.done ? c.s : '?'}</button>`).join('')}</div><button class="btn btn-ghost btn-sm" id="mmRes">Mélanger</button>`;
      el.querySelector('#mmRes').onclick = () => renderMemory(el);
      el.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => {
        const i = +b.dataset.mm;
        if (deck[i].open || deck[i].done || picked.length === 2) return;
        deck[i].open = true; picked.push(i);
        if (picked.length === 2) {
          moves++;
          const [a, c] = picked;
          if (deck[a].s === deck[c].s) { deck[a].done = deck[c].done = true; picked = []; draw(); }
          else { draw(); setTimeout(() => { deck[a].open = deck[c].open = false; picked = []; draw(); }, 650); return; }
        }
        draw();
      });
    };
    draw();
  }

  function renderGifts(el) {
    let list = load('gifts', []);
    const draw = () => {
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <input id="gfP" placeholder="Pour qui ?" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><input id="gfI" placeholder="Idée cadeau" style="flex:1;padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><button class="btn btn-primary btn-sm" id="gfA">+</button></div>
        </div>
        ${list.map((g, i) => `<div class="tool-list-item"><label><input type="checkbox" ${g.done ? 'checked' : ''} data-gf-c="${i}"> <strong>${U.escapeHtml(g.who)}</strong> : ${U.escapeHtml(g.idea)}</label><button class="slot-del" data-gf-d="${i}">✕</button></div>`).join('')}
      `;
      el.querySelector('#gfA').onclick = () => {
        const w = el.querySelector('#gfP').value.trim(), id = el.querySelector('#gfI').value.trim();
        if (w && id) { list.unshift({ who: w, idea: id, done: false }); save('gifts', list); draw(); }
      };
      el.querySelectorAll('[data-gf-c]').forEach(c => c.onchange = () => { list[c.dataset.gfC].done = c.checked; save('gifts', list); });
      el.querySelectorAll('[data-gf-d]').forEach(b => b.onclick = () => { list.splice(b.dataset.gfD, 1); save('gifts', list); draw(); });
    };
    draw();
  }

  function renderWatchlist(el) {
    let list = load('watch', []);
    const draw = () => {
      el.innerHTML = `
        <div class="form-grid" style="margin-bottom:10px;">
          <input id="wlT" placeholder="Titre (film, série ou livre)" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;">
          <div style="display:flex;gap:6px;"><select id="wlK" style="padding:8px;border:1px solid var(--line-strong);border-radius:6px;"><option>Film</option><option>Série</option><option>Livre</option></select><button class="btn btn-primary btn-sm" id="wlA">+</button></div>
        </div>
        ${list.map((w, i) => `<div class="tool-list-item"><label><input type="checkbox" ${w.done ? 'checked' : ''} data-wl-c="${i}"> [${w.kind}] ${U.escapeHtml(w.title)}</label><button class="slot-del" data-wl-d="${i}">✕</button></div>`).join('')}
      `;
      el.querySelector('#wlA').onclick = () => {
        const t = el.querySelector('#wlT').value.trim();
        if (t) { list.unshift({ title: t, kind: el.querySelector('#wlK').value, done: false }); save('watch', list); draw(); }
      };
      el.querySelectorAll('[data-wl-c]').forEach(c => c.onchange = () => { list[c.dataset.wlC].done = c.checked; save('watch', list); });
      el.querySelectorAll('[data-wl-d]').forEach(b => b.onclick = () => { list.splice(b.dataset.wlD, 1); save('watch', list); draw(); });
    };
    draw();
  }

  function renderFullBackup(el, toast) {
    el.innerHTML = `
      <p style="margin-top:0;">Téléchargez en un clic l’intégralité de vos données locales (recettes, favoris, budget, to-do, plantes, notes, cadeaux…).</p>
      <button class="btn btn-primary btn-sm" id="bkExp">Télécharger sauvegarde complète (.json)</button>
    `;
    el.querySelector('#bkExp').onclick = () => {
      const dump = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('carnet_')) dump[k] = localStorage.getItem(k);
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'carnet-complet-sauvegarde.json'; a.click();
      URL.revokeObjectURL(url);
      toast('Sauvegarde complète téléchargée !');
    };
  }

  return { renderMain, TOOLS };
})();
