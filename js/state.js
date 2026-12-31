window.CarnetState = (function () {
  const U = window.CarnetUtils;
  const KEYS = {
    favorites: 'carnet_favorites_v2',
    shopping: 'carnet_shopping_v2',
    mealPlan: 'carnet_mealplan_v2',
    notes: 'carnet_notes_v2',
    customRecipes: 'carnet_custom_recipes_v2',
    viewMode: 'carnet_viewmode_v2',
    cookieConsent: 'carnet_cookies_v2',
    currentUser: 'carnet_user_v2',
    accounts: 'carnet_accounts_v2',
    recent: 'carnet_recent_v2'
  };

  const state = {
    activeSection: 'explorer', // explorer | categories | pantry | planner | notebook
    viewMode: U.safeGet(KEYS.viewMode, 'grid'), // grid | index
    search: '',
    category: 'all',
    cuisineFilter: 'all',
    timeFilter: 'all', // all | quick | medium | slow
    difficulty: 'all',
    budget: 'all',
    diet: 'all', // all | vegetarien | vegan | sans-gluten
    season: 'all',
    onlyPhotos: false,
    onlyFavorites: false,
    onlyFestive: false,
    sortBy: 'featured', // featured | fast | alpha | num | custom
    page: 1,

    favorites: U.safeGet(KEYS.favorites, []),
    shoppingList: U.safeGet(KEYS.shopping, []),
    mealPlan: U.safeGet(KEYS.mealPlan, {}),
    notes: U.safeGet(KEYS.notes, {}),
    customRecipes: U.safeGet(KEYS.customRecipes, []),
    cookieConsent: U.safeGet(KEYS.cookieConsent, null), // { status, ads, analytics, updatedAt }
    currentUser: U.safeGet(KEYS.currentUser, null),     // { name, email, dietPref, acceptedCguAt }
    accounts: U.safeGet(KEYS.accounts, {}),
    recent: U.safeGet(KEYS.recent, []),

    pantrySelected: ['œufs', 'tomates', 'ail'],
    pantryLimit: 24,
    activeRecipeId: null,
    activeServings: 4,
    checkedIngredients: {},
    checkedSteps: {},

    timers: [] // { id, label, remaining, total, running, done }
  };

  // Cache combined list to avoid re-allocating 5000 objects on every filter tick
  let combinedCache = null;
  let recipeByIdCache = null;

  function invalidateCache() {
    combinedCache = null;
    recipeByIdCache = null;
  }

  function getAllRecipes() {
    if (combinedCache) return combinedCache;
    const builtIn = window.CARNET_RECIPES || [];
    const custom = (state.customRecipes || []).map((r, i) => ({
      ...r,
      num: builtIn.length + i + 1,
      totalTime: (r.prepTime || 0) + (r.cookTime || 0),
      searchBlob: U.normalize([
        r.title, r.subtitle, r.category, r.cuisine, r.author,
        ...(r.dietary || []), ...r.ingredients.map(ig => ig.name)
      ].join(' ')),
      pantryTokens: r.ingredients.map(ig => ({ raw: ig.name, norm: U.normalize(ig.name) })),
      isCustom: true
    }));
    combinedCache = custom.length ? custom.concat(builtIn) : builtIn;
    recipeByIdCache = new Map();
    for (let i = 0; i < combinedCache.length; i++) {
      recipeByIdCache.set(combinedCache[i].id, combinedCache[i]);
    }
    return combinedCache;
  }

  function findRecipe(id) {
    if (!recipeByIdCache) getAllRecipes();
    const rec = recipeByIdCache.get(id) || null;
    if (rec && window.CarnetHydrate) window.CarnetHydrate.hydrateRecipe(rec);
    return rec;
  }

  function isFavorite(id) {
    return state.favorites.includes(id);
  }

  function toggleFavorite(id) {
    const idx = state.favorites.indexOf(id);
    if (idx === -1) state.favorites.push(id);
    else state.favorites.splice(idx, 1);
    U.safeSet(KEYS.favorites, state.favorites);
    return idx === -1;
  }

  function setNote(recipeId, text) {
    const cleaned = (text || '').trim();
    if (cleaned) state.notes[recipeId] = cleaned;
    else delete state.notes[recipeId];
    U.safeSet(KEYS.notes, state.notes);
  }

  function getNote(recipeId) {
    return state.notes[recipeId] || '';
  }

  function addRecipeToShoppingList(recipe, servings) {
    if (window.CarnetHydrate) window.CarnetHydrate.hydrateRecipe(recipe);
    const scale = servings / (recipe.servings || 4);
    let added = 0;
    const ignored = new Set(['sel', 'poivre', 'eau', 'sel fin', 'poivre noir', 'eau froide', 'eau chaude', 'eau tiede', 'eau filtree']);
    for (const ing of recipe.ingredients) {
      const nameNorm = U.normalize(ing.name);
      if (ignored.has(nameNorm)) continue;
      const line = U.formatIngredientLine(ing, scale);
      const id = `${recipe.id}__${nameNorm}`;
      const existing = state.shoppingList.find(item => item.id === id);
      if (existing) {
        existing.qtyText = line;
        existing.checked = false;
      } else {
        state.shoppingList.push({
          id,
          name: ing.name,
          qtyText: line,
          aisle: ing.aisle || 'Épicerie',
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          checked: false
        });
        added++;
      }
    }
    U.safeSet(KEYS.shopping, state.shoppingList);
    return added;
  }

  function addCustomShoppingItem(text, aisle) {
    const clean = (text || '').trim();
    if (!clean) return;
    state.shoppingList.unshift({
      id: `custom__${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: clean,
      qtyText: clean,
      aisle: aisle || 'Épicerie',
      recipeId: null,
      recipeTitle: 'Ajout perso',
      checked: false
    });
    U.safeSet(KEYS.shopping, state.shoppingList);
  }

  function toggleShoppingItem(id) {
    const item = state.shoppingList.find(i => i.id === id);
    if (item) {
      item.checked = !item.checked;
      U.safeSet(KEYS.shopping, state.shoppingList);
    }
  }

  function removeShoppingItem(id) {
    state.shoppingList = state.shoppingList.filter(i => i.id !== id);
    U.safeSet(KEYS.shopping, state.shoppingList);
  }

  function clearShoppingList(onlyChecked) {
    if (onlyChecked) state.shoppingList = state.shoppingList.filter(i => !i.checked);
    else state.shoppingList = [];
    U.safeSet(KEYS.shopping, state.shoppingList);
  }

  function setMeal(day, slot, recipeId) {
    const key = `${day}-${slot}`;
    if (!recipeId) delete state.mealPlan[key];
    else state.mealPlan[key] = recipeId;
    U.safeSet(KEYS.mealPlan, state.mealPlan);
  }

  function clearMealPlan() {
    state.mealPlan = {};
    U.safeSet(KEYS.mealPlan, state.mealPlan);
  }

  function addCustomRecipe(recipe) {
    state.customRecipes.unshift(recipe);
    U.safeSet(KEYS.customRecipes, state.customRecipes);
    invalidateCache();
  }

  function deleteCustomRecipe(id) {
    state.customRecipes = state.customRecipes.filter(r => r.id !== id);
    state.favorites = state.favorites.filter(fid => fid !== id);
    U.safeSet(KEYS.customRecipes, state.customRecipes);
    U.safeSet(KEYS.favorites, state.favorites);
    invalidateCache();
  }

  function setViewMode(mode) {
    state.viewMode = mode;
    state.page = 1;
    U.safeSet(KEYS.viewMode, mode);
  }

  function resetFilters() {
    state.search = '';
    state.category = 'all';
    state.cuisineFilter = 'all';
    state.timeFilter = 'all';
    state.difficulty = 'all';
    state.budget = 'all';
    state.diet = 'all';
    state.season = 'all';
    state.onlyPhotos = false;
    state.onlyFavorites = false;
    state.onlyFestive = false;
    state.sortBy = 'featured';
    state.page = 1;
  }

  function getFilteredRecipes() {
    const q = U.normalize(state.search);
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    const hasDiet = state.diet !== 'all';
    const normDiet = hasDiet ? U.normalize(state.diet) : '';
    const hasDiff = state.difficulty !== 'all';
    const normDiff = hasDiff ? U.normalize(state.difficulty) : '';
    const favSet = state.onlyFavorites ? new Set(state.favorites) : null;

    const all = getAllRecipes();
    const out = [];

    for (let i = 0; i < all.length; i++) {
      const r = all[i];
      if (state.category !== 'all' && r.category !== state.category) continue;
      if (state.cuisineFilter !== 'all' && r.cuisine !== state.cuisineFilter) continue;
      if (favSet && !favSet.has(r.id)) continue;
      if (state.onlyPhotos && !r.image) continue;
      if (state.onlyFestive && !r.isFestive) continue;

      const total = r.totalTime;
      if (state.timeFilter === 'quick' && total > 25) continue;
      if (state.timeFilter === 'medium' && (total <= 25 || total > 55)) continue;
      if (state.timeFilter === 'slow' && total <= 55) continue;

      if (hasDiff && U.normalize(r.difficulty) !== normDiff) continue;
      if (state.budget !== 'all' && String(r.budget) !== String(state.budget)) continue;
      if (hasDiet && !(r.dietary || []).includes(normDiet)) continue;

      if (state.season !== 'all') {
        const seasons = r.season || [];
        if (!seasons.includes(state.season) && !seasons.includes('toutes')) continue;
      }

      if (terms.length > 0) {
        const blob = r.searchBlob;
        let ok = true;
        for (let t = 0; t < terms.length; t++) {
          if (blob.indexOf(terms[t]) === -1) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
      }

      out.push(r);
    }

    if (state.sortBy === 'fast') {
      out.sort((a, b) => a.totalTime - b.totalTime || a.num - b.num);
    } else if (state.sortBy === 'alpha') {
      out.sort((a, b) => a.title.localeCompare(b.title, 'fr'));
    } else if (state.sortBy === 'num') {
      out.sort((a, b) => a.num - b.num);
    } else if (state.sortBy === 'custom') {
      out.sort((a, b) => (b.isCustom ? 1 : 0) - (a.isCustom ? 1 : 0) || a.num - b.num);
    } else {
      out.sort((a, b) => {
        const as = (a.isCustom ? 400 : 0) + (a.featuredScore || 0);
        const bs = (b.isCustom ? 400 : 0) + (b.featuredScore || 0);
        if (bs !== as) return bs - as;
        return a.num - b.num;
      });
    }

    return out;
  }

  function matchPantry(selected) {
    if (!selected.length) return [];
    const normSel = selected.map(U.normalize).filter(Boolean);
    if (!normSel.length) return [];

    const dictInfo = window.CarnetHydrate ? window.CarnetHydrate.getDictionaryInfo() : null;
    const ingDict = dictInfo ? dictInfo.ingDict : [];
    const ingNorms = dictInfo ? dictInfo.ingNorms : [];
    const ingIgnored = dictInfo ? dictInfo.ingIgnored : [];
    const packRecipes = dictInfo ? dictInfo.packRecipes : [];

    // Pre-compute boolean match table on the 452-item dictionary once
    const dictHit = new Uint8Array(ingNorms.length);
    for (let d = 0; d < ingNorms.length; d++) {
      if (ingIgnored[d]) continue;
      const nm = ingNorms[d];
      for (let k = 0; k < normSel.length; k++) {
        const p = normSel[k];
        if (nm.indexOf(p) !== -1 || p.indexOf(nm) !== -1) {
          dictHit[d] = 1;
          break;
        }
      }
    }

    const ignored = new Set(['sel', 'poivre', 'sel fin', 'poivre noir', 'eau', 'huile d olive', 'fleur de sel']);
    const all = getAllRecipes();
    const hits = [];

    for (let i = 0; i < all.length; i++) {
      const r = all[i];
      if (r._packIdx !== undefined && packRecipes[r._packIdx]) {
        const rawIngs = packRecipes[r._packIdx][20];
        let matchedCount = 0;
        let totalCount = 0;
        const matched = [];
        const missing = [];
        for (let j = 0; j < rawIngs.length; j++) {
          const idx = rawIngs[j][0];
          if (ingIgnored[idx]) continue;
          totalCount++;
          if (dictHit[idx]) {
            matchedCount++;
            matched.push(ingDict[idx][0]);
          } else if (missing.length < 5) {
            missing.push(ingDict[idx][0]);
          }
        }
        if (matchedCount > 0 && totalCount > 0) {
          hits.push({ recipe: r, matched, missing, ratio: matchedCount / totalCount });
        }
      } else if (r.ingredients) {
        let matchedCount = 0;
        let totalCount = 0;
        const matched = [];
        const missing = [];
        for (let j = 0; j < r.ingredients.length; j++) {
          const nm = U.normalize(r.ingredients[j].name);
          if (!nm || ignored.has(nm)) continue;
          totalCount++;
          if (normSel.some(p => nm.indexOf(p) !== -1 || p.indexOf(nm) !== -1)) {
            matchedCount++;
            matched.push(r.ingredients[j].name);
          } else if (missing.length < 5) {
            missing.push(r.ingredients[j].name);
          }
        }
        if (matchedCount > 0 && totalCount > 0) {
          hits.push({ recipe: r, matched, missing, ratio: matchedCount / totalCount });
        }
      }
    }
    hits.sort((a, b) => b.ratio - a.ratio || b.matched.length - a.matched.length || a.missing.length - b.missing.length);
    return hits;
  }

  function getCategoryCounts() {
    const counts = {};
    const all = getAllRecipes();
    for (let i = 0; i < all.length; i++) {
      const c = all[i].category;
      counts[c] = (counts[c] || 0) + 1;
    }
    return counts;
  }

  function setCookieConsent(consent) {
    state.cookieConsent = {
      status: consent.status,
      ads: Boolean(consent.ads),
      analytics: Boolean(consent.analytics),
      updatedAt: new Date().toISOString()
    };
    U.safeSet(KEYS.cookieConsent, state.cookieConsent);
  }

  function registerAccount({ name, email, password, dietPref }) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (name || '').trim();
    if (!cleanEmail || !cleanName || !password) return { ok: false, error: 'Tous les champs obligatoires doivent être remplis.' };
    if (state.accounts[cleanEmail]) return { ok: false, error: 'Un compte existe déjà avec cette adresse e-mail.' };
    const profile = {
      name: cleanName,
      email: cleanEmail,
      dietPref: dietPref || 'all',
      acceptedCguAt: new Date().toISOString()
    };
    state.accounts[cleanEmail] = { ...profile, password };
    state.currentUser = profile;
    U.safeSet(KEYS.accounts, state.accounts);
    U.safeSet(KEYS.currentUser, state.currentUser);
    return { ok: true, user: profile };
  }

  function loginAccount(email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const acc = state.accounts[cleanEmail];
    if (!acc || acc.password !== password) {
      return { ok: false, error: 'E-mail ou mot de passe incorrect.' };
    }
    const profile = {
      name: acc.name,
      email: acc.email,
      dietPref: acc.dietPref || 'all',
      acceptedCguAt: acc.acceptedCguAt
    };
    state.currentUser = profile;
    U.safeSet(KEYS.currentUser, state.currentUser);
    return { ok: true, user: profile };
  }

  function logoutAccount() {
    state.currentUser = null;
    U.safeSet(KEYS.currentUser, null);
  }

  function addRecent(recipeId) {
    if (!recipeId) return;
    state.recent = [recipeId].concat(state.recent.filter(id => id !== recipeId)).slice(0, 12);
    U.safeSet(KEYS.recent, state.recent);
  }

  function getCuisinesList() {
    const set = new Set();
    const all = getAllRecipes();
    for (let i = 0; i < all.length; i++) {
      if (all[i].cuisine) set.add(all[i].cuisine);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
  }

  function deleteCurrentAccount() {
    if (!state.currentUser) return;
    delete state.accounts[state.currentUser.email];
    state.currentUser = null;
    U.safeSet(KEYS.accounts, state.accounts);
    U.safeSet(KEYS.currentUser, null);
  }

  return {
    state,
    getAllRecipes,
    findRecipe,
    isFavorite,
    toggleFavorite,
    setNote,
    getNote,
    addRecipeToShoppingList,
    addCustomShoppingItem,
    toggleShoppingItem,
    removeShoppingItem,
    clearShoppingList,
    setMeal,
    clearMealPlan,
    addCustomRecipe,
    deleteCustomRecipe,
    setViewMode,
    resetFilters,
    getFilteredRecipes,
    matchPantry,
    getCategoryCounts,
    invalidateCache,
    setCookieConsent,
    registerAccount,
    loginAccount,
    logoutAccount,
    deleteCurrentAccount,
    addRecent,
    getCuisinesList
  };
})();
