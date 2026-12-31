(function () {
  const U = window.CarnetUtils;
  const S = window.CarnetState;
  const I = window.CarnetIcons;
  const M = window.CARNET_META;

  const $ = sel => document.querySelector(sel);
  const root = $('#appRoot');
  const recipeModal = $('#recipeModal');
  const recipeSheet = $('#recipeSheet');
  const shoppingDrawer = $('#shoppingDrawer');
  const shoppingPanel = $('#shoppingPanel');
  const refModal = $('#refModal');
  const refModalCard = $('#refModalCard');
  const addRecipeModal = $('#addRecipeModal');
  const addRecipeCard = $('#addRecipeCard');
  const authModal = $('#authModal');
  const authModalCard = $('#authModalCard');
  const legalModal = $('#legalModal');
  const legalModalCard = $('#legalModalCard');
  const installModal = $('#installModal');
  const installModalCard = $('#installModalCard');
  const cookieBanner = $('#cookieBanner');
  const timerTray = $('#timerTray');
  const toastEl = $('#toast');

  let notebookTab = 'favorites'; // favorites | notes | custom | recent
  let toastTimer = null;
  let searchDebounce = null;
  let plannerPickingSlot = null; // { day, slot }
  let categoryCountsCache = null;
  let cuisinesListCache = null;
  let cookModeStep = 0;
  let cookModeActive = false;
  let wakeLockSentinel = null;

  // =========================================================
  // INITIALISATION GLOBALE
  // =========================================================

  function detectPlatform() {
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isMobile = isIOS || isAndroid || window.innerWidth <= 768;
    document.documentElement.classList.toggle('is-ios', isIOS);
    document.documentElement.classList.toggle('is-android', isAndroid);
    document.documentElement.classList.toggle('is-mobile', isMobile);
    return { isIOS, isAndroid, isMobile };
  }

  const platform = detectPlatform();

  let deferredInstallPrompt = null;

  function init() {
    $('#editionDate').textContent = `Édition du ${U.formatFrenchDate()}`;
    $('#editionTotalCount').textContent = S.getAllRecipes().length.toLocaleString('fr-FR');
    $('#installIconSlot').innerHTML = I.ui('download');
    $('#refIconSlot').innerHTML = I.ui('thermometer');
    $('#userIconSlot').innerHTML = I.ui('user');
    $('#basketIconSlot').innerHTML = I.ui('basket');

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });

    categoryCountsCache = S.getCategoryCounts();
    cuisinesListCache = S.getCuisinesList();
    updateBadges();
    updateAuthButton();
    bindGlobalEvents();
    render();
    if (!S.state.cookieConsent) {
      showCookieBanner(false);
    }

    // Ouvrir directement une fiche si l'URL contient #recette=...
    handleHashRoute();
    window.addEventListener('hashchange', handleHashRoute);

    // Tick des minuteurs toutes les secondes
    setInterval(tickTimers, 1000);
  }

  function handleHashRoute() {
    const m = window.location.hash.match(/^#recette=([a-z0-9-]+)$/);
    if (m) {
      const rec = S.findRecipe(m[1]);
      if (rec) openRecipe(rec.id, false);
    }
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2500);
  }

  function updateBadges() {
    const favCount = S.state.favorites.length;
    const favEl = $('#navFavCount');
    favEl.textContent = favCount > 0 ? String(favCount) : '';
    favEl.dataset.zero = favCount === 0 ? 'true' : 'false';

    const shopPending = S.state.shoppingList.filter(i => !i.checked).length;
    const shopEl = $('#shopCount');
    shopEl.textContent = shopPending > 0 ? String(shopPending) : '';
    shopEl.dataset.zero = shopPending === 0 ? 'true' : 'false';
  }

  function updateAuthButton() {
    const lbl = $('#authBtnLabel');
    if (lbl) {
      lbl.textContent = S.state.currentUser ? S.state.currentUser.name : 'Compte';
    }
  }

  function renderAdSlot() {
    const consent = S.state.cookieConsent;
    const adsAccepted = consent && consent.ads;
    if (adsAccepted) {
      return `
        <aside class="ad-slot" aria-label="Espace publicitaire partenaire">
          <div>
            <span class="ad-slot-label">Publicité · Partenaire cuisine</span>
            <p class="ad-slot-title">Emplacement publicitaire actif (cookies publicitaires acceptés)</p>
            <p class="ad-slot-desc">Zone prête pour votre régie (Google AdSense / affiliation ustensiles &amp; épicerie fine).</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="adManageCookiesBtn">Préférences cookies</button>
        </aside>
      `;
    }
    return `
      <aside class="ad-slot" aria-label="Soutien éditorial">
        <div>
          <span class="ad-slot-label">Annonce contextuelle · Sans traceur</span>
          <p class="ad-slot-title">Les 20 000 fiches restent 100 % gratuites grâce aux partenaires</p>
          <p class="ad-slot-desc">Publicités personnalisées désactivées. Vous pouvez ajuster vos choix à tout moment.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="adManageCookiesBtn">Gérer les cookies</button>
      </aside>
    `;
  }

  function budgetLabel(b) {
    if (b === 1) return '€ · ~1,50 €/pers.';
    if (b === 2) return '€€ · ~3,50 €/pers.';
    return '€€€ · ~6,50 €/pers.';
  }

  function budgetShort(b) {
    if (b === 1) return '€';
    if (b === 2) return '€€';
    return '€€€';
  }

  function dietLabel(d) {
    if (d === 'vegetarien') return 'Végétarien';
    if (d === 'vegan') return 'Vegan';
    if (d === 'sans-gluten') return 'Sans gluten';
    return d;
  }

  function getActiveFilterCount() {
    const st = S.state;
    let n = 0;
    if (st.search.trim()) n++;
    if (st.category !== 'all') n++;
    if (st.cuisineFilter !== 'all') n++;
    if (st.timeFilter !== 'all') n++;
    if (st.difficulty !== 'all') n++;
    if (st.budget !== 'all') n++;
    if (st.diet !== 'all') n++;
    if (st.season !== 'all') n++;
    if (st.onlyPhotos) n++;
    if (st.onlyFavorites) n++;
    if (st.onlyFestive) n++;
    return n;
  }

  // =========================================================
  // RENDU PRINCIPAL SELON L'ONGLET
  // =========================================================

  function render() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.nav === S.state.activeSection);
    });

    const sec = S.state.activeSection;
    if (sec === 'explorer') renderExplorer();
    else if (sec === 'categories') renderCategoriesView();
    else if (sec === 'pantry') renderPantryView();
    else if (sec === 'planner') renderPlannerView();
    else if (sec === 'notebook') renderNotebookView();
  }

  // =========================================================
  // 1. EXPLORER (ACCUEIL + 5 000 RECETTES)
  // =========================================================

  function renderExplorer() {
    const allCount = S.getAllRecipes().length;
    const currentSeason = U.getCurrentSeason();
    const heroRecipe = S.findRecipe('blanquette-de-veau-a-l-ancienne') || S.getAllRecipes()[0];
    const extraPlates = (M.photoCredits || []).slice(1); // 5 autres photos (total 6 sur le site)
    const showHero = !S.state.search.trim() && S.state.category === 'all' && S.state.page === 1 && getActiveFilterCount() === 0;

    const catPillsHtml = [
      `<button type="button" class="cat-chip ${S.state.category === 'all' ? 'is-active' : ''}" data-cat="all" style="--chip-accent:var(--ink);">
        <span>Toutes</span><span class="cat-chip-count">${allCount.toLocaleString('fr-FR')}</span>
      </button>`
    ].concat(M.categories.map(cat => {
      const cnt = categoryCountsCache[cat.id] || 0;
      const active = S.state.category === cat.id ? 'is-active' : '';
      return `<button type="button" class="cat-chip ${active}" data-cat="${cat.id}" style="--chip-accent:${cat.accent};">
        ${I.cat(cat.icon)}<span>${U.escapeHtml(cat.shortName)}</span><span class="cat-chip-count">${cnt}</span>
      </button>`;
    })).join('');

    const heroHtml = showHero ? `
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <div class="hero-kicker">Cahier familial · ${allCount.toLocaleString('fr-FR')} fiches</div>
            <h1 class="hero-title">Des recettes <em>simples</em>, écrites pour être vraiment cuisinées.</h1>
            <p class="hero-lead">Pas de chichi ni d’images criardes : un grand répertoire rapide de ${allCount.toLocaleString('fr-FR')} recettes maison classées par saison, temps, budget et fond de placard — avec six photographies éditoriales.</p>
            <div class="hero-search" role="search">
              ${I.ui('search')}
              <input type="search" id="heroSearchInput" placeholder="Chercher une recette ou un ingrédient…" value="${U.escapeHtml(S.state.search)}" aria-label="Rechercher parmi les recettes">
              <button type="button" class="btn btn-primary btn-sm" id="heroSearchBtn">Chercher</button>
            </div>
            <div class="hero-meta-row">
              <button type="button" class="btn btn-ink btn-sm" id="surpriseBtn">${I.ui('shuffle')} Surprenez-moi</button>
              <button type="button" class="btn btn-primary btn-sm" id="heroNoelBtn">Spécial Noël &amp; Fêtes (2 000)</button>
              <button type="button" class="btn btn-ghost btn-sm" data-quick-season="${currentSeason}">De saison (${U.seasonLabel(currentSeason)})</button>
              <button type="button" class="btn btn-ghost btn-sm" data-quick-time="quick">Prêtes en 25 min</button>
              <span class="hero-stat"><strong>6</strong> photos · <strong>${allCount.toLocaleString('fr-FR')}</strong> fiches</span>
            </div>
          </div>

          <button type="button" class="hero-photo-frame" data-open-recipe="${U.escapeHtml(heroRecipe.id)}">
            <img src="images/mijotes-blanquette.jpg" alt="${U.escapeHtml(heroRecipe.title)}">
            <div class="hero-photo-caption">
              <div>
                <div class="hero-photo-label">Recette à la une · ${U.escapeHtml(U.getCategory(heroRecipe.category).shortName)}</div>
                <div class="hero-photo-title">${U.escapeHtml(heroRecipe.title)}</div>
              </div>
              <span class="hero-hand-stamp">la préférée du dimanche</span>
            </div>
          </button>
        </div>
      </section>

      <section class="photo-strip-section">
        <div class="container">
          <div class="section-head-line">
            <h2 class="section-eyebrow">Les 5 autres planches photographiées</h2>
            <span class="section-subnote">Tout le reste du cahier privilégie la typographie pure pour rester ultra-léger.</span>
          </div>
          <div class="photo-strip">
            ${extraPlates.map(p => `
              <button type="button" class="plate-card" data-open-recipe="${U.escapeHtml(p.recipeId)}">
                <img src="${U.escapeHtml(p.image)}" alt="${U.escapeHtml(p.caption)}">
                <div class="plate-card-body">
                  <div class="plate-card-cat">${U.escapeHtml(p.label)}</div>
                  <div class="plate-card-title">${U.escapeHtml(p.caption)}</div>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </section>
    ` : `
      <section style="padding:20px 0 6px;border-bottom:1px solid var(--line);">
        <div class="container" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
          <div class="hero-search" style="flex:1;max-width:620px;box-shadow:none;">
            ${I.ui('search')}
            <input type="search" id="heroSearchInput" placeholder="Chercher une recette, un ingrédient…" value="${U.escapeHtml(S.state.search)}" aria-label="Rechercher parmi les recettes">
            ${S.state.search ? `<button type="button" class="btn btn-ghost btn-sm" id="clearSearchBtn">Effacer</button>` : ''}
          </div>
          <button type="button" class="btn btn-ink btn-sm" id="surpriseBtn">${I.ui('shuffle')} Au hasard</button>
        </div>
      </section>
    `;

    root.innerHTML = `
      ${heroHtml}
      <div class="container" id="catalogAnchor">
        <div class="cat-ribbon" role="tablist" aria-label="Catégories">${catPillsHtml}</div>

        <div class="toolbar">
          <div class="filter-group">
            <select class="filter-select" id="filterTime" aria-label="Filtrer par temps">
              <option value="all" ${S.state.timeFilter === 'all' ? 'selected' : ''}>Tous les temps</option>
              <option value="quick" ${S.state.timeFilter === 'quick' ? 'selected' : ''}>Rapide (≤ 25 min)</option>
              <option value="medium" ${S.state.timeFilter === 'medium' ? 'selected' : ''}>Équilibré (26–55 min)</option>
              <option value="slow" ${S.state.timeFilter === 'slow' ? 'selected' : ''}>Mijoté / long (&gt; 55 min)</option>
            </select>

            <select class="filter-select" id="filterDiet" aria-label="Filtrer par régime">
              <option value="all" ${S.state.diet === 'all' ? 'selected' : ''}>Tous régimes</option>
              <option value="vegetarien" ${S.state.diet === 'vegetarien' ? 'selected' : ''}>Végétarien</option>
              <option value="vegan" ${S.state.diet === 'vegan' ? 'selected' : ''}>Vegan</option>
              <option value="sans-gluten" ${S.state.diet === 'sans-gluten' ? 'selected' : ''}>Sans gluten</option>
            </select>

            <select class="filter-select" id="filterSeason" aria-label="Filtrer par saison">
              <option value="all" ${S.state.season === 'all' ? 'selected' : ''}>Toutes saisons</option>
              <option value="printemps" ${S.state.season === 'printemps' ? 'selected' : ''}>Printemps</option>
              <option value="ete" ${S.state.season === 'ete' ? 'selected' : ''}>Été</option>
              <option value="automne" ${S.state.season === 'automne' ? 'selected' : ''}>Automne</option>
              <option value="hiver" ${S.state.season === 'hiver' ? 'selected' : ''}>Hiver</option>
            </select>

            <select class="filter-select" id="filterCuisine" aria-label="Filtrer par cuisine">
              <option value="all" ${S.state.cuisineFilter === 'all' ? 'selected' : ''}>Toutes cuisines</option>
              ${(cuisinesListCache || []).map(c => `<option value="${U.escapeHtml(c)}" ${S.state.cuisineFilter === c ? 'selected' : ''}>${U.escapeHtml(c)}</option>`).join('')}
            </select>

            <select class="filter-select" id="filterBudget" aria-label="Filtrer par budget">
              <option value="all" ${S.state.budget === 'all' ? 'selected' : ''}>Tous budgets</option>
              <option value="1" ${S.state.budget === '1' ? 'selected' : ''}>€ Économique</option>
              <option value="2" ${S.state.budget === '2' ? 'selected' : ''}>€€ Raisonnable</option>
              <option value="3" ${S.state.budget === '3' ? 'selected' : ''}>€€€ Grande occasion</option>
            </select>

            <button type="button" class="toggle-chip ${S.state.onlyFestive ? 'is-active' : ''}" id="toggleFestiveBtn">
              Noël &amp; Fêtes (2 000)
            </button>
            <button type="button" class="toggle-chip ${S.state.onlyPhotos ? 'is-active' : ''}" id="togglePhotosBtn">
              ${I.ui('camera')} Avec photo (6)
            </button>
            <button type="button" class="toggle-chip ${S.state.onlyFavorites ? 'is-active' : ''}" id="toggleFavsBtn">
              ${I.ui('heart')} Favoris
            </button>

            <span id="resetFiltersSlot"></span>
          </div>

          <div class="toolbar-right">
            <span class="result-count" id="resultCountLabel"></span>
            <select class="filter-select" id="sortSelect" aria-label="Trier les recettes">
              <option value="featured" ${S.state.sortBy === 'featured' ? 'selected' : ''}>Tri : Sélection</option>
              <option value="fast" ${S.state.sortBy === 'fast' ? 'selected' : ''}>Tri : Plus rapides</option>
              <option value="alpha" ${S.state.sortBy === 'alpha' ? 'selected' : ''}>Tri : A → Z</option>
              <option value="num" ${S.state.sortBy === 'num' ? 'selected' : ''}>Tri : N° du cahier</option>
              <option value="custom" ${S.state.sortBy === 'custom' ? 'selected' : ''}>Tri : Mes ajouts</option>
            </select>
            <div class="view-switch" role="group" aria-label="Mode d’affichage">
              <button type="button" class="view-btn ${S.state.viewMode === 'grid' ? 'is-active' : ''}" data-view="grid" title="Grille cahier">${I.ui('grid')}</button>
              <button type="button" class="view-btn ${S.state.viewMode === 'index' ? 'is-active' : ''}" data-view="index" title="Index compact">${I.ui('list')}</button>
            </div>
          </div>
        </div>

        <section class="recipe-section" id="recipeResults"></section>
        ${renderAdSlot()}
      </div>
    `;

    bindExplorerControls();
    const adBtn = $('#adManageCookiesBtn');
    if (adBtn) adBtn.addEventListener('click', () => showCookieBanner(true));
    renderResultsOnly();
  }

  function renderResultsOnly() {
    const resultsEl = $('#recipeResults');
    if (!resultsEl) return;

    const filtered = S.getFilteredRecipes();
    const total = filtered.length;
    const isNarrow = platform.isMobile || window.innerWidth <= 768;
    const perPage = S.state.viewMode === 'index' ? (isNarrow ? 30 : 60) : (isNarrow ? 18 : 36);
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    if (S.state.page > totalPages) S.state.page = totalPages;
    if (S.state.page < 1) S.state.page = 1;

    const start = (S.state.page - 1) * perPage;
    const slice = filtered.slice(start, start + perPage);

    const countEl = $('#resultCountLabel');
    if (countEl) {
      countEl.innerHTML = total === 0
        ? '0 fiche trouvée'
        : `<strong>${total.toLocaleString('fr-FR')}</strong> fiche${total > 1 ? 's' : ''} · page ${S.state.page}/${totalPages}`;
    }

    const resetSlot = $('#resetFiltersSlot');
    if (resetSlot) {
      const activeN = getActiveFilterCount();
      resetSlot.innerHTML = activeN > 0
        ? `<button type="button" class="btn btn-ghost btn-sm" id="resetFiltersBtn">Réinitialiser (${activeN})</button>`
        : '';
      const rb = $('#resetFiltersBtn');
      if (rb) rb.addEventListener('click', () => {
        S.resetFilters();
        renderExplorer();
      });
    }

    if (total === 0) {
      resultsEl.innerHTML = `
        <div class="empty-state">
          <h3>Aucune fiche ne correspond exactement à ces filtres.</h3>
          <p>Essayez un mot plus simple (ex. <em>poulet</em>, <em>citron</em>, <em>courgette</em>) ou relâchez un critère.</p>
          <button type="button" class="btn btn-primary" id="emptyResetBtn">Tout afficher à nouveau</button>
        </div>
      `;
      $('#emptyResetBtn').addEventListener('click', () => {
        S.resetFilters();
        renderExplorer();
      });
      return;
    }

    let bodyHtml = '';
    if (S.state.viewMode === 'index') {
      bodyHtml = `
        <div class="index-table-wrap">
          <div class="index-row index-head">
            <span class="index-num">N°</span>
            <span>Recette</span>
            <span class="index-col-hide-sm">Chapitre</span>
            <span class="index-col-hide-md">Cuisine</span>
            <span>Temps</span>
            <span class="index-col-hide-md">Budget</span>
            <span></span>
          </div>
          ${slice.map(r => renderIndexRow(r)).join('')}
        </div>
      `;
    } else {
      bodyHtml = `<div class="recipe-grid">${slice.map(r => renderRecipeCard(r)).join('')}</div>`;
    }

    resultsEl.innerHTML = bodyHtml + renderPagination(S.state.page, totalPages);
  }

  function renderRecipeCard(r, extraHtml) {
    const cat = U.getCategory(r.category);
    const fav = S.isFavorite(r.id);
    const dietBadges = (r.dietary || []).slice(0, 2).map(d =>
      `<span class="diet-pill">${dietLabel(d)}</span>`
    ).join('');
    const classicBadge = r.isClassic ? `<span class="diet-pill is-classic">Classique</span>` : '';
    const festiveBadge = r.isFestive ? `<span class="diet-pill is-classic">Noël &amp; Fêtes</span>` : '';
    const customBadge = r.isCustom ? `<span class="diet-pill is-classic">Ma fiche</span>` : '';

    // Strictement aucune balise <img> sur les fiches sans photo (seules les 6 photos réelles s'affichent)
    const topMedia = r.image
      ? `<div class="card-media">
           <img src="${U.escapeHtml(r.image)}" alt="${U.escapeHtml(r.title)}" loading="lazy">
           <span class="card-media-tag">${U.escapeHtml(cat.shortName)} · Photo</span>
         </div>`
      : `<div class="card-index-band" style="--cat-tint:${cat.tint};--cat-accent:${cat.accent};">
           <span class="card-cat-badge">${I.cat(cat.icon)} ${U.escapeHtml(cat.shortName)}</span>
           <span class="card-num">N° ${String(r.num).padStart(4, '0')}</span>
         </div>`;

    return `
      <article class="recipe-card">
        ${topMedia}
        <div class="card-body">
          <button type="button" class="card-title-btn" data-open-recipe="${U.escapeHtml(r.id)}">${U.escapeHtml(r.title)}</button>
          <p class="card-subtitle">${U.escapeHtml(r.subtitle)}</p>
          ${extraHtml || ''}
          <div class="card-tags">${customBadge}${classicBadge}${festiveBadge}${dietBadges}</div>
          <div class="card-footer">
            <div class="card-meta-list">
              <span class="card-meta-item">${I.ui('clock')} ${U.formatMinutes(r.totalTime)}</span>
              <span class="card-meta-item">${U.escapeHtml(r.difficulty)}</span>
              <span class="card-meta-item">${budgetShort(r.budget)}</span>
            </div>
            <button type="button" class="fav-btn ${fav ? 'is-fav' : ''}" data-toggle-fav="${U.escapeHtml(r.id)}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}" aria-pressed="${fav}">
              ${fav ? I.ui('heartFilled') : I.ui('heart')}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderIndexRow(r) {
    const cat = U.getCategory(r.category);
    const fav = S.isFavorite(r.id);
    return `
      <div class="index-row">
        <span class="index-num">#${String(r.num).padStart(4, '0')}</span>
        <div>
          <button type="button" class="index-title-btn" data-open-recipe="${U.escapeHtml(r.id)}">${U.escapeHtml(r.title)}</button>
          <span class="index-sub">${U.escapeHtml(r.author)} ${r.image ? '· Photo' : ''}</span>
        </div>
        <span class="index-col-hide-sm" style="font-size:13px;color:${cat.accent};font-weight:500;">${U.escapeHtml(cat.shortName)}</span>
        <span class="index-col-hide-md" style="font-size:13px;color:var(--ink-muted);">${U.escapeHtml(r.cuisine)}</span>
        <span style="font-size:13px;color:var(--ink-soft);">${U.formatMinutes(r.totalTime)}</span>
        <span class="index-col-hide-md" style="font-size:13px;color:var(--ink-muted);">${budgetShort(r.budget)}</span>
        <button type="button" class="fav-btn ${fav ? 'is-fav' : ''}" data-toggle-fav="${U.escapeHtml(r.id)}" aria-label="Favori">
          ${fav ? I.ui('heartFilled') : I.ui('heart')}
        </button>
      </div>
    `;
  }

  function renderPagination(current, totalPages) {
    if (totalPages <= 1) return '';
    const pages = [];
    const pushPage = p => {
      if (!pages.includes(p) && p >= 1 && p <= totalPages) pages.push(p);
    };
    pushPage(1);
    for (let p = current - 2; p <= current + 2; p++) pushPage(p);
    pushPage(totalPages);
    pages.sort((a, b) => a - b);

    let html = `<div class="pagination" role="navigation" aria-label="Pagination">`;
    html += `<button type="button" class="page-btn" data-page="${current - 1}" ${current === 1 ? 'disabled' : ''}>${I.ui('chevLeft')} Préc.</button>`;
    let prev = 0;
    for (const p of pages) {
      if (prev && p - prev > 1) html += `<span class="page-ellipsis">…</span>`;
      html += `<button type="button" class="page-btn ${p === current ? 'is-active' : ''}" data-page="${p}">${p}</button>`;
      prev = p;
    }
    html += `<button type="button" class="page-btn" data-page="${current + 1}" ${current === totalPages ? 'disabled' : ''}>Suiv. ${I.ui('chevRight')}</button>`;
    html += `</div>`;
    return html;
  }

  function bindExplorerControls() {
    const searchInput = $('#heroSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', e => {
        clearTimeout(searchDebounce);
        const val = e.target.value;
        searchDebounce = setTimeout(() => {
          S.state.search = val;
          S.state.page = 1;
          renderResultsOnly();
        }, 120);
      });
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          S.state.search = searchInput.value;
          S.state.page = 1;
          renderExplorer();
          const anchor = $('#catalogAnchor');
          if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    const searchBtn = $('#heroSearchBtn');
    if (searchBtn && searchInput) {
      searchBtn.addEventListener('click', () => {
        S.state.search = searchInput.value;
        S.state.page = 1;
        renderExplorer();
        const anchor = $('#catalogAnchor');
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const clearBtn = $('#clearSearchBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        S.state.search = '';
        S.state.page = 1;
        renderExplorer();
      });
    }

    const surprise = $('#surpriseBtn');
    if (surprise) surprise.addEventListener('click', pickSurprise);

    const bindSelect = (id, key) => {
      const el = $(id);
      if (el) el.addEventListener('change', e => {
        S.state[key] = e.target.value;
        S.state.page = 1;
        renderResultsOnly();
      });
    };
    bindSelect('#filterTime', 'timeFilter');
    bindSelect('#filterDiet', 'diet');
    bindSelect('#filterSeason', 'season');
    bindSelect('#filterCuisine', 'cuisineFilter');
    bindSelect('#filterBudget', 'budget');
    bindSelect('#sortSelect', 'sortBy');

    const noelBtn = $('#heroNoelBtn');
    if (noelBtn) noelBtn.addEventListener('click', () => {
      S.resetFilters();
      S.state.onlyFestive = true;
      S.state.page = 1;
      renderExplorer();
      const anchor = $('#catalogAnchor');
      if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
    });

    const festBtn = $('#toggleFestiveBtn');
    if (festBtn) festBtn.addEventListener('click', () => {
      S.state.onlyFestive = !S.state.onlyFestive;
      S.state.page = 1;
      festBtn.classList.toggle('is-active', S.state.onlyFestive);
      renderResultsOnly();
    });

    const phBtn = $('#togglePhotosBtn');
    if (phBtn) phBtn.addEventListener('click', () => {
      S.state.onlyPhotos = !S.state.onlyPhotos;
      S.state.page = 1;
      phBtn.classList.toggle('is-active', S.state.onlyPhotos);
      renderResultsOnly();
    });

    const fvBtn = $('#toggleFavsBtn');
    if (fvBtn) fvBtn.addEventListener('click', () => {
      S.state.onlyFavorites = !S.state.onlyFavorites;
      S.state.page = 1;
      fvBtn.classList.toggle('is-active', S.state.onlyFavorites);
      renderResultsOnly();
    });

    document.querySelectorAll('[data-quick-season]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.state.season = btn.dataset.quickSeason;
        S.state.page = 1;
        renderExplorer();
        const anchor = $('#catalogAnchor');
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-quick-time]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.state.timeFilter = btn.dataset.quickTime;
        S.state.page = 1;
        renderExplorer();
        const anchor = $('#catalogAnchor');
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // =========================================================
  // 2. CATÉGORIES (SOMMAIRE DES 12 CHAPITRES)
  // =========================================================

  function renderCategoriesView() {
    const cur = U.getCurrentSeason();
    const prod = M.seasonalProduce[cur];
    const counts = S.getCategoryCounts();

    root.innerHTML = `
      <div class="container">
        <div class="page-intro">
          <h1>Sommaire des 12 chapitres</h1>
          <p>Feuilletez les ${S.getAllRecipes().length.toLocaleString('fr-FR')} fiches par grand univers culinaire. Six chapitres sont illustrés par une photographie de maison ; les six autres s’ouvrent sur la pure typographie du cahier.</p>
        </div>

        <div class="chapters-grid">
          ${M.categories.map(cat => `
            <button type="button" class="chapter-card" data-open-chapter="${cat.id}" style="--cat-accent:${cat.accent};--cat-tint:${cat.tint};">
              ${cat.image
                ? `<img class="chapter-top-img" src="${U.escapeHtml(cat.image)}" alt="${U.escapeHtml(cat.name)}" loading="lazy">`
                : `<div class="chapter-top-typo">${I.cat(cat.icon)}<span class="chapter-big-num">${counts[cat.id] || 0}</span></div>`
              }
              <div class="chapter-body">
                <h2 class="chapter-title">${U.escapeHtml(cat.name)}</h2>
                <p class="chapter-desc">${U.escapeHtml(cat.description)}</p>
                <span class="chapter-count">${counts[cat.id] || 0} recettes →</span>
              </div>
            </button>
          `).join('')}
        </div>

        <div class="pantry-panel">
          <div class="section-head-line">
            <h2 class="section-eyebrow">Sur les étals en ce moment (${U.seasonLabel(cur)})</h2>
            <button type="button" class="btn btn-ghost btn-sm" data-quick-season="${cur}">Voir les recettes de saison</button>
          </div>
          <p style="font-size:14px;color:var(--ink-soft);margin-top:0;">Cliquez un produit pour rechercher aussitôt toutes les recettes qui le mettent en valeur.</p>
          <div style="margin-bottom:10px;">
            <strong style="font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-muted);">Légumes :</strong>
            <div class="pantry-chips" style="margin-top:6px;">
              ${prod.legumes.map(item => `<button type="button" class="pantry-chip" data-search-jump="${U.escapeHtml(item)}">${U.escapeHtml(item)}</button>`).join('')}
            </div>
          </div>
          <div>
            <strong style="font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-muted);">Fruits :</strong>
            <div class="pantry-chips" style="margin-top:6px;">
              ${prod.fruits.map(item => `<button type="button" class="pantry-chip" data-search-jump="${U.escapeHtml(item)}">${U.escapeHtml(item)}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    document.querySelectorAll('[data-open-chapter]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.resetFilters();
        S.state.category = btn.dataset.openChapter;
        S.state.activeSection = 'explorer';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-search-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.resetFilters();
        S.state.search = btn.dataset.searchJump;
        S.state.activeSection = 'explorer';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-quick-season]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.resetFilters();
        S.state.season = btn.dataset.quickSeason;
        S.state.activeSection = 'explorer';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  // =========================================================
  // 3. MON FRIGO (ANTI-GASPI SUR 5 000 RECETTES)
  // =========================================================

  function renderPantryView() {
    const selected = S.state.pantrySelected;
    const matches = S.matchPantry(selected);
    const shown = matches.slice(0, S.state.pantryLimit);

    root.innerHTML = `
      <div class="container" style="padding-bottom:48px;">
        <div class="page-intro">
          <h1>Que faire avec mon frigo ?</h1>
          <p>Cochez ou tapez ce qui attend dans vos placards : nous classons instantanément les ${S.getAllRecipes().length.toLocaleString('fr-FR')} fiches par pourcentage d’ingrédients déjà présents chez vous.</p>
        </div>

        <div class="pantry-panel">
          <div class="pantry-add-row">
            <input type="text" id="pantryInput" placeholder="Ajouter un ingrédient (ex : feta, poireau)">
            <button type="button" class="btn btn-primary btn-sm" id="pantryAddBtn">Ajouter</button>
            ${selected.length ? `<button type="button" class="btn btn-ghost btn-sm" id="pantryClearBtn">Vider</button>` : ''}
          </div>
          ${selected.length ? `
            <div style="margin-bottom:12px;">
              <span style="font-size:12px;font-weight:600;color:var(--sage);text-transform:uppercase;letter-spacing:.06em;">Dans ma cuisine (${selected.length}) :</span>
              <div class="pantry-chips" style="margin-top:6px;">
                ${selected.map(item => `
                  <button type="button" class="pantry-chip is-selected" data-pantry-toggle="${U.escapeHtml(item)}">${U.escapeHtml(item)} ×</button>
                `).join('')}
              </div>
            </div>
          ` : ''}
          <div>
            <span style="font-size:12px;font-weight:600;color:var(--ink-muted);text-transform:uppercase;letter-spacing:.06em;">Ingrédients courants :</span>
            <div class="pantry-chips" style="margin-top:6px;">
              ${M.pantryQuickPick.filter(i => !selected.includes(i)).map(item => `
                <button type="button" class="pantry-chip" data-pantry-toggle="${U.escapeHtml(item)}">+ ${U.escapeHtml(item)}</button>
              `).join('')}
            </div>
          </div>
        </div>

        ${selected.length === 0 ? `
          <div class="empty-state">
            <h3>Choisissez deux ou trois ingrédients</h3>
            <p>Même avec des œufs, des pâtes et un oignon, le cahier trouvera de quoi dîner ce soir.</p>
          </div>
        ` : matches.length === 0 ? `
          <div class="empty-state">
            <h3>Aucune recette trouvée pour cette sélection</h3>
            <p>Essayez un ingrédient plus simple au singulier.</p>
          </div>
        ` : `
          <div class="section-head-line">
            <h2 class="section-eyebrow">${matches.length.toLocaleString('fr-FR')} recettes compatibles</h2>
            <span class="section-subnote">Triées de la plus proche à la plus éloignée</span>
          </div>
          <div class="recipe-grid">
            ${shown.map(m => {
              const pct = Math.round(m.ratio * 100);
              const missingTxt = m.missing.length === 0
                ? 'Vous avez tout sous la main !'
                : `Manque (${m.missing.length}) : ${m.missing.slice(0, 4).join(', ')}${m.missing.length > 4 ? '…' : ''}`;
              return renderRecipeCard(m.recipe, `
                <div class="match-bar">
                  <div class="match-track"><div class="match-fill" style="width:${pct}%"></div></div>
                  <span>${pct}%</span>
                </div>
                <div class="missing-note">${U.escapeHtml(missingTxt)}</div>
              `);
            }).join('')}
          </div>
          ${matches.length > shown.length ? `
            <div style="text-align:center;margin-top:26px;">
              <button type="button" class="btn btn-ghost" id="pantryMoreBtn">Afficher 24 idées de plus (${matches.length - shown.length} restantes)</button>
            </div>
          ` : ''}
        `}
      </div>
    `;

    const addInput = $('#pantryInput');
    const doAdd = () => {
      const val = (addInput.value || '').trim().toLowerCase();
      if (val && !S.state.pantrySelected.includes(val)) {
        S.state.pantrySelected.push(val);
        S.state.pantryLimit = 24;
        renderPantryView();
      }
    };
    $('#pantryAddBtn').addEventListener('click', doAdd);
    addInput.addEventListener('keydown', e => { if (e.key === 'Enter') doAdd(); });

    const clr = $('#pantryClearBtn');
    if (clr) clr.addEventListener('click', () => {
      S.state.pantrySelected = [];
      renderPantryView();
    });

    document.querySelectorAll('[data-pantry-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.dataset.pantryToggle;
        const idx = S.state.pantrySelected.indexOf(item);
        if (idx === -1) S.state.pantrySelected.push(item);
        else S.state.pantrySelected.splice(idx, 1);
        S.state.pantryLimit = 24;
        renderPantryView();
      });
    });

    const more = $('#pantryMoreBtn');
    if (more) more.addEventListener('click', () => {
      S.state.pantryLimit += 24;
      renderPantryView();
    });
  }

  // =========================================================
  // 4. MENU DE LA SEMAINE
  // =========================================================

  function renderPlannerView() {
    const filledCount = Object.keys(S.state.mealPlan).length;

    root.innerHTML = `
      <div class="container" style="padding-bottom:48px;">
        <div class="page-intro">
          <h1>Menu de la semaine</h1>
          <p>Organisez vos midis et soirs sans y penser toute la semaine, puis versez tous les ingrédients d’un coup dans votre liste de courses.</p>
        </div>

        <div class="planner-toolbar">
          <button type="button" class="btn btn-primary btn-sm" id="autoFillWeekBtn">${I.ui('shuffle')} Remplir une semaine équilibrée</button>
          <button type="button" class="btn btn-ink btn-sm" id="exportWeekShopBtn" ${filledCount === 0 ? 'disabled' : ''}>${I.ui('basket')} Envoyer vers les courses (${filledCount})</button>
          ${filledCount > 0 ? `<button type="button" class="btn btn-ghost btn-sm" id="clearWeekBtn">${I.ui('trash')} Tout effacer</button>` : ''}
        </div>

        <div class="planner-grid">
          ${M.days.map(day => `
            <div class="day-col">
              <div class="day-head">${day}</div>
              ${['midi', 'soir'].map(slot => {
                const rid = S.state.mealPlan[`${day}-${slot}`];
                const rec = rid ? S.findRecipe(rid) : null;
                return `
                  <div class="meal-slot">
                    <span class="slot-label">${slot}</span>
                    ${rec ? `
                      <div class="slot-filled">
                        <button type="button" class="slot-recipe-btn" data-open-recipe="${U.escapeHtml(rec.id)}">${U.escapeHtml(rec.title)}</button>
                        <div class="slot-actions">
                          <span>${U.formatMinutes(rec.totalTime)}</span>
                          <button type="button" class="slot-del" data-del-slot="${day}|${slot}" title="Retirer">${I.ui('close')}</button>
                        </div>
                      </div>
                    ` : `
                      <button type="button" class="slot-empty" data-pick-slot="${day}|${slot}">+ Choisir</button>
                    `}
                  </div>
                `;
              }).join('')}
            </div>
          `).join('')}
        </div>
      </div>
    `;

    $('#autoFillWeekBtn').addEventListener('click', () => {
      const savory = S.getAllRecipes().filter(r =>
        !['desserts', 'petits-dej', 'boulangerie', 'entrees'].includes(r.category)
      );
      const shuffled = savory.slice().sort(() => Math.random() - 0.5);
      let idx = 0;
      M.days.forEach(day => {
        ['midi', 'soir'].forEach(slot => {
          const rec = shuffled[idx++ % shuffled.length];
          S.setMeal(day, slot, rec.id);
        });
      });
      renderPlannerView();
      showToast('Semaine complète générée (14 plats variés) !');
    });

    const expBtn = $('#exportWeekShopBtn');
    if (expBtn) expBtn.addEventListener('click', () => {
      let added = 0;
      Object.values(S.state.mealPlan).forEach(rid => {
        const rec = S.findRecipe(rid);
        if (rec) added += S.addRecipeToShoppingList(rec, rec.servings || 4);
      });
      updateBadges();
      openShoppingDrawer();
      showToast(`${added} nouveaux ingrédients ajoutés à la liste.`);
    });

    const clrBtn = $('#clearWeekBtn');
    if (clrBtn) clrBtn.addEventListener('click', () => {
      S.clearMealPlan();
      renderPlannerView();
      showToast('Semaine vidée.');
    });

    document.querySelectorAll('[data-del-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [d, s] = btn.dataset.delSlot.split('|');
        S.setMeal(d, s, null);
        renderPlannerView();
      });
    });

    document.querySelectorAll('[data-pick-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [day, slot] = btn.dataset.pickSlot.split('|');
        plannerPickingSlot = { day, slot };
        openQuickMealPicker(day, slot);
      });
    });
  }

  function openQuickMealPicker(day, slot) {
    const favorites = S.state.favorites.map(S.findRecipe).filter(Boolean);
    refModalCard.innerHTML = `
      <div class="modal-card-head">
        <h2>Choisir un plat — ${day} (${slot})</h2>
        <button type="button" class="sheet-close" style="position:static;" id="closeRefModal">${I.ui('close')}</button>
      </div>
      <div class="modal-card-body">
        <div class="hero-search" style="max-width:none;box-shadow:none;margin-bottom:14px;">
          ${I.ui('search')}
          <input type="search" id="pickerSearch" placeholder="Tapez un plat ou ingrédient (ex: soupe, risotto, poulet)…">
        </div>
        <div id="pickerResults"></div>
      </div>
    `;
    refModal.hidden = false;
    document.body.style.overflow = 'hidden';

    const drawList = query => {
      const q = U.normalize(query);
      let list;
      if (!q && favorites.length) {
        list = favorites.slice(0, 12);
      } else {
        list = S.getAllRecipes().filter(r => !q || r.searchBlob.includes(q)).slice(0, 14);
      }
      $('#pickerResults').innerHTML = list.map(r => `
        <button type="button" style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:none;border-bottom:1px solid var(--line);background:transparent;text-align:left;" data-assign-recipe="${U.escapeHtml(r.id)}">
          <span>
            <strong style="font-family:var(--font-serif);font-size:15.5px;font-weight:500;">${U.escapeHtml(r.title)}</strong>
            <span style="display:block;font-size:12px;color:var(--ink-muted);">${U.escapeHtml(U.getCategory(r.category).shortName)} · ${U.formatMinutes(r.totalTime)}</span>
          </span>
          <span style="color:var(--accent);font-size:13px;">Ajouter →</span>
        </button>
      `).join('') || '<p style="color:var(--ink-muted);">Aucun résultat.</p>';

      document.querySelectorAll('[data-assign-recipe]').forEach(b => {
        b.addEventListener('click', () => {
          S.setMeal(plannerPickingSlot.day, plannerPickingSlot.slot, b.dataset.assignRecipe);
          closeRefModal();
          renderPlannerView();
          showToast(`Ajouté au ${plannerPickingSlot.day} (${plannerPickingSlot.slot}) !`);
        });
      });
    };
    drawList('');
    $('#pickerSearch').addEventListener('input', e => drawList(e.target.value));
    $('#closeRefModal').addEventListener('click', closeRefModal);
  }

  // =========================================================
  // 5. MON CARNET (FAVORIS, NOTES, AJOUTS, BACKUP JSON)
  // =========================================================

  function renderNotebookView() {
    const favRecipes = S.state.favorites.map(S.findRecipe).filter(Boolean);
    const notedRecipes = Object.keys(S.state.notes).map(S.findRecipe).filter(Boolean);
    const customRecipes = S.state.customRecipes.map(r => S.findRecipe(r.id)).filter(Boolean);
    const recentRecipes = (S.state.recent || []).map(S.findRecipe).filter(Boolean);

    let listHtml = '';
    if (notebookTab === 'favorites') {
      listHtml = favRecipes.length
        ? `<div class="recipe-grid">${favRecipes.map(r => renderRecipeCard(r)).join('')}</div>`
        : `<div class="empty-state"><h3>Aucun favori pour l’instant</h3><p>Cliquez sur le cœur d’une fiche pour la garder sous la main dans votre carnet.</p><button type="button" class="btn btn-primary" data-nav="explorer">Parcourir les recettes</button></div>`;
    } else if (notebookTab === 'recent') {
      listHtml = recentRecipes.length
        ? `<div class="recipe-grid">${recentRecipes.map(r => renderRecipeCard(r)).join('')}</div>`
        : `<div class="empty-state"><h3>Aucune recette consultée récemment</h3><p>Les 12 dernières fiches que vous ouvrez apparaîtront automatiquement ici.</p></div>`;
    } else if (notebookTab === 'notes') {
      listHtml = notedRecipes.length
        ? `<div class="recipe-grid">${notedRecipes.map(r => renderRecipeCard(r, `
            <p style="margin:0 0 10px;padding:8px 10px;background:var(--paper);border-left:2px solid var(--accent);font-family:var(--font-hand);font-size:18px;color:var(--ink-soft);">« ${U.escapeHtml(S.getNote(r.id))} »</p>
          `)).join('')}</div>`
        : `<div class="empty-state"><h3>Pas encore de notes de marge</h3><p>Ouvrez n’importe quelle recette pour griffonner un temps de cuisson ou un petit secret personnel.</p></div>`;
    } else {
      listHtml = customRecipes.length
        ? `<div class="recipe-grid">${customRecipes.map(r => renderRecipeCard(r)).join('')}</div>`
        : `<div class="empty-state"><h3>Votre cahier personnel est vierge</h3><p>Ajoutez une recette de famille : elle sera enregistrée dans votre navigateur et cherchable avec les 5 000 autres.</p><button type="button" class="btn btn-primary" id="emptyAddCustomBtn">+ Écrire une recette</button></div>`;
    }

    root.innerHTML = `
      <div class="container" style="padding-bottom:52px;">
        <div class="page-intro" style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;">
          <div>
            <h1>Mon carnet personnel</h1>
            <p>Tout est conservé localement dans votre navigateur — aucun compte, aucune synchronisation imposée.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="nbAddBtn">${I.ui('plus')} Ajouter ma recette</button>
            <button type="button" class="btn btn-ghost btn-sm" id="nbExportBtn">${I.ui('download')} Sauvegarder</button>
            <label class="btn btn-ghost btn-sm" style="cursor:pointer;">${I.ui('upload')} Restaurer<input type="file" id="nbImportInput" accept=".json" hidden></label>
          </div>
        </div>

        <div class="notebook-tabs">
          <button type="button" class="cat-chip ${notebookTab === 'favorites' ? 'is-active' : ''}" data-nbtab="favorites" style="--chip-accent:var(--ink);">Favoris (${favRecipes.length})</button>
          <button type="button" class="cat-chip ${notebookTab === 'recent' ? 'is-active' : ''}" data-nbtab="recent" style="--chip-accent:var(--ink);">Récents (${recentRecipes.length})</button>
          <button type="button" class="cat-chip ${notebookTab === 'notes' ? 'is-active' : ''}" data-nbtab="notes" style="--chip-accent:var(--ink);">Mes notes (${notedRecipes.length})</button>
          <button type="button" class="cat-chip ${notebookTab === 'custom' ? 'is-active' : ''}" data-nbtab="custom" style="--chip-accent:var(--ink);">Mes fiches (${customRecipes.length})</button>
        </div>

        ${listHtml}
      </div>
    `;

    document.querySelectorAll('[data-nbtab]').forEach(b => {
      b.addEventListener('click', () => {
        notebookTab = b.dataset.nbtab;
        renderNotebookView();
      });
    });

    $('#nbAddBtn').addEventListener('click', openAddRecipeModal);
    const eab = $('#emptyAddCustomBtn');
    if (eab) eab.addEventListener('click', openAddRecipeModal);

    $('#nbExportBtn').addEventListener('click', () => {
      const data = {
        favorites: S.state.favorites,
        notes: S.state.notes,
        mealPlan: S.state.mealPlan,
        shoppingList: S.state.shoppingList,
        customRecipes: S.state.customRecipes
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mon-carnet-de-table.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Sauvegarde téléchargée !');
    });

    $('#nbImportInput').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (Array.isArray(parsed.favorites)) S.state.favorites = parsed.favorites;
          if (parsed.notes) S.state.notes = parsed.notes;
          if (parsed.mealPlan) S.state.mealPlan = parsed.mealPlan;
          if (Array.isArray(parsed.shoppingList)) S.state.shoppingList = parsed.shoppingList;
          if (Array.isArray(parsed.customRecipes)) S.state.customRecipes = parsed.customRecipes;
          S.invalidateCache();
          categoryCountsCache = S.getCategoryCounts();
          updateBadges();
          renderNotebookView();
          showToast('Carnet restauré avec succès !');
        } catch (err) {
          showToast('Fichier invalide.');
        }
      };
      reader.readAsText(file);
    });
  }

  // =========================================================
  // MODALE FICHE RECETTE COMPLÈTE
  // =========================================================

  function openRecipe(id, pushHash = true) {
    const r = S.findRecipe(id);
    if (!r) return;
    S.state.activeRecipeId = id;
    S.state.activeServings = r.servings || 4;
    S.addRecent(id);
    cookModeActive = false;
    cookModeStep = 0;
    if (pushHash) {
      history.replaceState(null, '', `#recette=${r.id}`);
    }
    drawRecipeSheet(r);
    recipeModal.hidden = false;
    recipeModal.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  }

  function releaseWakeLock() {
    if (wakeLockSentinel) {
      wakeLockSentinel.release().catch(() => {});
      wakeLockSentinel = null;
    }
  }

  async function requestWakeLock() {
    if ('wakeLock' in navigator && !wakeLockSentinel) {
      try {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
      } catch (e) {}
    }
  }

  function closeRecipeModal() {
    cookModeActive = false;
    releaseWakeLock();
    recipeModal.hidden = true;
    document.body.style.overflow = '';
    if (window.location.hash.startsWith('#recette=')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  function drawRecipeSheet(r) {
    const cat = U.getCategory(r.category);
    const fav = S.isFavorite(r.id);
    const servings = S.state.activeServings;
    const scale = servings / (r.servings || 4);
    const checkedIngs = S.state.checkedIngredients[r.id] || [];
    const checkedSteps = S.state.checkedSteps[r.id] || [];
    const note = S.getNote(r.id);

    const related = S.getAllRecipes()
      .filter(x => x.id !== r.id && x.category === r.category)
      .slice(0, 4);

    recipeSheet.innerHTML = `
      <button type="button" class="sheet-close" id="closeRecipeBtn" aria-label="Fermer la recette">${I.ui('close')}</button>
      ${r.image ? `<img class="sheet-hero-img" src="${U.escapeHtml(r.image)}" alt="${U.escapeHtml(r.title)}">` : ''}

      <div class="sheet-header">
        <div class="sheet-kicker">
          <span>${U.escapeHtml(cat.name)}</span>
          <span>·</span>
          <span>${U.escapeHtml(r.cuisine)}</span>
          <span>·</span>
          <span>Par ${U.escapeHtml(r.author)}</span>
          <span>·</span>
          <span>N° ${String(r.num).padStart(4, '0')}</span>
        </div>
        <h2 class="sheet-title" id="recipeModalTitle">${U.escapeHtml(r.title)}</h2>
        <p class="sheet-subtitle">${U.escapeHtml(r.subtitle)}</p>
        ${r.story ? `<p class="sheet-story">« ${U.escapeHtml(r.story)} »</p>` : ''}
        <div class="sheet-specs">
          <div class="spec-box"><span class="spec-label">Préparation</span><span class="spec-val">${U.formatMinutes(r.prepTime)}</span></div>
          <div class="spec-box"><span class="spec-label">Cuisson</span><span class="spec-val">${r.cookTime > 0 ? U.formatMinutes(r.cookTime) : 'Sans cuisson'}</span></div>
          <div class="spec-box"><span class="spec-label">Difficulté</span><span class="spec-val">${U.escapeHtml(r.difficulty)}</span></div>
          <div class="spec-box"><span class="spec-label">Budget</span><span class="spec-val">${budgetLabel(r.budget)}</span></div>
        </div>
      </div>

      <div class="sheet-actions">
        <button type="button" class="btn btn-primary btn-sm" id="sheetCookModeBtn">Mode Cuisine (mains libres)</button>
        <button type="button" class="btn ${fav ? 'btn-primary' : 'btn-ghost'} btn-sm" id="sheetFavBtn">
          ${fav ? I.ui('heartFilled') : I.ui('heart')} ${fav ? 'Dans mes favoris' : 'Favori'}
        </button>
        <button type="button" class="btn btn-ink btn-sm" id="sheetAddShopBtn">${I.ui('basket')} Ajouter aux courses</button>
        <select class="filter-select" id="sheetPlanSelect" aria-label="Planifier dans la semaine">
          <option value="">+ Mettre au menu…</option>
          ${M.days.map(d => `<option value="${d}|midi">${d} midi</option><option value="${d}|soir">${d} soir</option>`).join('')}
        </select>
        <button type="button" class="btn btn-ghost btn-sm" id="sheetShareBtn">Partager</button>
        <button type="button" class="btn btn-ghost btn-sm" id="sheetPrintBtn">${I.ui('print')} Imprimer</button>
        <button type="button" class="btn btn-ghost btn-sm" id="sheetCopyBtn">${I.ui('copy')} Lien</button>
        ${r.isCustom ? `<button type="button" class="btn btn-ghost btn-sm" id="sheetDelCustomBtn" style="color:var(--wine);">${I.ui('trash')} Supprimer</button>` : ''}
      </div>

      ${cookModeActive ? `
        <div class="cook-focus-panel">
          <div class="cook-focus-top">
            <span class="cook-step-badge">Étape ${cookModeStep + 1} sur ${r.steps.length}</span>
            <span style="font-size:12.5px;color:var(--sage);font-weight:500;">Écran maintenu allumé</span>
            <button type="button" class="btn btn-ghost btn-sm" id="exitCookModeBtn">Quitter le mode cuisine</button>
          </div>
          <div class="cook-progress-track"><div class="cook-progress-fill" style="width:${Math.round((cookModeStep + 1) / r.steps.length * 100)}%"></div></div>
          <div class="cook-focus-text">${U.decorateStepWithTimers(r.steps[cookModeStep], r.title)}</div>
          <div class="cook-focus-nav">
            <button type="button" class="btn btn-ghost" id="cookPrevBtn" ${cookModeStep === 0 ? 'disabled' : ''}>← Précédente</button>
            <button type="button" class="btn btn-primary" id="cookNextBtn">${cookModeStep === r.steps.length - 1 ? 'Terminer ✓' : 'Étape suivante →'}</button>
          </div>
        </div>
      ` : ''}

      <div class="sheet-body">
        <div class="sheet-col">
          <h3>
            <span>Ingrédients</span>
            <span class="scaler" aria-label="Ajuster le nombre de personnes">
              <button type="button" id="scaleMinus" aria-label="Moins">${I.ui('minus')}</button>
              <strong>${servings} pers.</strong>
              <button type="button" id="scalePlus" aria-label="Plus">${I.ui('plus')}</button>
            </span>
          </h3>
          <ul class="ing-list">
            ${r.ingredients.map((ing, idx) => {
              const done = checkedIngs.includes(idx);
              return `
                <li class="ing-item ${done ? 'is-done' : ''}" data-ing-idx="${idx}">
                  <input type="checkbox" ${done ? 'checked' : ''} aria-label="${U.escapeHtml(ing.name)}">
                  <span>${U.escapeHtml(U.formatIngredientLine(ing, scale))}</span>
                </li>
              `;
            }).join('')}
          </ul>

          <div class="sheet-notes-box">
            <h4>Ma note dans la marge</h4>
            <textarea class="sheet-note-input" id="sheetNoteInput" placeholder="Ex : un peu moins de sel, 3 min de cuisson en plus dans mon four…">${U.escapeHtml(note)}</textarea>
          </div>
        </div>

        <div class="sheet-col">
          <h3><span>Préparation</span><span style="font-size:12px;font-family:var(--font-sans);color:var(--ink-muted);font-weight:400;">Cliquez une durée pour lancer un minuteur</span></h3>
          <ol class="steps-list">
            ${r.steps.map((step, idx) => {
              const done = checkedSteps.includes(idx);
              return `
                <li class="step-item ${done ? 'is-done' : ''}" data-step-idx="${idx}">
                  <button type="button" class="step-num" data-toggle-step="${idx}" title="Marquer l’étape faite">${done ? '✓' : idx + 1}</button>
                  <div class="step-text">${U.decorateStepWithTimers(step, r.title)}</div>
                </li>
              `;
            }).join('')}
          </ol>

          ${r.tip ? `<div class="sheet-tip"><strong>Le petit secret de cuisine</strong>${U.escapeHtml(r.tip)}</div>` : ''}
          ${r.pairing ? `<p class="sheet-pairing"><strong>Avec quoi servir :</strong> ${U.escapeHtml(r.pairing)}</p>` : ''}
        </div>
      </div>

      <div class="sheet-related">
        <h4>Dans le même esprit</h4>
        <div class="related-grid">
          ${related.map(rel => `
            <button type="button" class="related-card" data-open-recipe="${U.escapeHtml(rel.id)}">
              <div class="related-card-cat">${U.escapeHtml(rel.cuisine)} · ${U.formatMinutes(rel.totalTime)}</div>
              <div class="related-card-title">${U.escapeHtml(rel.title)}</div>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    $('#closeRecipeBtn').addEventListener('click', closeRecipeModal);

    $('#sheetCookModeBtn').addEventListener('click', () => {
      cookModeActive = !cookModeActive;
      if (cookModeActive) requestWakeLock();
      else releaseWakeLock();
      drawRecipeSheet(r);
    });

    if (cookModeActive) {
      $('#exitCookModeBtn').addEventListener('click', () => {
        cookModeActive = false;
        releaseWakeLock();
        drawRecipeSheet(r);
      });
      $('#cookPrevBtn').addEventListener('click', () => {
        if (cookModeStep > 0) { cookModeStep--; drawRecipeSheet(r); }
      });
      $('#cookNextBtn').addEventListener('click', () => {
        if (cookModeStep < r.steps.length - 1) { cookModeStep++; drawRecipeSheet(r); }
        else { cookModeActive = false; releaseWakeLock(); drawRecipeSheet(r); showToast('Bon appétit !'); }
      });
    }

    $('#sheetShareBtn').addEventListener('click', async () => {
      const url = `${window.location.origin}${window.location.pathname}#recette=${r.id}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: r.title, text: r.subtitle, url });
          return;
        } catch (e) {}
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(`${r.title} — ${url}`).then(() => showToast('Texte & lien prêts à coller !'));
      }
    });

    $('#scaleMinus').addEventListener('click', () => {
      if (S.state.activeServings > 1) {
        S.state.activeServings--;
        drawRecipeSheet(r);
      }
    });
    $('#scalePlus').addEventListener('click', () => {
      if (S.state.activeServings < 16) {
        S.state.activeServings++;
        drawRecipeSheet(r);
      }
    });

    $('#sheetFavBtn').addEventListener('click', () => {
      const added = S.toggleFavorite(r.id);
      updateBadges();
      drawRecipeSheet(r);
      refreshHeartButtons(r.id, added);
      showToast(added ? 'Ajouté à vos favoris.' : 'Retiré de vos favoris.');
    });

    $('#sheetAddShopBtn').addEventListener('click', () => {
      const n = S.addRecipeToShoppingList(r, S.state.activeServings);
      updateBadges();
      showToast(`${n} ingrédient${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''} à la liste de courses !`);
    });

    $('#sheetPlanSelect').addEventListener('change', e => {
      if (!e.target.value) return;
      const [day, slot] = e.target.value.split('|');
      S.setMeal(day, slot, r.id);
      showToast(`Ajoutée au menu de ${day} (${slot}) !`);
      e.target.value = '';
    });

    $('#sheetPrintBtn').addEventListener('click', () => window.print());

    $('#sheetCopyBtn').addEventListener('click', () => {
      const url = `${window.location.origin}${window.location.pathname}#recette=${r.id}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => showToast('Lien de la recette copié !')).catch(() => showToast('Lien prêt dans la barre d’adresse.'));
      } else {
        showToast('Lien prêt dans la barre d’adresse.');
      }
    });

    const delCustom = $('#sheetDelCustomBtn');
    if (delCustom) {
      delCustom.addEventListener('click', () => {
        S.deleteCustomRecipe(r.id);
        categoryCountsCache = S.getCategoryCounts();
        updateBadges();
        closeRecipeModal();
        render();
        showToast('Recette personnelle supprimée.');
      });
    }

    const noteEl = $('#sheetNoteInput');
    noteEl.addEventListener('input', () => S.setNote(r.id, noteEl.value));

    recipeSheet.querySelectorAll('.ing-item').forEach(li => {
      li.addEventListener('click', () => {
        const idx = parseInt(li.dataset.ingIdx, 10);
        const arr = S.state.checkedIngredients[r.id] || (S.state.checkedIngredients[r.id] = []);
        const p = arr.indexOf(idx);
        if (p === -1) arr.push(idx);
        else arr.splice(p, 1);
        li.classList.toggle('is-done', p === -1);
        li.querySelector('input').checked = (p === -1);
      });
    });

    recipeSheet.querySelectorAll('[data-toggle-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.toggleStep, 10);
        const arr = S.state.checkedSteps[r.id] || (S.state.checkedSteps[r.id] = []);
        const p = arr.indexOf(idx);
        if (p === -1) arr.push(idx);
        else arr.splice(p, 1);
        const li = btn.closest('.step-item');
        li.classList.toggle('is-done', p === -1);
        btn.textContent = p === -1 ? '✓' : String(idx + 1);
      });
    });

    recipeSheet.querySelectorAll('.timer-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const mins = parseInt(chip.dataset.timerMinutes, 10);
        startTimer(chip.dataset.timerLabel, mins * 60);
      });
    });
  }

  function refreshHeartButtons(recipeId, isFav) {
    document.querySelectorAll(`[data-toggle-fav="${CSS.escape(recipeId)}"]`).forEach(btn => {
      btn.classList.toggle('is-fav', isFav);
      btn.setAttribute('aria-pressed', String(isFav));
      btn.innerHTML = isFav ? I.ui('heartFilled') : I.ui('heart');
    });
  }

  // =========================================================
  // TIROIR LISTE DE COURSES
  // =========================================================

  function openShoppingDrawer() {
    drawShoppingPanel();
    shoppingDrawer.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeShoppingDrawer() {
    shoppingDrawer.hidden = true;
    document.body.style.overflow = '';
  }

  function drawShoppingPanel() {
    const items = S.state.shoppingList;
    const grouped = {};
    M.aisles.forEach(a => grouped[a] = []);
    items.forEach(it => {
      const a = M.aisles.includes(it.aisle) ? it.aisle : 'Épicerie';
      grouped[a].push(it);
    });

    const listHtml = items.length === 0
      ? `<div class="empty-state" style="padding:32px 16px;"><h3>Votre panier est vide</h3><p>Ajoutez des ingrédients depuis une fiche recette ou votre menu de la semaine.</p></div>`
      : M.aisles.filter(a => grouped[a].length > 0).map(aisle => `
          <div class="aisle-group">
            <div class="aisle-title">${U.escapeHtml(aisle)} (${grouped[aisle].length})</div>
            ${grouped[aisle].map(it => `
              <div class="shop-item ${it.checked ? 'is-done' : ''}">
                <label>
                  <input type="checkbox" ${it.checked ? 'checked' : ''} data-shop-toggle="${U.escapeHtml(it.id)}">
                  <span>
                    ${U.escapeHtml(it.qtyText)}
                    ${it.recipeTitle ? `<span class="shop-recipe-tag">${U.escapeHtml(it.recipeTitle)}</span>` : ''}
                  </span>
                </label>
                <button type="button" class="slot-del" data-shop-del="${U.escapeHtml(it.id)}" title="Retirer">${I.ui('close')}</button>
              </div>
            `).join('')}
          </div>
        `).join('');

    shoppingPanel.innerHTML = `
      <div class="drawer-head">
        <h2>Liste de courses</h2>
        <button type="button" class="sheet-close" style="position:static;" id="closeShopBtn" aria-label="Fermer">${I.ui('close')}</button>
      </div>
      <div class="drawer-body">
        <div class="pantry-add-row" style="max-width:none;margin-bottom:18px;">
          <input type="text" id="customShopInput" placeholder="Ajouter un produit (ex: pain, café)…">
          <button type="button" class="btn btn-primary btn-sm" id="customShopAddBtn">+</button>
        </div>
        ${listHtml}
      </div>
      <div class="drawer-foot">
        <button type="button" class="btn btn-ink btn-sm" id="copyShopBtn" ${items.length === 0 ? 'disabled' : ''}>${I.ui('copy')} Copier</button>
        <button type="button" class="btn btn-ghost btn-sm" id="clearCheckedShopBtn" ${items.length === 0 ? 'disabled' : ''}>Effacer cochés</button>
        <button type="button" class="btn btn-ghost btn-sm" id="clearAllShopBtn" ${items.length === 0 ? 'disabled' : ''}>Tout vider</button>
      </div>
    `;

    $('#closeShopBtn').addEventListener('click', closeShoppingDrawer);

    const doCustomAdd = () => {
      const inp = $('#customShopInput');
      if (inp.value.trim()) {
        S.addCustomShoppingItem(inp.value, 'Épicerie');
        updateBadges();
        drawShoppingPanel();
      }
    };
    $('#customShopAddBtn').addEventListener('click', doCustomAdd);
    $('#customShopInput').addEventListener('keydown', e => { if (e.key === 'Enter') doCustomAdd(); });

    shoppingPanel.querySelectorAll('[data-shop-toggle]').forEach(cb => {
      cb.addEventListener('change', () => {
        S.toggleShoppingItem(cb.dataset.shopToggle);
        updateBadges();
        drawShoppingPanel();
      });
    });

    shoppingPanel.querySelectorAll('[data-shop-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        S.removeShoppingItem(btn.dataset.shopDel);
        updateBadges();
        drawShoppingPanel();
      });
    });

    $('#copyShopBtn').addEventListener('click', () => {
      const text = M.aisles
        .filter(a => grouped[a].length > 0)
        .map(a => `== ${a} ==\n` + grouped[a].map(i => `${i.checked ? '[x]' : '[ ]'} ${i.qtyText}`).join('\n'))
        .join('\n\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast('Liste copiée dans le presse-papiers !'));
      }
    });

    $('#clearCheckedShopBtn').addEventListener('click', () => {
      S.clearShoppingList(true);
      updateBadges();
      drawShoppingPanel();
    });

    $('#clearAllShopBtn').addEventListener('click', () => {
      S.clearShoppingList(false);
      updateBadges();
      drawShoppingPanel();
    });
  }

  // =========================================================
  // MODALES REPÈRES & AJOUT DE RECETTE
  // =========================================================

  function openRefModal() {
    refModalCard.innerHTML = `
      <div class="modal-card-head">
        <h2>Repères de cuisine</h2>
        <button type="button" class="sheet-close" style="position:static;" id="closeRefModal">${I.ui('close')}</button>
      </div>
      <div class="modal-card-body">
        <h3 style="font-family:var(--font-serif);margin-top:0;">Thermostats du four</h3>
        <table class="ref-table">
          <thead><tr><th>Thermostat</th><th>Celsius</th><th>Fahrenheit</th><th>Idéal pour</th></tr></thead>
          <tbody>
            ${M.ovenTable.map(row => `
              <tr><td><strong>${row.th}</strong></td><td>${row.c}</td><td>${row.f}</td><td>${row.use}</td></tr>
            `).join('')}
          </tbody>
        </table>

        <h3 style="font-family:var(--font-serif);">Conversions cuillères → grammes</h3>
        <table class="ref-table">
          <thead><tr><th>Ingrédient</th><th>1 c. à s.</th><th>1 c. à c.</th><th>Note</th></tr></thead>
          <tbody>
            ${M.spoonConversions.map(row => `
              <tr><td>${row.item}</td><td><strong>${row.cs}</strong></td><td>${row.cc}</td><td>${row.note}</td></tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    refModal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#closeRefModal').addEventListener('click', closeRefModal);
  }

  function closeRefModal() {
    refModal.hidden = true;
    document.body.style.overflow = '';
  }

  function openAddRecipeModal() {
    addRecipeCard.innerHTML = `
      <div class="modal-card-head">
        <h2>Écrire une fiche perso</h2>
        <button type="button" class="sheet-close" style="position:static;" id="closeAddModal">${I.ui('close')}</button>
      </div>
      <form class="modal-card-body" id="customRecipeForm">
        <div class="form-grid">
          <div class="form-field full">
            <label for="crTitle">Nom du plat *</label>
            <input type="text" id="crTitle" required placeholder="Ex : Gratin de courgettes de Tante Marie">
          </div>
          <div class="form-field full">
            <label for="crSub">Petite phrase de description</label>
            <input type="text" id="crSub" placeholder="Ex : Ultra-fondant au chèvre frais et menthe">
          </div>
          <div class="form-field">
            <label for="crCat">Catégorie</label>
            <select id="crCat">
              ${M.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="crCuisine">Cuisine / origine</label>
            <input type="text" id="crCuisine" value="Familiale">
          </div>
          <div class="form-field">
            <label for="crPrep">Préparation (min)</label>
            <input type="number" id="crPrep" min="0" value="15">
          </div>
          <div class="form-field">
            <label for="crCook">Cuisson (min)</label>
            <input type="number" id="crCook" min="0" value="25">
          </div>
          <div class="form-field">
            <label for="crServings">Personnes</label>
            <input type="number" id="crServings" min="1" max="16" value="4">
          </div>
          <div class="form-field">
            <label for="crDiff">Difficulté</label>
            <select id="crDiff">
              <option>Facile</option>
              <option>Intermédiaire</option>
              <option>Un peu de temps</option>
            </select>
          </div>
          <div class="form-field full">
            <label for="crIngs">Ingrédients (un par ligne) *</label>
            <textarea id="crIngs" required placeholder="4 courgettes&#10;150 g de chèvre frais&#10;2 œufs"></textarea>
          </div>
          <div class="form-field full">
            <label for="crSteps">Étapes (une par ligne) *</label>
            <textarea id="crSteps" required placeholder="Préchauffez le four à 190 °C.&#10;Coupez les courgettes en fines rondelles.&#10;Enfournez 25 minutes jusqu’à belle coloration."></textarea>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px;">
          <button type="button" class="btn btn-ghost" id="cancelAddBtn">Annuler</button>
          <button type="submit" class="btn btn-primary">Enregistrer dans mon carnet</button>
        </div>
      </form>
    `;
    addRecipeModal.hidden = false;
    document.body.style.overflow = 'hidden';

    const close = () => {
      addRecipeModal.hidden = true;
      document.body.style.overflow = '';
    };
    $('#closeAddModal').addEventListener('click', close);
    $('#cancelAddBtn').addEventListener('click', close);

    $('#customRecipeForm').addEventListener('submit', e => {
      e.preventDefault();
      const title = $('#crTitle').value.trim();
      const rawIngs = $('#crIngs').value.split('\n').map(l => l.trim()).filter(Boolean);
      const rawSteps = $('#crSteps').value.split('\n').map(l => l.trim()).filter(Boolean);
      if (!title || !rawIngs.length || !rawSteps.length) return;

      const rec = {
        id: `perso-${U.slugify(title)}-${Date.now().toString(36)}`,
        title,
        subtitle: $('#crSub').value.trim() || 'Recette personnelle enregistrée dans mon carnet',
        category: $('#crCat').value,
        cuisine: $('#crCuisine').value.trim() || 'Familiale',
        author: 'Moi',
        prepTime: parseInt($('#crPrep').value, 10) || 0,
        cookTime: parseInt($('#crCook').value, 10) || 0,
        restTime: 0,
        servings: parseInt($('#crServings').value, 10) || 4,
        difficulty: $('#crDiff').value,
        budget: 1,
        season: ['toutes'],
        dietary: [],
        tags: ['perso'],
        rating: 5.0,
        image: null,
        featured: false,
        story: 'Ajoutée directement dans mon carnet familial.',
        tip: '',
        pairing: '',
        ingredients: rawIngs.map(line => ({ qty: null, unit: '', name: line, aisle: 'Épicerie' })),
        steps: rawSteps
      };

      S.addCustomRecipe(rec);
      categoryCountsCache = S.getCategoryCounts();
      $('#editionTotalCount').textContent = S.getAllRecipes().length.toLocaleString('fr-FR');
      close();
      S.state.activeSection = 'notebook';
      notebookTab = 'custom';
      render();
      showToast('Votre recette est enregistrée !');
    });
  }

  // =========================================================
  // MINUTEURS FLOTTANTS
  // =========================================================

  function startTimer(label, totalSeconds) {
    S.state.timers.push({
      id: Date.now() + Math.random(),
      label,
      total: totalSeconds,
      remaining: totalSeconds,
      running: true,
      done: false
    });
    drawTimers();
    showToast(`Minuteur lancé (${U.formatTimer(totalSeconds)}).`);
  }

  function tickTimers() {
    let changed = false;
    for (const t of S.state.timers) {
      if (t.running && !t.done) {
        t.remaining--;
        if (t.remaining <= 0) {
          t.remaining = 0;
          t.running = false;
          t.done = true;
          U.playChime();
          showToast(`⏰ Minuteur terminé : ${t.label}`);
        }
        changed = true;
      }
    }
    if (changed) drawTimers();
  }

  function drawTimers() {
    timerTray.innerHTML = S.state.timers.map(t => `
      <div class="timer-card ${t.done ? 'is-done' : ''}">
        <div>
          <div class="timer-time">${t.done ? 'C’est prêt !' : U.formatTimer(t.remaining)}</div>
          <div class="timer-label">${U.escapeHtml(t.label)}</div>
        </div>
        <div style="display:flex;gap:4px;">
          ${!t.done ? `<button type="button" data-timer-toggle="${t.id}" aria-label="${t.running ? 'Pause' : 'Reprendre'}">${t.running ? I.ui('pause') : I.ui('play')}</button>` : ''}
          <button type="button" data-timer-del="${t.id}" aria-label="Fermer">${I.ui('close')}</button>
        </div>
      </div>
    `).join('');

    timerTray.querySelectorAll('[data-timer-toggle]').forEach(b => {
      b.addEventListener('click', () => {
        const t = S.state.timers.find(x => String(x.id) === b.dataset.timerToggle);
        if (t) { t.running = !t.running; drawTimers(); }
      });
    });
    timerTray.querySelectorAll('[data-timer-del]').forEach(b => {
      b.addEventListener('click', () => {
        S.state.timers = S.state.timers.filter(x => String(x.id) !== b.dataset.timerDel);
        drawTimers();
      });
    });
  }

  // =========================================================
  // BANDEAU COOKIES RGPD, COMPTE MEMBRE & CGU
  // =========================================================

  function showCookieBanner(showCustomize = false) {
    const cur = S.state.cookieConsent || { ads: false, analytics: false };
    cookieBanner.innerHTML = `
      <div class="cookie-head">
        <h3>Gestion des cookies &amp; confidentialité</h3>
        <button type="button" class="cookie-link-btn" id="cookieOpenLegalBtn">Lire les CGU &amp; Confidentialité</button>
      </div>
      <p class="cookie-text">
        Carnet de Table utilise le stockage local pour vos favoris, votre liste de courses et votre compte. Avec votre accord, nous pouvons activer des cookies de mesure d’audience et des espaces publicitaires pour financer le site.
      </p>
      ${showCustomize ? `
        <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;background:var(--paper);border:1px solid var(--line);border-radius:var(--radius-sm);font-size:13.5px;">
          <label style="display:flex;align-items:center;gap:8px;"><input type="checkbox" checked disabled> <strong>Cookies strictement nécessaires</strong> (favoris, courses, session — toujours actifs)</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="ckAnalytics" ${cur.analytics ? 'checked' : ''}> <strong>Mesure d’audience</strong> (pages consultées, recherche)</label>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;"><input type="checkbox" id="ckAds" ${cur.ads ? 'checked' : ''}> <strong>Publicités &amp; partenaires</strong> (affichage d’annonces)</label>
        </div>
      ` : ''}
      <div class="cookie-actions">
        <button type="button" class="btn btn-primary btn-sm" id="ckAcceptAll">Tout accepter</button>
        <button type="button" class="btn btn-ghost btn-sm" id="ckRefuseAll">Tout refuser</button>
        ${showCustomize
          ? `<button type="button" class="btn btn-ink btn-sm" id="ckSaveCustom">Enregistrer mes choix</button>`
          : `<button type="button" class="btn btn-ghost btn-sm" id="ckCustomize">Personnaliser</button>`
        }
      </div>
    `;
    cookieBanner.hidden = false;

    $('#cookieOpenLegalBtn').addEventListener('click', openLegalModal);
    $('#ckAcceptAll').addEventListener('click', () => {
      S.setCookieConsent({ status: 'accepted', ads: true, analytics: true });
      cookieBanner.hidden = true;
      render();
      showToast('Préférences enregistrées (cookies acceptés).');
    });
    $('#ckRefuseAll').addEventListener('click', () => {
      S.setCookieConsent({ status: 'refused', ads: false, analytics: false });
      cookieBanner.hidden = true;
      render();
      showToast('Préférences enregistrées (cookies non essentiels refusés).');
    });
    const cust = $('#ckCustomize');
    if (cust) cust.addEventListener('click', () => showCookieBanner(true));
    const save = $('#ckSaveCustom');
    if (save) save.addEventListener('click', () => {
      S.setCookieConsent({
        status: 'custom',
        ads: $('#ckAds').checked,
        analytics: $('#ckAnalytics').checked
      });
      cookieBanner.hidden = true;
      render();
      showToast('Vos choix de cookies sont enregistrés.');
    });
  }

  function openAuthModal(tab = 'register') {
    const user = S.state.currentUser;
    if (user) {
      authModalCard.innerHTML = `
        <div class="modal-card-head">
          <h2>Mon compte membre</h2>
          <button type="button" class="sheet-close" style="position:static;" id="closeAuthModal">${I.ui('close')}</button>
        </div>
        <div class="modal-card-body">
          <p style="margin-top:0;">Connecté en tant que <strong>${U.escapeHtml(user.name)}</strong> (${U.escapeHtml(user.email)}).</p>
          <p style="font-size:13.5px;color:var(--ink-soft);">
            Préférence alimentaire : <strong>${user.dietPref === 'all' ? 'Aucune restriction' : dietLabel(user.dietPref)}</strong><br>
            CGU acceptées le : ${new Date(user.acceptedCguAt).toLocaleDateString('fr-FR')}
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px;">
            <button type="button" class="btn btn-primary btn-sm" id="applyDietPrefBtn">Filtrer le site selon ma préférence</button>
            <button type="button" class="btn btn-ghost btn-sm" id="logoutBtn">Se déconnecter</button>
            <button type="button" class="btn btn-ghost btn-sm" id="deleteAccBtn" style="color:var(--wine);">Supprimer mon compte</button>
          </div>
        </div>
      `;
      authModal.hidden = false;
      document.body.style.overflow = 'hidden';
      $('#closeAuthModal').addEventListener('click', closeAuthModal);
      $('#applyDietPrefBtn').addEventListener('click', () => {
        S.state.diet = user.dietPref || 'all';
        S.state.activeSection = 'explorer';
        S.state.page = 1;
        closeAuthModal();
        render();
        showToast('Filtre appliqué depuis votre profil.');
      });
      $('#logoutBtn').addEventListener('click', () => {
        S.logoutAccount();
        updateAuthButton();
        closeAuthModal();
        showToast('Déconnecté.');
      });
      $('#deleteAccBtn').addEventListener('click', () => {
        S.deleteCurrentAccount();
        updateAuthButton();
        closeAuthModal();
        showToast('Compte supprimé.');
      });
      return;
    }

    authModalCard.innerHTML = `
      <div class="modal-card-head">
        <h2>Espace membre</h2>
        <button type="button" class="sheet-close" style="position:static;" id="closeAuthModal">${I.ui('close')}</button>
      </div>
      <div class="modal-card-body">
        <div class="auth-tabs">
          <button type="button" class="cat-chip ${tab === 'register' ? 'is-active' : ''}" id="tabRegBtn" style="--chip-accent:var(--ink);">Créer un compte</button>
          <button type="button" class="cat-chip ${tab === 'login' ? 'is-active' : ''}" id="tabLoginBtn" style="--chip-accent:var(--ink);">Se connecter</button>
        </div>
        ${tab === 'register' ? `
          <form id="authRegForm">
            <div class="form-grid">
              <div class="form-field">
                <label for="regName">Prénom ou pseudo *</label>
                <input type="text" id="regName" required placeholder="Ex : Camille">
              </div>
              <div class="form-field">
                <label for="regEmail">Adresse e-mail *</label>
                <input type="email" id="regEmail" required placeholder="camille@exemple.fr">
              </div>
              <div class="form-field">
                <label for="regPass">Mot de passe *</label>
                <input type="password" id="regPass" required minlength="4" placeholder="4 caractères min.">
              </div>
              <div class="form-field">
                <label for="regDiet">Préférence alimentaire</label>
                <select id="regDiet">
                  <option value="all">Tout manger</option>
                  <option value="vegetarien">Végétarien</option>
                  <option value="vegan">Vegan</option>
                  <option value="sans-gluten">Sans gluten</option>
                </select>
              </div>
              <div class="form-field full">
                <label style="display:flex;align-items:flex-start;gap:8px;font-weight:400;cursor:pointer;">
                  <input type="checkbox" id="regCgu" required style="margin-top:3px;">
                  <span>J’accepte les <button type="button" class="cookie-link-btn" id="regOpenCguBtn">Conditions Générales d’Utilisation (CGU)</button> et la collecte volontaire des informations de profil ci-dessus.</span>
                </label>
              </div>
            </div>
            <p id="authErr" style="color:var(--wine);font-size:13px;margin:10px 0 0;"></p>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
              <button type="submit" class="btn btn-primary">Créer mon compte</button>
            </div>
          </form>
        ` : `
          <form id="authLoginForm">
            <div class="form-grid">
              <div class="form-field full">
                <label for="logEmail">Adresse e-mail *</label>
                <input type="email" id="logEmail" required placeholder="camille@exemple.fr">
              </div>
              <div class="form-field full">
                <label for="logPass">Mot de passe *</label>
                <input type="password" id="logPass" required>
              </div>
            </div>
            <p id="authErr" style="color:var(--wine);font-size:13px;margin:10px 0 0;"></p>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
              <button type="submit" class="btn btn-primary">Connexion</button>
            </div>
          </form>
        `}
      </div>
    `;
    authModal.hidden = false;
    document.body.style.overflow = 'hidden';

    $('#closeAuthModal').addEventListener('click', closeAuthModal);
    $('#tabRegBtn').addEventListener('click', () => openAuthModal('register'));
    $('#tabLoginBtn').addEventListener('click', () => openAuthModal('login'));

    const cguLink = $('#regOpenCguBtn');
    if (cguLink) cguLink.addEventListener('click', () => { closeAuthModal(); openLegalModal(); });

    const regForm = $('#authRegForm');
    if (regForm) {
      regForm.addEventListener('submit', e => {
        e.preventDefault();
        const res = S.registerAccount({
          name: $('#regName').value,
          email: $('#regEmail').value,
          password: $('#regPass').value,
          dietPref: $('#regDiet').value
        });
        if (!res.ok) {
          $('#authErr').textContent = res.error;
          return;
        }
        updateAuthButton();
        closeAuthModal();
        showToast(`Bienvenue ${res.user.name} !`);
      });
    }

    const logForm = $('#authLoginForm');
    if (logForm) {
      logForm.addEventListener('submit', e => {
        e.preventDefault();
        const res = S.loginAccount($('#logEmail').value, $('#logPass').value);
        if (!res.ok) {
          $('#authErr').textContent = res.error;
          return;
        }
        updateAuthButton();
        closeAuthModal();
        showToast(`Ravi de vous revoir, ${res.user.name} !`);
      });
    }
  }

  function closeAuthModal() {
    authModal.hidden = true;
    document.body.style.overflow = '';
  }

  function openLegalModal() {
    legalModalCard.innerHTML = `
      <div class="modal-card-head">
        <h2>CGU, Mentions légales &amp; Confidentialité</h2>
        <button type="button" class="sheet-close" style="position:static;" id="closeLegalModal">${I.ui('close')}</button>
      </div>
      <div class="modal-card-body legal-prose">
        <h3>1. Éditeur &amp; Hébergement</h3>
        <p><strong>Carnet de Table</strong> est un répertoire culinaire indépendant de 20 000 fiches, hébergé sur <strong>GitHub Pages</strong> (GitHub, Inc.).</p>

        <h3>2. Conditions Générales d’Utilisation (CGU)</h3>
        <p>L’accès aux recettes est gratuit. En créant un compte membre, l’utilisateur accepte de fournir volontairement un prénom/pseudo, une adresse e-mail et ses préférences alimentaires pour personnaliser son expérience.</p>

        <h3>3. Données collectées &amp; Finalités</h3>
        <ul>
          <li><strong>Données fournies par l’utilisateur :</strong> prénom/pseudo, e-mail, préférence alimentaire, recettes personnelles, notes et favoris.</li>
          <li><strong>Cookies techniques (sans consentement) :</strong> mémorisation de la session, des favoris et de la liste de courses.</li>
          <li><strong>Cookies optionnels (avec consentement) :</strong> mesure d’audience et affichage d’espaces publicitaires partenaires pour financer le site.</li>
        </ul>

        <h3>4. Vos droits (RGPD)</h3>
        <p>Conformément au RGPD, vous pouvez modifier vos préférences de cookies à tout moment ou supprimer intégralement votre compte et vos données depuis l’espace <em>Compte</em>.</p>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:18px;">
          <button type="button" class="btn btn-primary btn-sm" id="legalCookiesBtn">Gérer mes cookies</button>
          <button type="button" class="btn btn-ghost btn-sm" id="legalCloseBtn">Fermer</button>
        </div>
      </div>
    `;
    legalModal.hidden = false;
    document.body.style.overflow = 'hidden';
    $('#closeLegalModal').addEventListener('click', closeLegalModal);
    $('#legalCloseBtn').addEventListener('click', closeLegalModal);
    $('#legalCookiesBtn').addEventListener('click', () => {
      closeLegalModal();
      showCookieBanner(true);
    });
  }

  function closeLegalModal() {
    legalModal.hidden = true;
    document.body.style.overflow = '';
  }

  function openInstallModal() {
    const canPwa = Boolean(deferredInstallPrompt);
    installModalCard.innerHTML = `
      <div class="modal-card-head">
        <h2>Installer Carnet de Table sur votre téléphone</h2>
        <button type="button" class="sheet-close" style="position:static;" id="closeInstallModal">${I.ui('close')}</button>
      </div>
      <div class="modal-card-body">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;padding:12px 14px;background:var(--paper);border:1px solid var(--line);border-radius:var(--radius-md);">
          <img src="images/app-icon.png" alt="Icône Carnet de Table" style="width:54px;height:54px;border-radius:12px;flex-shrink:0;">
          <div>
            <strong style="font-family:var(--font-serif);font-size:18px;">Carnet de Table</strong>
            <div style="font-size:13px;color:var(--ink-soft);">20 000 recettes + 50 outils · Fonctionne en plein écran sur Android &amp; iPhone</div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="padding:14px 16px;border:1px solid var(--line-strong);border-radius:var(--radius-md);background:var(--card);">
            <strong style="display:block;margin-bottom:4px;color:var(--accent);">Option 1 · Application Android (.apk)</strong>
            <p style="margin:0 0 10px;font-size:13.5px;color:var(--ink-soft);">Téléchargez directement le fichier d’installation Android signé (<code>carnet-de-table.apk</code>).</p>
            <a href="downloads/carnet-de-table.apk" download="Carnet-de-Table.apk" class="btn btn-primary btn-sm" style="text-decoration:none;">
              ${I.ui('download')} Télécharger le .apk (Android)
            </a>
          </div>

          <div style="padding:14px 16px;border:1px solid var(--line);border-radius:var(--radius-md);background:var(--paper);">
            <strong style="display:block;margin-bottom:4px;">Option 2 · Installation directe Web App (Android &amp; Chrome)</strong>
            <p style="margin:0 0 10px;font-size:13.5px;color:var(--ink-soft);">Ajoute l’icône sur l’écran d’accueil sans passer par un store.</p>
            ${canPwa
              ? `<button type="button" class="btn btn-ink btn-sm" id="triggerPwaBtn">Installer maintenant (1 clic)</button>`
              : `<span style="font-size:12.5px;color:var(--ink-muted);">Dans Chrome / Edge : menu <strong>⋮</strong> → <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</span>`
            }
          </div>

          <div style="padding:14px 16px;border:1px solid var(--line);border-radius:var(--radius-md);background:var(--paper);">
            <strong style="display:block;margin-bottom:4px;">Option 3 · iPhone / iPad (Safari)</strong>
            <p style="margin:0;font-size:13.5px;color:var(--ink-soft);">Les iPhone n’acceptent pas les fichiers <code>.apk</code> : ouvrez le site dans <strong>Safari</strong>, touchez le bouton <strong>Partager</strong> (carré avec flèche ↑) puis <strong>Sur l’écran d’accueil</strong>.</p>
          </div>
        </div>
      </div>
    `;
    installModal.hidden = false;
    document.body.style.overflow = 'hidden';

    $('#closeInstallModal').addEventListener('click', closeInstallModal);
    const pwaBtn = $('#triggerPwaBtn');
    if (pwaBtn && deferredInstallPrompt) {
      pwaBtn.addEventListener('click', async () => {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          showToast('Application installée !');
          closeInstallModal();
        }
        deferredInstallPrompt = null;
      });
    }
  }

  function closeInstallModal() {
    installModal.hidden = true;
    document.body.style.overflow = '';
  }

  // =========================================================
  // SURPRISE & ÉVÉNEMENTS DÉLÉGUÉS
  // =========================================================

  function pickSurprise() {
    const all = S.getAllRecipes();
    const rec = all[Math.floor(Math.random() * all.length)];
    const line = M.surpriseLines[Math.floor(Math.random() * M.surpriseLines.length)];
    showToast(line);
    openRecipe(rec.id);
  }

  function bindGlobalEvents() {
    // Délégation centrale des clics
    document.addEventListener('click', e => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        S.state.activeSection = navBtn.dataset.nav;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const openRec = e.target.closest('[data-open-recipe]');
      if (openRec) {
        openRecipe(openRec.dataset.openRecipe);
        return;
      }

      const favBtn = e.target.closest('[data-toggle-fav]');
      if (favBtn) {
        const id = favBtn.dataset.toggleFav;
        const added = S.toggleFavorite(id);
        updateBadges();
        refreshHeartButtons(id, added);
        if (S.state.activeSection === 'notebook' && notebookTab === 'favorites') {
          renderNotebookView();
        } else {
          showToast(added ? 'Ajouté aux favoris.' : 'Retiré des favoris.');
        }
        return;
      }

      const catChip = e.target.closest('[data-cat]');
      if (catChip) {
        S.state.category = catChip.dataset.cat;
        S.state.page = 1;
        document.querySelectorAll('.cat-chip[data-cat]').forEach(c => {
          c.classList.toggle('is-active', c.dataset.cat === S.state.category);
        });
        renderResultsOnly();
        return;
      }

      const viewBtn = e.target.closest('[data-view]');
      if (viewBtn) {
        S.setViewMode(viewBtn.dataset.view);
        document.querySelectorAll('.view-btn').forEach(b => b.classList.toggle('is-active', b.dataset.view === S.state.viewMode));
        renderResultsOnly();
        return;
      }

      const pageBtn = e.target.closest('[data-page]');
      if (pageBtn && !pageBtn.disabled) {
        const p = parseInt(pageBtn.dataset.page, 10);
        if (p) {
          S.state.page = p;
          renderResultsOnly();
          const anchor = $('#catalogAnchor');
          if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });

    // Boutons header & footer
    $('#installAppBtn').addEventListener('click', openInstallModal);
    $('#openShoppingBtn').addEventListener('click', openShoppingDrawer);
    $('#openRefBtn').addEventListener('click', openRefModal);
    $('#openAuthBtn').addEventListener('click', () => openAuthModal('register'));
    $('#footerOpenRef').addEventListener('click', openRefModal);
    $('#footerOpenAdd').addEventListener('click', openAddRecipeModal);
    $('#footerSurprise').addEventListener('click', pickSurprise);
    $('#footerOpenShop').addEventListener('click', openShoppingDrawer);
    $('#footerOpenAuth').addEventListener('click', () => openAuthModal('register'));
    $('#footerOpenLegal').addEventListener('click', openLegalModal);
    $('#footerInstallApp').addEventListener('click', openInstallModal);
    $('#footerOpenCookies').addEventListener('click', () => showCookieBanner(true));

    // Fermer modales au clic fond
    recipeModal.addEventListener('click', e => { if (e.target === recipeModal) closeRecipeModal(); });
    shoppingDrawer.addEventListener('click', e => { if (e.target === shoppingDrawer) closeShoppingDrawer(); });
    refModal.addEventListener('click', e => { if (e.target === refModal) closeRefModal(); });
    addRecipeModal.addEventListener('click', e => { if (e.target === addRecipeModal) { addRecipeModal.hidden = true; document.body.style.overflow = ''; } });
    authModal.addEventListener('click', e => { if (e.target === authModal) closeAuthModal(); });
    legalModal.addEventListener('click', e => { if (e.target === legalModal) closeLegalModal(); });
    installModal.addEventListener('click', e => { if (e.target === installModal) closeInstallModal(); });

    // Raccourcis clavier utiles (/, Ctrl+K, Échap)
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (!recipeModal.hidden) closeRecipeModal();
        else if (!shoppingDrawer.hidden) closeShoppingDrawer();
        else if (!refModal.hidden) closeRefModal();
        else if (!addRecipeModal.hidden) { addRecipeModal.hidden = true; document.body.style.overflow = ''; }
        else if (!authModal.hidden) closeAuthModal();
        else if (!legalModal.hidden) closeLegalModal();
        else if (!installModal.hidden) closeInstallModal();
      }
      if ((e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        const inp = $('#heroSearchInput');
        if (inp) {
          e.preventDefault();
          inp.focus();
          inp.select();
        }
      }
    });
  }

  init();
})();
