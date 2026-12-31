// Hydrate CARNET_CLASSICS + CARNET_PACK with ultra-low RAM footprint for mobile (iOS & Android)
// Full ingredients/steps are expanded lazily on demand; pantry matching uses integer IDs on the 452-item dictionary.
(function () {
  const U = window.CarnetUtils;
  const classics = window.CARNET_CLASSICS || [];
  const pack = window.CARNET_PACK;

  const IGNORED_BASICS = new Set([
    'sel', 'poivre', 'sel fin', 'poivre noir', 'poivre blanc', 'eau',
    'eau froide', 'eau chaude', 'eau tiede', 'eau filtree',
    'huile d olive', 'huile d olive vierge', 'huile d olive fruite vert',
    'fleur de sel', 'glacons'
  ]);

  const all = [];
  let num = 1;

  for (const c of classics) {
    const rec = {
      ...c,
      num: num++,
      totalTime: (c.prepTime || 0) + (c.cookTime || 0),
      featuredScore: (c.image ? 200 : 0) + 120 + (c.featured ? 40 : 0) + (c.rating || 0) * 4,
      searchBlob: U.normalize([
        c.title, c.subtitle, c.category, c.cuisine, c.author,
        ...(c.dietary || []), ...(c.tags || []), ...c.ingredients.map(i => i.name)
      ].join(' ')),
      isClassic: true,
      _hydrated: true
    };
    all.push(rec);
  }

  let ingDict = [];
  let ingNorms = [];
  let ingIgnored = [];
  let packRecipes = [];
  let packStories = [];
  let packTips = [];
  let packPairings = [];

  if (pack && Array.isArray(pack.recipes)) {
    const {
      authors, categories, cuisines, difficulties, seasons,
      dietTags, stories, tips, pairings, ingredients, recipes
    } = pack;

    ingDict = ingredients;
    ingNorms = ingredients.map(entry => U.normalize(entry[0]));
    ingIgnored = ingNorms.map(n => IGNORED_BASICS.has(n));
    packRecipes = recipes;
    packStories = stories;
    packTips = tips;
    packPairings = pairings;

    const catNorms = categories.map(U.normalize);
    const cuiNorms = cuisines.map(U.normalize);
    const autNorms = authors.map(U.normalize);
    const dietNorms = dietTags.map(U.normalize);

    // Pre-build reusable season & diet arrays by bitmask to avoid allocating 20,000 duplicate arrays
    const seasonCache = new Map();
    const dietCache = new Map();
    const dietBlobCache = new Map();

    function getSeasons(mask) {
      let arr = seasonCache.get(mask);
      if (!arr) {
        arr = [];
        for (let b = 0; b < seasons.length; b++) {
          if (mask & (1 << b)) arr.push(seasons[b]);
        }
        seasonCache.set(mask, arr);
      }
      return arr;
    }

    function getDiet(mask) {
      let arr = dietCache.get(mask);
      if (!arr) {
        arr = [];
        const norms = [];
        for (let b = 0; b < dietTags.length; b++) {
          if (mask & (1 << b)) {
            arr.push(dietTags[b]);
            norms.push(dietNorms[b]);
          }
        }
        dietCache.set(mask, arr);
        dietBlobCache.set(mask, norms.join(' '));
      }
      return arr;
    }

    const festiveTags = ['noel', 'fetes', 'reveillon'];
    const emptyTags = [];

    for (let i = 0; i < recipes.length; i++) {
      const t = recipes[i];
      const isFeatured = (t[16] & 1) !== 0;
      const isFestive = (t[16] & 2) !== 0;
      const ratingVal = t[14] / 10;
      const rawIngs = t[20];
      let ingBlob = '';
      for (let j = 0; j < rawIngs.length; j++) {
        ingBlob += (j ? ' ' : '') + ingNorms[rawIngs[j][0]];
      }

      const recDiet = getDiet(t[13]);
      const recSeasons = getSeasons(t[12]);

      all.push({
        id: t[0],
        num: num++,
        title: t[1],
        subtitle: t[2],
        category: categories[t[3]],
        cuisine: cuisines[t[4]],
        author: authors[t[5]],
        prepTime: t[6],
        cookTime: t[7],
        restTime: t[8],
        totalTime: t[6] + t[7],
        servings: t[9],
        difficulty: difficulties[t[10]],
        budget: t[11],
        season: recSeasons,
        dietary: recDiet,
        tags: isFestive ? festiveTags : emptyTags,
        rating: ratingVal,
        featuredScore: (isFeatured ? 40 : 0) + ratingVal * 4,
        image: null,
        featured: isFeatured,
        isFestive: isFestive,
        searchBlob: U.normalize(t[1] + ' ' + t[2]) + ' ' + catNorms[t[3]] + ' ' + cuiNorms[t[4]] + ' ' + autNorms[t[5]] + ' ' + (dietBlobCache.get(t[13]) || '') + (isFestive ? ' noel fetes reveillon' : '') + ' ' + ingBlob,
        isClassic: false,
        _packIdx: i,
        _hydrated: false
      });
    }
  }

  function hydrateRecipe(rec) {
    if (!rec || rec._hydrated) return rec;
    const t = packRecipes[rec._packIdx];
    if (!t) return rec;
    const rawIngs = t[20];
    const expanded = new Array(rawIngs.length);
    for (let j = 0; j < rawIngs.length; j++) {
      const tuple = rawIngs[j];
      const dictEntry = ingDict[tuple[0]];
      expanded[j] = {
        qty: tuple[1],
        unit: tuple.length > 2 ? tuple[2] : dictEntry[1],
        name: dictEntry[0],
        aisle: dictEntry[2]
      };
    }
    rec.ingredients = expanded;
    rec.steps = t[21];
    rec.story = packStories[t[17]];
    rec.tip = packTips[t[18]];
    rec.pairing = packPairings[t[19]];
    rec._hydrated = true;
    return rec;
  }

  function getDictionaryInfo() {
    return { ingDict, ingNorms, ingIgnored, packRecipes };
  }

  window.CARNET_RECIPES = all;
  window.CARNET_COUNT = all.length;
  window.CarnetHydrate = { hydrateRecipe, getDictionaryInfo };
  window.CARNET_PACK = null;
  window.CARNET_CLASSICS = null;
})();
