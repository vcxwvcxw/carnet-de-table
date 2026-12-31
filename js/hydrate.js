// Hydrate CARNET_CLASSICS + CARNET_PACK (compact tuple dataset) into 5 000 full recipe objects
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

  function buildSearchIndex(r) {
    return U.normalize([
      r.title,
      r.subtitle,
      r.category,
      r.cuisine,
      r.author,
      ...(r.dietary || []),
      ...(r.tags || []),
      ...r.ingredients.map(i => i.name)
    ].join(' '));
  }

  function buildPantryTokens(r) {
    const out = [];
    for (const ing of r.ingredients) {
      const n = U.normalize(ing.name);
      if (!n || IGNORED_BASICS.has(n)) continue;
      out.push({ raw: ing.name, norm: n });
    }
    return out;
  }

  const all = [];
  let num = 1;

  for (const c of classics) {
    const rec = {
      ...c,
      num: num++,
      totalTime: (c.prepTime || 0) + (c.cookTime || 0),
      featuredScore: (c.image ? 200 : 0) + 120 + (c.featured ? 40 : 0) + (c.rating || 0) * 4,
      searchBlob: '',
      pantryTokens: [],
      isClassic: true
    };
    rec.searchBlob = buildSearchIndex(rec);
    rec.pantryTokens = buildPantryTokens(rec);
    all.push(rec);
  }

  if (pack && Array.isArray(pack.recipes)) {
    const {
      authors, categories, cuisines, difficulties, seasons,
      dietTags, stories, tips, pairings, ingredients: ingDict, recipes
    } = pack;

    // Pre-normalize dictionary & lookup tables once (fast hydration for 20 000+ recipes)
    const ingNorms = ingDict.map(entry => U.normalize(entry[0]));
    const catNorms = categories.map(U.normalize);
    const cuiNorms = cuisines.map(U.normalize);
    const autNorms = authors.map(U.normalize);
    const dietNorms = dietTags.map(U.normalize);

    for (let i = 0; i < recipes.length; i++) {
      const t = recipes[i];
      const catId = categories[t[3]];
      const sMask = t[12];
      const recSeasons = [];
      for (let b = 0; b < seasons.length; b++) {
        if (sMask & (1 << b)) recSeasons.push(seasons[b]);
      }
      const dMask = t[13];
      const recDiet = [];
      const recDietNorms = [];
      for (let b = 0; b < dietTags.length; b++) {
        if (dMask & (1 << b)) {
          recDiet.push(dietTags[b]);
          recDietNorms.push(dietNorms[b]);
        }
      }

      const rawIngs = t[20];
      const expandedIngs = new Array(rawIngs.length);
      const pantryTokens = [];
      const ingNameParts = [];

      for (let j = 0; j < rawIngs.length; j++) {
        const tuple = rawIngs[j];
        const dictEntry = ingDict[tuple[0]];
        const name = dictEntry[0];
        expandedIngs[j] = {
          qty: tuple[1],
          unit: tuple.length > 2 ? tuple[2] : dictEntry[1],
          name: name,
          aisle: dictEntry[2]
        };
        ingNameParts.push(ingNorms[tuple[0]]);
        if (!IGNORED_BASICS.has(ingNorms[tuple[0]])) {
          pantryTokens.push({ raw: name, norm: ingNorms[tuple[0]] });
        }
      }

      const cuisine = cuisines[t[4]];
      const author = authors[t[5]];
      const title = t[1];
      const subtitle = t[2];
      const prep = t[6];
      const cook = t[7];
      const isFeatured = (t[16] & 1) !== 0;
      const isFestive = (t[16] & 2) !== 0;
      const recTags = isFestive ? ['noel', 'fetes', 'reveillon'] : [];
      const ratingVal = t[14] / 10;

      const rec = {
        id: t[0],
        num: num++,
        title: title,
        subtitle: subtitle,
        category: catId,
        cuisine: cuisine,
        author: author,
        prepTime: prep,
        cookTime: cook,
        restTime: t[8],
        totalTime: prep + cook,
        servings: t[9],
        difficulty: difficulties[t[10]],
        budget: t[11],
        season: recSeasons,
        dietary: recDiet,
        tags: recTags,
        rating: ratingVal,
        featuredScore: (isFeatured ? 40 : 0) + ratingVal * 4,
        image: null,
        featured: isFeatured,
        isFestive: isFestive,
        story: stories[t[17]],
        tip: tips[t[18]],
        pairing: pairings[t[19]],
        ingredients: expandedIngs,
        steps: t[21],
        searchBlob: U.normalize(title + ' ' + subtitle) + ' ' + catNorms[t[3]] + ' ' + cuiNorms[t[4]] + ' ' + autNorms[t[5]] + ' ' + recDietNorms.join(' ') + (isFestive ? ' noel fetes reveillon' : '') + ' ' + ingNameParts.join(' '),
        pantryTokens: pantryTokens,
        isClassic: false
      };
      all.push(rec);
    }
  }

  window.CARNET_RECIPES = all;
  window.CARNET_COUNT = all.length;

  // Release raw compact arrays to keep memory light
  window.CARNET_PACK = null;
  window.CARNET_CLASSICS = null;
})();
