window.CARNET_META = {
  brand: 'Carnet de Table',
  tagline: 'Vingt mille recettes de maison et de fête, rangées par envie, saison et fond de placard.',
  edition: 'Cahier de cuisine indépendant · Grand répertoire de 20 000 fiches',
  credits: 'Rassemblé à Lyon, Nantes, Lille & Marseille par Claire, Thomas, Nadia, Samir, Julien, Camille et Mamie Odette.',
  maxPhotos: 6,

  categories: [
    {
      id: 'entrees',
      name: 'Entrées & Apéros',
      shortName: 'Entrées',
      description: 'Tartinades, verrines, bouchées chaudes et petites assiettes à poser au centre.',
      accent: '#B45536',
      tint: '#F8EDE7',
      icon: 'olive',
      image: 'images/entrees-apero.jpg'
    },
    {
      id: 'soupes',
      name: 'Soupes & Veloutés',
      shortName: 'Soupes',
      description: 'Bouillons clairs, veloutés d’hiver et soupes froides pour les soirs doux.',
      accent: '#BA7224',
      tint: '#FBF2E3',
      icon: 'bowl',
      image: null
    },
    {
      id: 'mijotes',
      name: 'Plats mijotés',
      shortName: 'Mijotés',
      description: 'Cocottes du dimanche, daubes, currys et tajines encore meilleurs le lendemain.',
      accent: '#7A323B',
      tint: '#F5E9EC',
      icon: 'cocotte',
      image: 'images/mijotes-blanquette.jpg'
    },
    {
      id: 'pates',
      name: 'Pâtes & Risottos',
      shortName: 'Pâtes',
      description: 'Sauces soyeuses, risottos patients, gnocchis poêlés et gratins du soir.',
      accent: '#AE8026',
      tint: '#FAF3E3',
      icon: 'pasta',
      image: null
    },
    {
      id: 'viandes',
      name: 'Viandes & Rôtis',
      shortName: 'Viandes',
      description: 'Volailles dorées, belles pièces au four et poêlées généreuses à saucer.',
      accent: '#8A3F2B',
      tint: '#F6EAE5',
      icon: 'skillet',
      image: 'images/viandes-poulet-roti.jpg'
    },
    {
      id: 'poissons',
      name: 'Poissons & Mer',
      shortName: 'Poissons',
      description: 'Filets nacrés, papillotes parfumées, fruits de mer et cuissons au citron.',
      accent: '#37616B',
      tint: '#E9F0F2',
      icon: 'fish',
      image: 'images/poissons-cabillaud.jpg'
    },
    {
      id: 'legumes',
      name: 'Légumes & Végétarien',
      shortName: 'Végétarien',
      description: 'Rôtis de saison, galettes dorées, légumineuses et gratins gourmands.',
      accent: '#49633B',
      tint: '#ECF2E7',
      icon: 'leaf',
      image: 'images/legumes-rotis.jpg'
    },
    {
      id: 'salades',
      name: 'Salades & Bowls',
      shortName: 'Salades',
      description: 'Assiettes croquantes, bowls complets et vinaigrettes qui réveillent.',
      accent: '#59713D',
      tint: '#EFF3E8',
      icon: 'tomato',
      image: null
    },
    {
      id: 'tartes',
      name: 'Tartes & Quiches',
      shortName: 'Tartes',
      description: 'Quiches fondantes, tartes fines, cakes salés et galettes rustiques.',
      accent: '#A67328',
      tint: '#F9F1E2',
      icon: 'pie',
      image: null
    },
    {
      id: 'boulangerie',
      name: 'Pains & Brioches',
      shortName: 'Boulangerie',
      description: 'Pains de campagne, focaccias moelleuses, brioches filantes et chaussons.',
      accent: '#94653A',
      tint: '#F6EFE6',
      icon: 'bread',
      image: null
    },
    {
      id: 'desserts',
      name: 'Desserts & Gâteaux',
      shortName: 'Desserts',
      description: 'Tartes de famille, moelleux, mousses, crèmes et biscuits du goûter.',
      accent: '#9B3F4A',
      tint: '#F8ECEE',
      icon: 'cake',
      image: 'images/desserts-moelleux.jpg'
    },
    {
      id: 'petits-dej',
      name: 'Petits-déj & Boissons',
      shortName: 'Matin & Soif',
      description: 'Tartines chaudes, granolas, smoothies, infusions et sirops maison.',
      accent: '#765337',
      tint: '#F4EDE6',
      icon: 'cup',
      image: null
    }
  ],

  aisles: [
    'Primeur',
    'Crèmerie',
    'Boucherie & Volaille',
    'Poissonnerie',
    'Épicerie',
    'Boulangerie',
    'Cave & Boissons'
  ],

  seasons: [
    { id: 'printemps', label: 'Printemps' },
    { id: 'ete', label: 'Été' },
    { id: 'automne', label: 'Automne' },
    { id: 'hiver', label: 'Hiver' },
    { id: 'toutes', label: 'Toute saison' }
  ],

  pantryQuickPick: [
    'œufs', 'pommes de terre', 'pâtes', 'riz', 'tomates', 'courgettes',
    'poulet', 'carottes', 'oignons', 'ail', 'citron', 'crème fraîche',
    'parmesan', 'chèvre', 'lardons', 'saumon', 'cabillaud', 'thon',
    'lentilles', 'pois chiches', 'épinards', 'champignons', 'poireaux',
    'aubergines', 'potimarron', 'chocolat', 'pommes', 'poires', 'beurre',
    'lait', 'farine', 'miel', 'avocat', 'feta', 'ricotta', 'noisettes'
  ],

  days: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],

  ovenTable: [
    { th: 'Th. 3', c: '90 °C', f: '195 °F', use: 'Meringues, séchage des herbes' },
    { th: 'Th. 4', c: '120 °C', f: '250 °F', use: 'Cuisson très douce, tomates confites' },
    { th: 'Th. 5', c: '150 °C', f: '300 °F', use: 'Mijotés au four, crèmes, financiers' },
    { th: 'Th. 6', c: '180 °C', f: '355 °F', use: 'Gâteaux, quiches, tartes, gratins' },
    { th: 'Th. 7', c: '210 °C', f: '410 °F', use: 'Rôtis, légumes caramélisés, tartes fines' },
    { th: 'Th. 8', c: '240 °C', f: '465 °F', use: 'Pains, focaccias, feuilletés, pizzas' },
    { th: 'Th. 9', c: '270 °C', f: '520 °F', use: 'Gril rapide, gratiner en fin de cuisson' }
  ],

  spoonConversions: [
    { item: 'Farine de blé', cs: '12 g', cc: '4 g', note: 'rase' },
    { item: 'Sucre en poudre', cs: '15 g', cc: '5 g', note: 'rase' },
    { item: 'Sucre glace', cs: '10 g', cc: '3 g', note: 'tamisée' },
    { item: 'Huile / eau / lait', cs: '15 ml', cc: '5 ml', note: 'à ras bord' },
    { item: 'Beurre fondu', cs: '14 g', cc: '5 g', note: 'liquide' },
    { item: 'Sel fin', cs: '18 g', cc: '6 g', note: 'rase' },
    { item: 'Fécule / Maïzena', cs: '10 g', cc: '3 g', note: 'rase' },
    { item: 'Cacao amer', cs: '8 g', cc: '3 g', note: 'rase' },
    { item: 'Miel liquide', cs: '20 g', cc: '7 g', note: 'généreuse' },
    { item: 'Crème épaisse', cs: '20 g', cc: '7 g', note: 'bombée' }
  ],

  seasonalProduce: {
    printemps: {
      legumes: ['asperges', 'radis', 'petits pois', 'fèves', 'artichauts', 'poireaux nouveaux', 'épinards', 'oignons nouveaux'],
      fruits: ['fraises', 'rhubarbe', 'cerises précoces', 'citron', 'pamplemousse']
    },
    ete: {
      legumes: ['tomates', 'courgettes', 'aubergines', 'poivrons', 'concombre', 'haricots verts', 'fenouil', 'maïs'],
      fruits: ['pêches', 'abricots', 'framboises', 'myrtilles', 'melon', 'pastèque', 'figues', 'prunes']
    },
    automne: {
      legumes: ['potimarron', 'courge butternut', 'champignons', 'poireaux', 'brocoli', 'chou-fleur', 'panais', 'patate douce'],
      fruits: ['pommes', 'poires', 'raisins', 'coings', 'noix', 'châtaignes', 'clémentines']
    },
    hiver: {
      legumes: ['carottes', 'céleri', 'endives', 'choux', 'poireaux', 'topinambours', 'betteraves', 'navets'],
      fruits: ['oranges', 'clémentines', 'kiwis', 'pommes', 'poires', 'citron', 'pamplemousse']
    }
  },

  surpriseLines: [
    'Allez, on sort la planche à découper et un bon couteau.',
    'Une fiche piochée au hasard dans le cahier — celle-là fait toujours plaisir.',
    'Pas besoin d’occasion spéciale pour poser un bon plat sur la table.',
    'Testée un mardi soir un peu gris, adoptée dès la première fourchettée.',
    'Si vous hésitez entre deux idées, commencez par celle-ci.',
    'Simple, franche, sans chichi : exactement le genre de plat qu’on refait.'
  ],

  photoCredits: [
    {
      recipeId: 'blanquette-de-veau-a-l-ancienne',
      image: 'images/mijotes-blanquette.jpg',
      label: 'Mijotés',
      caption: 'Blanquette de veau à l’ancienne'
    },
    {
      recipeId: 'planche-apero-radis-tapenade',
      image: 'images/entrees-apero.jpg',
      label: 'Apéros',
      caption: 'Planche radis beurre salé & tapenade'
    },
    {
      recipeId: 'poulet-roti-du-dimanche',
      image: 'images/viandes-poulet-roti.jpg',
      label: 'Viandes',
      caption: 'Poulet rôti du dimanche à l’ail'
    },
    {
      recipeId: 'dos-de-cabillaud-fenouil-confit',
      image: 'images/poissons-cabillaud.jpg',
      label: 'Poissons',
      caption: 'Dos de cabillaud & fenouil confit'
    },
    {
      recipeId: 'legumes-automne-rotis-tahini',
      image: 'images/legumes-rotis.jpg',
      label: 'Végétarien',
      caption: 'Légumes rôtis au yaourt tahini'
    },
    {
      recipeId: 'moelleux-au-chocolat-coeur-coulant',
      image: 'images/desserts-moelleux.jpg',
      label: 'Desserts',
      caption: 'Moelleux au chocolat cœur coulant'
    }
  ]
};

window.CARNET_RECIPES = window.CARNET_RECIPES || [];
