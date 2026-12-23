/**
 * Seeds the blog with practical trekking articles (English + French).
 * Safe to run repeatedly: posts are matched by slug and updated in place; nothing else is touched.
 *
 *   pnpm --filter @tourism/backend run blog:seed-demo
 *
 * Everything goes through the same mapper the admin uses (validation, reading time, publish dates),
 * so the seeded posts look exactly like posts written in the editor. SEO fields are left empty on most
 * posts on purpose: the website builds them from the content (see packages/shared/src/blogContent.js).
 */
import { prisma } from '../src/lib/prisma.js';
import { mapBlogWrite } from '../src/modules/blog/blog.mapper.js';

const IMG = {
  everest: '/uploads/seed/regions/everest-region.jpg',
  annapurna: '/uploads/seed/regions/annapurna-region.jpg',
  manaslu: '/uploads/seed/regions/manaslu-region.jpg',
  langtang: '/uploads/seed/regions/langtang-region.jpg',
  kathmandu: '/uploads/seed/regions/kathmandu-valley.jpg',
};

const POSTS = [
  {
    slug: 'everest-base-camp-packing-list',
    category: 'gear',
    tags: ['everest base camp', 'packing list', 'trekking gear'],
    authorName: 'Pasang Sherpa',
    featured: true,
    publishedAt: '2026-12-05T04:00:00Z',
    featuredImage: IMG.everest,
    trekSlugs: ['everest-classic-trek'],
    regionSlugs: ['everest-region'],
    countrySlugs: ['nepal'],
    en: {
      title: 'Everest Base Camp packing list: what to bring and what to rent',
      excerpt:
        'A practical packing list for the Everest Base Camp trek, built from years of guiding: the layers that matter, what to leave at home, and the gear you can rent in Kathmandu instead of buying.',
      featuredImageAlt: 'Trekkers walking toward the Everest massif on the trail to Base Camp',
      sections: [
        {
          heading: 'Pack for layers, not for one cold day',
          body: 'Temperatures on the Everest Base Camp trek swing from warm afternoons in Lukla to well below freezing at night above 4,000 metres. The reliable answer is layers you can add and remove: a light base layer, a warm mid layer, a down jacket and a waterproof shell.\n\nCotton is the one fabric to avoid. It stays wet, so choose merino wool or synthetic fibres that dry quickly. Two base layers are enough; you will wear them for several days at a time.',
          bullets: ['2 merino or synthetic base layers', '1 fleece or light insulated mid layer', 'Down jacket (rent one in Kathmandu if you only need it once)', 'Waterproof jacket and trousers', 'Warm hat, sun hat and buff'],
          image: IMG.everest,
          imageAlt: 'The Khumbu valley in morning light with the trail below',
        },
        {
          heading: 'Footwear and what goes on your feet',
          body: 'Your boots are the one item you should not borrow at the last minute. Wear in a waterproof, mid-cut pair for at least a few weeks before you fly. Bring spare socks, a liner pair if you blister easily, and light shoes or sandals for the teahouse evenings.',
          bullets: ['Broken-in waterproof trekking boots', '4 pairs of trekking socks plus 1 warm pair for sleeping', 'Camp shoes or sandals', 'Gaiters if you travel outside the dry season'],
        },
        {
          heading: 'Sleeping bag and nights in the teahouses',
          body: 'Teahouse rooms are basic and unheated. Blankets are usually provided at lower villages, but above Namche Bazaar a proper sleeping bag rated to around minus 15°C makes the difference between a restless night and real rest. If you are only trekking once, renting is far more sensible than buying.',
          bullets: ['Sleeping bag rated to about -15°C (rentable)', 'Silk or fleece liner for extra warmth', 'Earplugs and an eye mask', 'Headlamp with spare batteries'],
        },
        {
          heading: 'Small items that make a big difference',
          body: 'Sun at altitude is intense, so sunglasses with side protection, a high SPF sunscreen and lip balm are essential. Carry a refillable bottle and purification tablets or a filter, because buying bottled water adds up and creates a lot of plastic waste on the trail.\n\nKeep a small first-aid kit with blister plasters, rehydration salts and any personal medication. Cash in Nepali rupees is needed above Namche, where cards and ATMs are rare.',
          bullets: ['Sunglasses (category 3 or 4)', 'Water bottle and purification tablets', 'Trekking poles', 'First-aid kit and personal medication', 'Cash in small notes'],
        },
        {
          heading: 'Keep the weight down',
          body: 'Domestic flights to Lukla have a strict baggage allowance, usually around 15 kilograms per person in total, and porters carry your duffel for the whole trek. Pack once, then take a third of it out. Leave non-essentials, formal clothes and anything valuable in the locked storage at your Kathmandu hotel.',
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Can I rent trekking gear in Kathmandu?', answer: 'Yes. Yatra Himalaya rents down jackets, -15°C sleeping bags, trekking poles, boots, duffel bags, crampons, headlamps and gaiters from our Kathmandu office, so you can arrive with very little.' },
        { question: 'How heavy should my duffel bag be?', answer: 'Aim for 10 to 12 kilograms for the duffel plus a daypack of about 5 kilograms. The Lukla flight limit is the real constraint, so check it with your airline when you book.' },
        { question: 'Do I need crampons for Everest Base Camp?', answer: 'Not usually in spring and autumn. Light traction devices are handy in winter or after fresh snow. Your guide will advise before the high sections.' },
      ],
    },
    fr: {
      title: "Liste d'équipement pour le camp de base de l'Everest : quoi emporter et quoi louer",
      excerpt:
        "Une liste d'équipement pratique pour le trek du camp de base de l'Everest, issue de nombreuses années d'accompagnement : les couches qui comptent, ce qu'il faut laisser chez soi et le matériel à louer à Katmandou plutôt qu'à acheter.",
      featuredImageAlt: "Randonneurs marchant vers le massif de l'Everest sur le sentier du camp de base",
      sections: [
        {
          heading: "Pensez en couches, pas pour une seule journée froide",
          body: "Les températures du trek du camp de base de l'Everest passent d'après-midi doux à Lukla à bien en dessous de zéro la nuit au-delà de 4 000 mètres. La solution fiable : des couches que l'on ajoute ou retire, une sous-couche légère, une couche intermédiaire chaude, une doudoune et une veste imperméable.\n\nLe coton est le seul tissu à éviter. Il reste humide ; choisissez la laine mérinos ou des fibres synthétiques qui sèchent vite. Deux sous-couches suffisent, vous les porterez plusieurs jours de suite.",
          bullets: ['2 sous-couches en mérinos ou synthétique', '1 polaire ou couche intermédiaire légère isolante', "Doudoune (à louer à Katmandou si vous n'en avez besoin qu'une fois)", 'Veste et pantalon imperméables', 'Bonnet chaud, chapeau de soleil et tour de cou'],
          imageAlt: 'La vallée du Khumbu dans la lumière du matin, avec le sentier en contrebas',
        },
        {
          heading: 'Chaussures et ce qui va aux pieds',
          body: "Vos chaussures sont le seul élément à ne pas emprunter à la dernière minute. Portez une paire montante et imperméable pendant plusieurs semaines avant le départ. Emportez des chaussettes de rechange, une paire de sous-chaussettes si vous avez facilement des ampoules, et des chaussures légères ou des sandales pour les soirées au lodge.",
          bullets: ['Chaussures de randonnée imperméables déjà rodées', '4 paires de chaussettes de randonnée et 1 paire chaude pour dormir', 'Chaussures légères ou sandales pour le lodge', "Guêtres si vous partez en dehors de la saison sèche"],
        },
        {
          heading: 'Sac de couchage et nuits dans les lodges',
          body: "Les chambres des maisons de thé sont sommaires et non chauffées. Des couvertures sont généralement fournies dans les villages du bas, mais au-dessus de Namche Bazaar, un vrai sac de couchage noté vers -15 °C fait la différence entre une nuit agitée et un vrai repos. Si vous ne partez qu'une fois, la location est bien plus judicieuse que l'achat.",
          bullets: ['Sac de couchage noté environ -15 °C (à louer)', 'Drap de sac en soie ou polaire pour plus de chaleur', 'Bouchons d\'oreilles et masque de nuit', 'Lampe frontale avec piles de rechange'],
        },
        {
          heading: 'Les petits détails qui changent tout',
          body: "Le soleil en altitude est intense : des lunettes avec protection latérale, une crème solaire à indice élevé et un baume pour les lèvres sont indispensables. Emportez une gourde réutilisable et des pastilles de purification ou un filtre, car acheter de l'eau en bouteille coûte cher et génère beaucoup de plastique sur le sentier.\n\nGardez une petite trousse de secours avec des pansements pour ampoules, des sels de réhydratation et vos médicaments personnels. Des espèces en roupies népalaises sont nécessaires au-dessus de Namche, où cartes et distributeurs sont rares.",
          bullets: ['Lunettes de soleil (catégorie 3 ou 4)', 'Gourde et pastilles de purification', 'Bâtons de randonnée', 'Trousse de secours et médicaments personnels', 'Espèces en petites coupures'],
        },
        {
          heading: 'Gardez un poids raisonnable',
          body: "Les vols intérieurs vers Lukla ont une franchise de bagages stricte, généralement environ 15 kilogrammes par personne au total, et les porteurs transportent votre sac pendant tout le trek. Faites votre sac, puis retirez-en un tiers. Laissez l'inutile, les tenues de ville et les objets de valeur dans la consigne fermée de votre hôtel à Katmandou.",
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Peut-on louer du matériel de trek à Katmandou ?', answer: "Oui. Yatra Himalaya loue des doudounes, des sacs de couchage -15 °C, des bâtons, des chaussures, des sacs de voyage, des crampons, des lampes frontales et des guêtres dans son bureau de Katmandou : vous pouvez arriver avec très peu." },
        { question: 'Combien doit peser mon sac de voyage ?', answer: "Visez 10 à 12 kilogrammes pour le sac de voyage, plus un petit sac à dos d'environ 5 kilogrammes. La vraie contrainte est la limite du vol vers Lukla : vérifiez-la auprès de la compagnie à la réservation." },
        { question: 'Faut-il des crampons pour le camp de base de l\'Everest ?', answer: "En général pas au printemps ni en automne. Des crampons légers sont utiles en hiver ou après de fortes chutes de neige. Votre guide vous conseillera avant les passages élevés." },
      ],
    },
  },
  {
    slug: 'best-time-to-trek-in-nepal',
    category: 'planning',
    tags: ['best time to trek', 'nepal weather', 'trekking seasons'],
    authorName: 'Pasang Sherpa',
    featured: true,
    publishedAt: '2026-11-28T04:00:00Z',
    featuredImage: IMG.annapurna,
    trekSlugs: ['annapurna-base-camp-trek', 'everest-classic-trek'],
    regionSlugs: ['annapurna-region', 'everest-region'],
    countrySlugs: ['nepal'],
    en: {
      title: 'The best time to trek in Nepal, season by season',
      excerpt:
        'Spring and autumn are the classic seasons, but winter and even the monsoon have their place. Here is what each season really feels like on the trail, and which treks suit it best.',
      featuredImageAlt: 'Snow peaks of the Annapurna range under a clear autumn sky',
      sections: [
        {
          heading: 'Autumn (September to November): the most reliable season',
          body: 'Autumn follows the monsoon, so the air is washed clean and the mountain views are at their sharpest. Days are warm, nights are crisp and the weather is the most stable of the year. This is also the busiest season, so book flights and lodges early for popular routes such as Everest Base Camp and the Annapurna Circuit.',
          bullets: ['Clearest mountain views', 'Stable weather and dry trails', 'Busiest trails: book early'],
          image: IMG.annapurna,
          imageAlt: 'Autumn trail through terraced fields below the Annapurna range',
        },
        {
          heading: 'Spring (March to May): rhododendrons and warm days',
          body: 'Spring brings warmer temperatures and forests full of blooming rhododendrons, especially at mid elevations. Haze can soften long-distance views in the afternoon, but mornings are usually clear. It is an excellent season for peak climbing and for the high routes that need warmer nights.',
          bullets: ['Rhododendron forests in bloom', 'Warmer nights at altitude', 'Hazy afternoons possible'],
        },
        {
          heading: 'Winter (December to February): quiet trails and cold nights',
          body: 'Winter days are often brilliantly clear, and the trails are quiet, but nights are very cold and some high passes close with snow. Lower treks such as Ghorepani Poon Hill and the Langtang valley are comfortable with the right gear. Pack a warmer sleeping bag and expect some lodges to close at the highest villages.',
          bullets: [],
        },
        {
          heading: 'Monsoon (June to August): rain, green hills and fewer people',
          body: 'The monsoon brings heavy rain, leeches at low elevations and cloud that hides the peaks. It is not the time for Everest or Annapurna, but rain-shadow regions such as Upper Mustang receive far less rain and are good summer choices. Flights can be delayed, so keep a flexible schedule.',
          bullets: [],
        },
      ],
      faqs: [
        { question: 'What is the best month to trek in Nepal?', answer: 'October is widely considered the best single month thanks to clear skies and stable weather, with April a close second for spring conditions.' },
        { question: 'Can I trek Everest Base Camp in winter?', answer: 'Yes, with preparation. Days are clear but nights are very cold, and you need a warm sleeping bag and down clothing. Expect fewer open lodges at the highest villages.' },
      ],
    },
    fr: {
      title: 'La meilleure période pour faire un trek au Népal, saison par saison',
      excerpt:
        "Le printemps et l'automne sont les saisons classiques, mais l'hiver et même la mousson ont leur place. Voici ce que chaque saison donne vraiment sur le sentier et les treks qui lui conviennent le mieux.",
      featuredImageAlt: "Sommets enneigés de la chaîne des Annapurna sous un ciel d'automne dégagé",
      sections: [
        {
          heading: "Automne (septembre à novembre) : la saison la plus fiable",
          body: "L'automne suit la mousson : l'air est lavé et les vues sur les montagnes sont à leur plus net. Les journées sont douces, les nuits fraîches et le temps est le plus stable de l'année. C'est aussi la saison la plus fréquentée : réservez vols et lodges tôt pour les itinéraires populaires comme le camp de base de l'Everest et le tour des Annapurna.",
          bullets: ['Vues les plus dégagées sur les sommets', 'Temps stable et sentiers secs', 'Sentiers très fréquentés : réservez tôt'],
          imageAlt: "Sentier d'automne à travers des rizières en terrasses sous la chaîne des Annapurna",
        },
        {
          heading: 'Printemps (mars à mai) : rhododendrons et journées chaudes',
          body: "Le printemps apporte des températures plus douces et des forêts de rhododendrons en fleurs, surtout à moyenne altitude. La brume peut adoucir les vues lointaines l'après-midi, mais les matinées sont généralement claires. C'est une excellente saison pour l'alpinisme et pour les itinéraires élevés qui demandent des nuits plus chaudes.",
          bullets: ['Forêts de rhododendrons en fleurs', 'Nuits plus douces en altitude', "Après-midi parfois brumeux"],
        },
        {
          heading: 'Hiver (décembre à février) : sentiers calmes et nuits froides',
          body: "Les journées d'hiver sont souvent d'une clarté éclatante et les sentiers sont calmes, mais les nuits sont très froides et certains cols élevés ferment avec la neige. Les treks plus bas, comme Ghorepani Poon Hill et la vallée du Langtang, restent agréables avec le bon équipement. Emportez un sac de couchage plus chaud et attendez-vous à ce que certains lodges ferment dans les villages les plus hauts.",
          bullets: [],
        },
        {
          heading: 'Mousson (juin à août) : pluie, collines vertes et peu de monde',
          body: "La mousson apporte de fortes pluies, des sangsues à basse altitude et des nuages qui cachent les sommets. Ce n'est pas la période pour l'Everest ou les Annapurna, mais les régions à l'abri de la mousson comme le Haut Mustang reçoivent bien moins de pluie et sont de bons choix en été. Les vols peuvent être retardés : gardez un programme flexible.",
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Quel est le meilleur mois pour faire un trek au Népal ?', answer: "Octobre est largement considéré comme le meilleur mois grâce à un ciel dégagé et un temps stable, avec avril juste derrière pour les conditions de printemps." },
        { question: "Peut-on faire le camp de base de l'Everest en hiver ?", answer: "Oui, avec de la préparation. Les journées sont claires mais les nuits très froides : il faut un sac de couchage chaud et des vêtements en duvet. Attendez-vous à moins de lodges ouverts dans les villages les plus hauts." },
      ],
    },
  },
  {
    slug: 'altitude-sickness-prevention-nepal-treks',
    category: 'safety',
    tags: ['altitude sickness', 'acclimatisation', 'trekking safety'],
    authorName: 'Dr. Maya Gurung',
    featured: false,
    publishedAt: '2026-11-15T04:00:00Z',
    featuredImage: IMG.langtang,
    trekSlugs: ['langtang-valley-trek', 'everest-classic-trek'],
    regionSlugs: ['langtang-region', 'everest-region'],
    countrySlugs: ['nepal'],
    en: {
      title: 'Altitude sickness on Nepal treks: how to prevent it and when to descend',
      excerpt:
        'Acute mountain sickness affects many trekkers above 3,000 metres, whatever their fitness. Learn the simple habits that prevent it, the symptoms to watch for, and the rule that keeps you safe: if in doubt, go down.',
      featuredImageAlt: 'A trekker resting beside prayer flags with high peaks in the background',
      sections: [
        {
          heading: 'What altitude sickness is',
          body: 'As you climb, each breath contains less oxygen. Your body needs time to adapt, and when you ascend faster than it can, you develop acute mountain sickness. It can affect anyone, including strong and experienced trekkers, which is why fitness is not a safeguard. The key is a steady pace and enough time at each height.',
          bullets: [],
          image: IMG.langtang,
          imageAlt: 'Prayer flags above a high valley in the Langtang region',
        },
        {
          heading: 'Prevention: climb slowly and sleep low',
          body: 'Above 3,000 metres, aim to increase the height at which you sleep by no more than about 500 metres a day, and take a rest day every three or four days. A common rule is to climb high during the day and sleep lower. Drink plenty of water, eat well even when appetite drops, and avoid alcohol until you are back at lower altitude.',
          bullets: ['Sleeping height up by no more than about 500 m a day above 3,000 m', 'A rest day every 3 to 4 days', 'Drink 3 to 4 litres of fluid daily', 'No alcohol or sleeping pills at altitude', 'Walk slowly and breathe steadily'],
        },
        {
          heading: 'Symptoms to take seriously',
          body: 'Mild symptoms include headache, loss of appetite, nausea, dizziness and poor sleep. If they appear, stop climbing, rest and drink water. If they do not improve, or you develop a worsening headache, vomiting, unsteady walking, confusion or breathlessness at rest, descend immediately. These can be signs of serious altitude illness that needs urgent help.',
          bullets: ['Mild: headache, nausea, tiredness, poor sleep', 'Serious: confusion, trouble walking in a straight line, breathlessness at rest, a cough that worsens'],
        },
        {
          heading: 'Talk to a doctor about medication',
          body: 'Some trekkers use acetazolamide to help acclimatisation. It is not right for everyone, so discuss it with a doctor before you travel. Medication never replaces a slow ascent. Our guides carry oxygen and a first-aid kit, and they will make the call to rest or descend based on how you are really feeling.',
          bullets: [],
        },
      ],
      faqs: [
        { question: 'How high is too high without acclimatising?', answer: 'Most people start to feel effects above 2,500 to 3,000 metres. Taking enough time at each height matters more than the exact number.' },
        { question: 'Does being fit protect me from altitude sickness?', answer: 'No. Fitness helps with the walking, but altitude sickness depends on how quickly you ascend and how your body adapts, not on how strong you are.' },
      ],
    },
    fr: {
      title: "Le mal des montagnes lors des treks au Népal : comment le prévenir et quand redescendre",
      excerpt:
        "Le mal aigu des montagnes touche de nombreux randonneurs au-dessus de 3 000 mètres, quelle que soit leur forme. Découvrez les habitudes simples qui le préviennent, les symptômes à surveiller et la règle qui protège : dans le doute, descendez.",
      featuredImageAlt: 'Un randonneur se reposant près de drapeaux de prière, avec de hauts sommets en arrière-plan',
      sections: [
        {
          heading: "Ce qu'est le mal des montagnes",
          body: "En montant, chaque respiration contient moins d'oxygène. Votre corps a besoin de temps pour s'adapter, et quand vous montez plus vite qu'il ne le peut, vous développez le mal aigu des montagnes. Il peut toucher tout le monde, y compris les randonneurs forts et expérimentés : la forme physique n'est donc pas une protection. L'essentiel est un rythme régulier et assez de temps à chaque altitude.",
          bullets: [],
          imageAlt: 'Drapeaux de prière au-dessus d\'une haute vallée de la région du Langtang',
        },
        {
          heading: 'Prévention : monter lentement et dormir plus bas',
          body: "Au-dessus de 3 000 mètres, visez une augmentation de l'altitude de couchage de 500 mètres par jour au maximum, et prévoyez un jour de repos tous les trois ou quatre jours. Une règle courante : monter haut dans la journée et dormir plus bas. Buvez beaucoup d'eau, mangez bien même quand l'appétit baisse, et évitez l'alcool jusqu'à votre retour à plus basse altitude.",
          bullets: ["Altitude de couchage : pas plus d'environ 500 m par jour au-dessus de 3 000 m", 'Un jour de repos tous les 3 à 4 jours', 'Buvez 3 à 4 litres de liquide par jour', "Pas d'alcool ni de somnifères en altitude", 'Marchez lentement et respirez calmement'],
        },
        {
          heading: 'Les symptômes à prendre au sérieux',
          body: "Les symptômes légers comprennent maux de tête, perte d'appétit, nausées, vertiges et mauvais sommeil. Dans ce cas, arrêtez de monter, reposez-vous et buvez. Si cela ne s'améliore pas, ou si vous avez un mal de tête qui s'aggrave, des vomissements, une démarche instable, de la confusion ou un essoufflement au repos, redescendez immédiatement. Ce peuvent être les signes d'un mal d'altitude grave nécessitant une aide urgente.",
          bullets: ['Léger : mal de tête, nausées, fatigue, mauvais sommeil', 'Grave : confusion, difficulté à marcher droit, essoufflement au repos, toux qui s\'aggrave'],
        },
        {
          heading: 'Parlez des médicaments à un médecin',
          body: "Certains randonneurs utilisent l'acétazolamide pour faciliter l'acclimatation. Ce n'est pas adapté à tout le monde : parlez-en à un médecin avant le départ. Un médicament ne remplace jamais une montée lente. Nos guides emportent de l'oxygène et une trousse de secours, et décident de se reposer ou de redescendre selon votre état réel.",
          bullets: [],
        },
      ],
      faqs: [
        { question: "À partir de quelle altitude faut-il s'acclimater ?", answer: "La plupart des gens commencent à ressentir des effets au-dessus de 2 500 à 3 000 mètres. Prendre assez de temps à chaque altitude compte plus que le chiffre exact." },
        { question: 'Être en forme protège-t-il du mal des montagnes ?', answer: "Non. La forme aide pour la marche, mais le mal des montagnes dépend de la vitesse de montée et de l'adaptation de votre corps, pas de votre force." },
      ],
    },
  },
  {
    slug: 'teahouse-trekking-in-nepal-what-to-expect',
    category: 'trekking-guides',
    tags: ['teahouse trek', 'nepal lodges', 'first trek'],
    authorName: 'Pasang Sherpa',
    featured: false,
    publishedAt: '2026-11-02T04:00:00Z',
    featuredImage: IMG.manaslu,
    trekSlugs: ['ghorepani-poon-hill-trek', 'manaslu-circuit-trek'],
    regionSlugs: ['annapurna-region', 'manaslu-region'],
    countrySlugs: ['nepal'],
    en: {
      title: 'Teahouse trekking in Nepal: what to expect from the lodges, food and nights',
      excerpt:
        'You do not need to carry a tent to trek in Nepal. Family-run teahouses offer beds and hot meals along the main routes. Here is what the rooms, food and daily rhythm are really like.',
      featuredImageAlt: 'A stone teahouse with colourful prayer flags beside a mountain trail',
      sections: [
        {
          heading: 'How teahouse trekking works',
          body: 'On most popular routes, you walk from village to village and sleep in simple family-run lodges. You carry only a daypack while a porter carries your duffel. There is no need to bring tents, stoves or food, which keeps the trek light and puts money directly into mountain communities.',
          bullets: [],
          image: IMG.manaslu,
          imageAlt: 'A mountain village with stone houses along the Manaslu trail',
        },
        {
          heading: 'Rooms and sleeping',
          body: 'Rooms are usually twin rooms with two single beds, a foam mattress and a pillow. They are not heated, and walls are thin, so earplugs help. Bathrooms are shared, and at higher villages the toilets are often outside. Bring your own sleeping bag for warmth and hygiene.',
          bullets: ['Twin rooms with foam mattresses', 'Shared toilets, often outside at altitude', 'Unheated rooms: a sleeping bag matters', 'Hot showers and device charging cost extra'],
        },
        {
          heading: 'Food: why everyone loves dal bhat',
          body: 'The menu is long but simple: noodles, soups, fried rice, pasta, eggs and, above all, dal bhat, a plate of lentil soup, rice and vegetables with free refills. It is filling, nutritious and the best fuel for a long day of walking. Prices rise as you climb because everything is carried up by porters or animals.\n\nOrder your dinner and breakfast early in the evening so the kitchen can plan, and stay with vegetarian options at higher elevations where meat is less fresh.',
          bullets: ['Dal bhat includes free refills', 'Prices go up with altitude', 'Vegetarian is the safer choice at height'],
        },
        {
          heading: 'A typical day on the trail',
          body: 'Most trekkers wake around 6:30, eat breakfast, and start walking by 7:30 or 8:00 to enjoy the clear morning light. You walk for five to seven hours with a long lunch stop, arrive at the next village in the afternoon and have time for tea, a short walk and an early dinner. Lights are out by 8:30 or 9:00 for most people.',
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Do I need to book teahouses in advance?', answer: 'On quiet routes you can usually find a bed on arrival, but in the autumn and spring peak seasons, we arrange lodges ahead of time so you are never stuck.' },
        { question: 'Is there Wi-Fi and phone signal on the trails?', answer: 'Many villages offer paid Wi-Fi and a local SIM can work in some places, but connections are slow and unreliable. Treat it as a bonus, not a plan.' },
      ],
    },
    fr: {
      title: "Trek en maison de thé au Népal : à quoi s'attendre pour les lodges, les repas et les nuits",
      excerpt:
        "Inutile de porter une tente pour faire un trek au Népal. Des maisons de thé familiales offrent lits et repas chauds sur les principaux itinéraires. Voici ce que sont vraiment les chambres, la cuisine et le rythme quotidien.",
      featuredImageAlt: 'Une maison de thé en pierre avec des drapeaux de prière colorés au bord d\'un sentier de montagne',
      sections: [
        {
          heading: 'Comment fonctionne le trek en maison de thé',
          body: "Sur la plupart des itinéraires populaires, vous marchez de village en village et dormez dans de simples lodges familiaux. Vous ne portez qu'un petit sac à dos, tandis qu'un porteur transporte votre sac de voyage. Inutile d'emporter tentes, réchauds ou nourriture : le trek reste léger et l'argent profite directement aux communautés de montagne.",
          bullets: [],
          imageAlt: 'Un village de montagne aux maisons de pierre le long du sentier du Manaslu',
        },
        {
          heading: 'Chambres et sommeil',
          body: "Les chambres sont généralement des chambres à deux lits simples, avec un matelas en mousse et un oreiller. Elles ne sont pas chauffées et les murs sont fins : des bouchons d'oreilles aident. Les sanitaires sont partagés et, dans les villages plus hauts, les toilettes sont souvent à l'extérieur. Apportez votre propre sac de couchage pour la chaleur et l'hygiène.",
          bullets: ['Chambres à deux lits avec matelas en mousse', 'Toilettes partagées, souvent à l\'extérieur en altitude', 'Chambres non chauffées : le sac de couchage compte', 'Douche chaude et recharge des appareils payantes'],
        },
        {
          heading: 'Cuisine : pourquoi tout le monde adore le dal bhat',
          body: "Le menu est long mais simple : nouilles, soupes, riz sauté, pâtes, œufs et surtout le dal bhat, une assiette de soupe de lentilles, de riz et de légumes, avec resservice gratuit. C'est copieux, nourrissant et le meilleur carburant pour une longue journée de marche. Les prix montent avec l'altitude, car tout est transporté par des porteurs ou des animaux.\n\nCommandez dîner et petit-déjeuner tôt dans la soirée pour que la cuisine s'organise, et privilégiez les plats végétariens en altitude où la viande est moins fraîche.",
          bullets: ['Le dal bhat inclut le resservice gratuit', "Les prix augmentent avec l'altitude", 'Le végétarien est plus sûr en altitude'],
        },
        {
          heading: 'Une journée type sur le sentier',
          body: "La plupart des randonneurs se lèvent vers 6 h 30, prennent le petit-déjeuner et partent vers 7 h 30 ou 8 h pour profiter de la belle lumière du matin. Vous marchez cinq à sept heures avec une longue pause déjeuner, arrivez au village suivant l'après-midi et avez le temps pour un thé, une courte balade et un dîner tôt. Les lumières s'éteignent vers 20 h 30 ou 21 h pour la plupart.",
          bullets: [],
        },
      ],
      faqs: [
        { question: "Faut-il réserver les maisons de thé à l'avance ?", answer: "Sur les itinéraires calmes, on trouve généralement un lit à l'arrivée, mais en pleine saison (automne et printemps), nous réservons les lodges à l'avance pour que vous ne soyez jamais bloqué." },
        { question: 'Y a-t-il du Wi-Fi et du réseau sur les sentiers ?', answer: "De nombreux villages proposent un Wi-Fi payant et une carte SIM locale peut fonctionner par endroits, mais les connexions sont lentes et peu fiables. Considérez-le comme un bonus, pas comme un plan." },
      ],
    },
  },
  {
    slug: 'annapurna-circuit-vs-annapurna-base-camp',
    category: 'destination-guides',
    tags: ['annapurna', 'annapurna circuit', 'annapurna base camp'],
    authorName: 'Pasang Sherpa',
    featured: false,
    publishedAt: '2026-10-20T04:00:00Z',
    featuredImage: IMG.annapurna,
    trekSlugs: ['annapurna-base-camp-trek', 'annapurna-circuit-trek'],
    regionSlugs: ['annapurna-region'],
    countrySlugs: ['nepal'],
    en: {
      title: 'Annapurna Circuit or Annapurna Base Camp? How to choose',
      excerpt:
        'Both treks explore the Annapurna region, but they feel very different. Compare the length, scenery, difficulty and best season to decide which one fits your time and fitness.',
      featuredImageAlt: 'Annapurna South and Machapuchare rising above a rhododendron forest',
      sections: [
        {
          heading: 'Two ways to see Annapurna',
          body: 'The Annapurna Base Camp trek climbs into a high amphitheatre of peaks and ends at the foot of Annapurna I. The Annapurna Circuit loops around the entire massif, crossing the Thorong La pass and passing through very different landscapes, from subtropical valleys to the high desert near Mustang.',
          bullets: [],
          image: IMG.annapurna,
          imageAlt: 'The Annapurna range from a high viewpoint at sunrise',
        },
        {
          heading: 'Time and difficulty',
          body: 'Annapurna Base Camp usually takes seven to twelve days and reaches about 4,130 metres, so it suits fit beginners who have a week or so. The Circuit takes around twelve to eighteen days and crosses Thorong La at roughly 5,400 metres, which demands careful acclimatisation and stronger stamina.',
          bullets: ['Base Camp: about 7 to 12 days, up to about 4,130 m', 'Circuit: about 12 to 18 days, Thorong La near 5,400 m', 'The Circuit needs more acclimatisation'],
        },
        {
          heading: 'Scenery and culture',
          body: 'The Base Camp route is dramatic and compact: rhododendron forests, Gurung villages and a final push into a glacial bowl ringed with peaks. The Circuit offers more variety, with waterfalls, Thakali and Tibetan-influenced villages, the holy site of Muktinath and the dry, windswept Kali Gandaki valley.',
          bullets: [],
        },
        {
          heading: 'Which one should you choose?',
          body: 'Choose Annapurna Base Camp if you have around a week and want a rewarding trek with a dramatic finish. Choose the Annapurna Circuit if you have two weeks or more, enjoy variety and want to cross a high pass. If you are short on time, the Ghorepani Poon Hill trek is a gentle introduction to the same region.',
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Which Annapurna trek is easier?', answer: 'Annapurna Base Camp is shorter and lower, so it is generally easier. The Circuit is longer and crosses a high pass, which asks for more stamina and careful acclimatisation.' },
        { question: 'Do I need permits for the Annapurna region?', answer: 'Yes. You need an Annapurna Conservation Area Permit and a TIMS card. We arrange both as part of your booking.' },
      ],
    },
    fr: {
      title: "Tour des Annapurna ou camp de base des Annapurna ? Comment choisir",
      excerpt:
        "Les deux treks explorent la région des Annapurna, mais ils ne se ressemblent pas. Comparez la durée, les paysages, la difficulté et la meilleure saison pour choisir celui qui convient à votre temps et à votre forme.",
      featuredImageAlt: 'Annapurna Sud et Machapuchare dominant une forêt de rhododendrons',
      sections: [
        {
          heading: 'Deux façons de découvrir les Annapurna',
          body: "Le trek du camp de base des Annapurna monte dans un amphithéâtre de sommets et s'achève au pied de l'Annapurna I. Le tour des Annapurna contourne tout le massif, franchit le col du Thorong La et traverse des paysages très différents, des vallées subtropicales au désert d'altitude proche du Mustang.",
          bullets: [],
          imageAlt: 'La chaîne des Annapurna depuis un point de vue élevé au lever du soleil',
        },
        {
          heading: 'Durée et difficulté',
          body: "Le camp de base des Annapurna prend en général sept à douze jours et atteint environ 4 130 mètres : il convient aux débutants en forme qui disposent d'une semaine environ. Le tour dure environ douze à dix-huit jours et franchit le Thorong La à environ 5 400 mètres, ce qui exige une acclimatation soignée et plus d'endurance.",
          bullets: ["Camp de base : environ 7 à 12 jours, jusqu'à environ 4 130 m", 'Tour : environ 12 à 18 jours, Thorong La vers 5 400 m', "Le tour demande plus d'acclimatation"],
        },
        {
          heading: 'Paysages et culture',
          body: "Le camp de base est spectaculaire et compact : forêts de rhododendrons, villages gurung et dernière montée vers un cirque glaciaire entouré de sommets. Le tour offre plus de variété, avec des cascades, des villages thakali et d'influence tibétaine, le lieu saint de Muktinath et la vallée aride et ventée de la Kali Gandaki.",
          bullets: [],
        },
        {
          heading: 'Lequel choisir ?',
          body: "Choisissez le camp de base des Annapurna si vous disposez d'environ une semaine et voulez un trek gratifiant avec une arrivée spectaculaire. Choisissez le tour des Annapurna si vous avez deux semaines ou plus, aimez la variété et voulez franchir un col élevé. Si le temps manque, le trek de Ghorepani Poon Hill est une douce introduction à la même région.",
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Quel trek des Annapurna est le plus facile ?', answer: "Le camp de base est plus court et plus bas, donc généralement plus facile. Le tour est plus long et franchit un col élevé, ce qui demande plus d'endurance et une acclimatation soignée." },
        { question: 'Faut-il des permis pour la région des Annapurna ?', answer: "Oui. Il faut un permis de la zone de conservation des Annapurna et une carte TIMS. Nous nous occupons des deux dans le cadre de votre réservation." },
      ],
    },
  },
  {
    slug: 'trekking-permits-nepal-tims-national-park',
    category: 'planning',
    tags: ['trekking permits', 'tims card', 'nepal travel'],
    authorName: 'Yatra Himalaya team',
    featured: false,
    publishedAt: '2026-10-08T04:00:00Z',
    featuredImage: IMG.kathmandu,
    trekSlugs: ['manaslu-circuit-trek', 'everest-classic-trek'],
    regionSlugs: ['manaslu-region', 'everest-region'],
    countrySlugs: ['nepal'],
    en: {
      title: 'Trekking permits in Nepal: TIMS cards, national park and restricted-area permits',
      excerpt:
        'Most treks in Nepal need at least one permit, and a few restricted areas need much more. Here is a clear guide to what you need, where to get it and how we handle it for you.',
      featuredImageAlt: 'Colourful prayer flags and the stupa at Boudhanath in Kathmandu',
      sections: [
        {
          heading: 'The basics: what permits are for',
          body: 'Permits fund trail maintenance and conservation, and they help the authorities know where trekkers are in case of an emergency. Which permits you need depends on the region you walk in. Requirements and fees are updated from time to time, so always confirm the current rules when you book.',
          bullets: [],
        },
        {
          heading: 'TIMS card',
          body: 'The Trekkers Information Management System card registers you with the trekking authorities. It is required for most trekking regions and is issued through registered agencies and official counters in Kathmandu and Pokhara. Bring your passport and passport photos.',
          bullets: ['Required in most trekking regions', 'Issued in Kathmandu and Pokhara', 'Bring your passport and photos'],
        },
        {
          heading: 'National park and conservation area permits',
          body: 'Regions inside protected areas have their own entry permits. The Everest region requires a Sagarmatha National Park permit and a local municipality permit. The Annapurna region requires an Annapurna Conservation Area Permit. These are checked at entry points along the trail, so keep them in a waterproof pouch.',
          bullets: [],
        },
        {
          heading: 'Restricted areas',
          body: 'Some areas, such as Manaslu and Upper Mustang, are restricted to protect the local culture and the borders. They require special permits that must be arranged through a registered trekking agency with a licensed guide, and usually need a minimum group size. Plan these treks well ahead because the paperwork takes time.',
          bullets: [],
        },
        {
          heading: 'How we help',
          body: 'When you book with Yatra Himalaya, we arrange every permit for your route, collect copies of your documents and register you, so you can focus on the walking. Tell us your passport details and dates early and we will take care of the rest.',
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Can I get permits on my own?', answer: 'For some regions yes, but rules change and many areas now require a registered agency or a licensed guide. Booking through an agency avoids last-minute surprises.' },
        { question: 'How long before the trek should I apply for restricted-area permits?', answer: 'Start at least four to six weeks ahead, and earlier in the peak seasons.' },
      ],
    },
    fr: {
      title: 'Permis de trekking au Népal : carte TIMS, parcs nationaux et zones réglementées',
      excerpt:
        "La plupart des treks au Népal nécessitent au moins un permis, et quelques zones réglementées bien davantage. Voici un guide clair de ce qu'il vous faut, où l'obtenir et comment nous nous en occupons pour vous.",
      featuredImageAlt: 'Drapeaux de prière colorés et stûpa de Boudhanath à Katmandou',
      sections: [
        {
          heading: "L'essentiel : à quoi servent les permis",
          body: "Les permis financent l'entretien des sentiers et la conservation, et aident les autorités à savoir où se trouvent les randonneurs en cas d'urgence. Les permis nécessaires dépendent de la région. Les règles et les tarifs évoluent de temps en temps : vérifiez toujours les règles en vigueur à la réservation.",
          bullets: [],
        },
        {
          heading: 'Carte TIMS',
          body: "La carte du système de gestion des informations des randonneurs vous enregistre auprès des autorités du trekking. Elle est exigée dans la plupart des régions et délivrée par des agences agréées et des guichets officiels à Katmandou et Pokhara. Apportez votre passeport et des photos d'identité.",
          bullets: ['Exigée dans la plupart des régions', 'Délivrée à Katmandou et Pokhara', 'Apportez passeport et photos'],
        },
        {
          heading: 'Permis de parc national et de zone de conservation',
          body: "Les régions situées dans des zones protégées ont leurs propres permis d'entrée. La région de l'Everest exige un permis du parc national de Sagarmatha et un permis de la municipalité locale. La région des Annapurna exige un permis de la zone de conservation des Annapurna. Ils sont contrôlés aux points d'entrée sur le sentier : gardez-les dans une pochette étanche.",
          bullets: [],
        },
        {
          heading: 'Zones réglementées',
          body: "Certaines zones, comme le Manaslu et le Haut Mustang, sont réglementées pour protéger la culture locale et les frontières. Elles exigent des permis spéciaux, à organiser par une agence de trekking agréée avec un guide licencié, et un nombre minimum de participants. Prévoyez ces treks longtemps à l'avance car les démarches prennent du temps.",
          bullets: [],
        },
        {
          heading: 'Comment nous vous aidons',
          body: "Lorsque vous réservez avec Yatra Himalaya, nous organisons tous les permis de votre itinéraire, collectons les copies de vos documents et vous enregistrons, pour que vous puissiez vous concentrer sur la marche. Communiquez-nous tôt vos informations de passeport et vos dates, nous nous occupons du reste.",
          bullets: [],
        },
      ],
      faqs: [
        { question: 'Puis-je obtenir les permis moi-même ?', answer: "Pour certaines régions oui, mais les règles changent et beaucoup de zones exigent désormais une agence agréée ou un guide licencié. Réserver par une agence évite les mauvaises surprises de dernière minute." },
        { question: "Combien de temps avant le trek faut-il demander les permis de zone réglementée ?", answer: "Commencez au moins quatre à six semaines à l'avance, et plus tôt en haute saison." },
      ],
    },
  },
  {
    // A draft: shows the "unfinished" state in the admin list and is never public
    slug: 'photographing-the-himalaya-beginner-tips',
    category: 'photography',
    tags: ['photography', 'himalaya'],
    authorName: 'Yatra Himalaya team',
    status: 'DRAFT',
    featuredImage: '',
    trekSlugs: [],
    regionSlugs: [],
    countrySlugs: ['nepal'],
    en: {
      title: 'Photographing the Himalaya: beginner tips for sharper mountain photos',
      excerpt: 'Short tips for beginners on light, composition and protecting your camera in the cold.',
      featuredImageAlt: '',
      sections: [
        { heading: 'Chase the light', body: 'The best mountain light is in the first and last hours of the day. Plan your walking so you are at a viewpoint at sunrise.', bullets: [], image: '', imageAlt: '' },
      ],
      faqs: [],
    },
    fr: null,
  },
];

async function idsBySlug(model, slugs) {
  if (!slugs.length) return [];
  const rows = await prisma[model].findMany({ where: { slug: { in: slugs } }, select: { id: true, slug: true } });
  const missing = slugs.filter((s) => !rows.some((r) => r.slug === s));
  if (missing.length) console.warn(`  ! ${model} not found: ${missing.join(', ')}`);
  return rows.map((r) => r.id);
}

async function main() {
  let created = 0;
  let updated = 0;
  for (const post of POSTS) {
    const status = post.status || 'PUBLISHED';
    const body = {
      title: post.en.title,
      slug: post.slug,
      category: post.category,
      tags: post.tags,
      excerpt: post.en.excerpt,
      authorName: post.authorName,
      featuredImage: post.featuredImage,
      featuredImageAlt: post.en.featuredImageAlt,
      sections: post.en.sections,
      faqs: post.en.faqs,
      relatedTrekIds: await idsBySlug('trek', post.trekSlugs),
      relatedRegionIds: await idsBySlug('region', post.regionSlugs),
      relatedCountryIds: await idsBySlug('country', post.countrySlugs),
      status,
      visible: true,
      featured: Boolean(post.featured),
      ...(post.publishedAt ? { publishedAt: post.publishedAt } : {}),
      ...(post.fr ? { translations: { fr: post.fr } } : {}),
    };
    const data = mapBlogWrite(body, null, new Date('2026-12-22T00:00:00Z'));
    const existing = await prisma.blog.findUnique({ where: { slug: post.slug }, select: { id: true } });
    if (existing) {
      await prisma.blog.update({ where: { id: existing.id }, data });
      updated += 1;
    } else {
      await prisma.blog.create({ data });
      created += 1;
    }
    console.log(`  ${existing ? 'updated' : 'created'}  ${status.padEnd(9)} ${post.slug}  (${data.readingMinutes} min)`);
  }
  console.log(`Blog seed done: ${created} created, ${updated} updated.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
