/**
 * What travellers ask about. `words` catches the usual wording; `examples` let a question worded differently
 * match by meaning. Topics without `needsPlace` can also be answered in general ("When is the best season?").
 */
export const TOPICS = [
  {
    id: 'itinerary',
    needsPlace: true,
    ask: 'the day-by-day itinerary',
    words: /\b(itinerar(?:y|ies)|day[ -]by[ -]day|daily (?:plan|schedule|program\w*|routine)|schedule|(?:each|every) day|first (?:\w+ )?days?|last (?:\w+ )?days?|day \d{1,2}|routes?)\b/,
    examples: ['What is the day by day itinerary of the trek?', 'What happens on each day of the trip?', 'Where do we walk and sleep each day?', 'Can you share the daily plan?', 'Walk me through the whole trip from start to finish'],
  },
  {
    id: 'duration',
    needsPlace: true,
    ask: 'the number of days',
    words: /\b(how many days|how long (?:is|does|will|do)|duration|number of days)\b(?!.*\b(?:advance|before|visa|refund|insurance|flight|reply|drive)\b)/,
    examples: ['How many days does the trek take?', 'How long is the trip?'],
  },
  {
    id: 'altitude',
    needsPlace: true,
    ask: 'the highest point',
    words: /\b(altitude|elevation|how high|highest point)\b(?!.*\b(?:sick\w*|medicine|symptoms?)\b)/,
    examples: ['How high does the trek go?', 'What is the maximum altitude of the trek?'],
  },
  {
    id: 'departures',
    ask: 'the departure dates',
    words: /\b(departures?|departing|fixed dates?|available dates?|start dates?|next (?:group|trip|departure|trek)|(?:treks?|trips?|groups?|tours?) (?:that |which )?(?:leaves?|leaving)|seats?|spots? left|join a group)\b/,
    examples: ['When does the next group leave?', 'Which departure dates still have seats?', 'Can I join other people on a group trip?'],
  },
  {
    id: 'difficulty',
    ask: 'how difficult it is',
    words: /\b(difficult\w*|hard|harder|easy|easier|easiest|tough|fit|fitness|strenuous|challenging|beginners?)\b/,
    examples: ['How difficult is the trek?', 'Do I need to be very fit?', 'Is it suitable for beginners?', 'Can an older person or a child do it?'],
  },
  {
    id: 'season',
    ask: 'the best season',
    words: /\b(seasons?|best (?:time|months?)|weather|monsoon|temperatures?|when (?:should|can) (?:i|we) (?:go|come|trek|visit))\b/,
    examples: ['When is the best time to go?', 'What is the weather like on the trek?'],
  },
  {
    id: 'included',
    ask: 'what is included',
    words: /\b(includ\w+|exclud\w+|inclusions?|exclusions?)\b/,
    examples: ['What is included in the package?', 'What does the trip cover and what do I pay extra for?'],
  },
  { id: 'cost', words: /\b(costs?|prices?|how much|expensive|cheap\w*|budget|quote)\b/, examples: ['How much does the trek cost?', 'What is the price per person?'] },
  { id: 'permits', words: /\b(permits?|visas?|tims)\b/, examples: ['Which permits do I need?', 'How do I get a visa for Nepal?'] },
  { id: 'insurance', words: /\b(insurance|insured|evacuation)\b/, examples: ['Do I need travel insurance?'] },
  { id: 'gear', words: /\b(packing|pack|gear|equipment|clothes|clothing|boots)\b/, examples: ['What should I pack for the trek?', 'What equipment do I need?', 'Do I need a down jacket and what shoes should I bring?'] },
  { id: 'payment', pages: ['terms'], words: /\b(deposit|payment|pay|cancel\w*|refunds?)\b/, examples: ['How do I pay for my booking?', 'What is your cancellation policy?', 'Can I get a refund?'] },
  { id: 'team', pages: ['team', 'legal'], words: /\b(guides?|porters?|your team|staff|founders?|owner|licen[cs]e\w*|registered)\b/, examples: ['Who are your guides?', 'Who will lead us?', 'Who runs your company?', 'Are you a licensed company?'] },
  { id: 'health', pages: ['safety'], words: /\b(sick\w*|ams|hape|hace|doctor|medicine|safe|safety)\b/, examples: ['What happens if I get altitude sickness?', 'Is trekking safe?'] },
];

export const topicById = (id) => TOPICS.find((t) => t.id === id) || null;

/** Topic words worth correcting when misspelled. Short words are left out: too many real words are close to them. */
export const TOPIC_WORDS =
  'itinerary itineraries schedule duration altitude elevation departure departures difficult difficulty beginner beginners season seasons weather monsoon temperature included excluded permit permits insurance equipment packing accommodation cancellation refund deposit trekking'.split(' ');
