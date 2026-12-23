#!/usr/bin/env node
/**
 * Lightweight JSON-LD shape checks for CI.
 * Validates required @context/@type and TouristTrip fields used on trek pages.
 */
const samples = [
  {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: 'Everest Base Camp Trek',
    description: 'Classic Nepal trek',
    provider: { '@type': 'TravelAgency', name: 'Yatra Himalaya' },
  },
];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

for (const doc of samples) {
  assert(doc['@context'] === 'https://schema.org', 'missing @context');
  assert(typeof doc['@type'] === 'string' && doc['@type'], 'missing @type');
  assert(typeof doc.name === 'string' && doc.name.length > 0, 'missing name');
  if (doc['@type'] === 'TouristTrip') {
    assert(doc.provider?.['@type'] === 'TravelAgency', 'TouristTrip needs TravelAgency provider');
  }
}

console.log('OK json-ld samples valid');
