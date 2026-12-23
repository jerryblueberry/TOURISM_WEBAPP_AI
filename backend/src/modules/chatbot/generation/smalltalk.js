/**
 * Fast-path greetings / thanks — skip RAG empty-fallback (which sounds like an inquiry pitch).
 */

const GREETING_RE =
  /^(hi|hii+|hello|hey|hey there|hiya|yo|namaste|namaskar|good\s*(morning|afternoon|evening)|hola|howdy)[\s!.?]*$/i;

const THANKS_RE =
  /^(thanks|thank you|thankyou|thx|ty|cheers|much appreciated)[\s!.?]*$/i;

const BYE_RE =
  /^(bye|goodbye|good bye|see you|see ya|take care)[\s!.?]*$/i;

export function looksLikeGreeting(text) {
  return GREETING_RE.test(String(text || '').trim());
}

export function looksLikeThanks(text) {
  return THANKS_RE.test(String(text || '').trim());
}

export function looksLikeBye(text) {
  return BYE_RE.test(String(text || '').trim());
}

export function looksLikeSmalltalk(text) {
  return looksLikeGreeting(text) || looksLikeThanks(text) || looksLikeBye(text);
}

export function buildSmalltalkReply(question) {
  const t = String(question || '').trim();

  if (looksLikeThanks(t)) {
    return {
      answer:
        "You're very welcome! Happy to help anytime — ask about a trek, seasons, or book a visit to our Kathmandu office.",
      sources: [],
      confidence: 'high',
      suggestedFollowUps: [
        'Best trek for beginners?',
        'Where is your office?',
        'Book an office visit',
      ],
      agent: { intent: 'smalltalk', kind: 'thanks' },
    };
  }

  if (looksLikeBye(t)) {
    return {
      answer:
        'Safe travels — and namaste from Kathmandu. Come back anytime if you need trek advice or want to plan with us.',
      sources: [],
      confidence: 'high',
      suggestedFollowUps: ['Best trek for beginners?', 'Office hours?'],
      agent: { intent: 'smalltalk', kind: 'bye' },
    };
  }

  // Default: greeting / welcome
  return {
    answer:
      "Namaste — welcome to **Yatra Himalaya**! I'm your trek assistant in Kathmandu.\n\nI can help with difficulty, seasons, itineraries, or booking an office visit. What would you like to explore?",
    sources: [],
    confidence: 'high',
    suggestedFollowUps: [
      'Best trek for beginners?',
      'Where is your office?',
      'Book an office visit',
    ],
    agent: { intent: 'smalltalk', kind: 'greeting' },
  };
}
