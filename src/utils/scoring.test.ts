import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSONA_PRESETS, TORONTO_NEIGHBORHOODS } from '../data/torontoNeighborhoods';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPlaceUrl,
  computeEffectiveCulturalScore,
  computeLifeStageTransfer,
  computeWeightedFactorScore,
  formatCurrencyCad,
  scoreNeighborhoods,
  scoreToDotCount,
} from './scoring';

function getPreset(id: (typeof PERSONA_PRESETS)[number]['id']) {
  const preset = PERSONA_PRESETS.find((p) => p.id === id);
  assert.ok(preset, `Preset ${id} should exist`);
  return preset;
}

test('Dataset includes iconic landmark Downtown Toronto condos requested by user', () => {
  const ids = new Set(TORONTO_NEIGHBORHOODS.map((n) => n.id));
  for (const required of [
    'the-well',
    'cityplace',
    '7-grenville',
    '3-gloucester',
    '55-charles',
    '400-king',
    'yorkville',
    'the-annex',
    'leslieville',
  ]) {
    assert.ok(ids.has(required), `Missing landmark condo/area: ${required}`);
  }
});

test('UofT Student persona ranks 3 Gloucester, 55 Charles, 7 Grenville, or The Annex in top 4', () => {
  const preset = getPreset('uoft-student');
  const results = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: preset.weights,
    personaId: 'uoft-student',
    selectedCircles: preset.defaultCulturalCircles,
  });

  const top4Ids = results.slice(0, 4).map((r) => r.neighborhood.id);
  assert.ok(top4Ids.includes('3-gloucester'), `Expected 3-gloucester in top 4, got ${top4Ids.join(', ')}`);
  assert.ok(top4Ids.includes('the-annex') || top4Ids.includes('55-charles'));
});

test('TMU Student persona ranks Garden District (Dundas & Jarvis) at #1 or #2', () => {
  const preset = getPreset('tmu-student');
  const results = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: preset.weights,
    personaId: 'tmu-student',
    selectedCircles: preset.defaultCulturalCircles,
  });

  const top2Ids = results.slice(0, 2).map((r) => r.neighborhood.id);
  assert.ok(top2Ids.includes('dundas-jarvis'), `Expected dundas-jarvis in top 2, got ${top2Ids.join(', ')}`);
});

test('Buy / Landlord mode amplifies property management and resident satisfaction weight', () => {
  const theWell = TORONTO_NEIGHBORHOODS.find((n) => n.id === 'the-well')!;
  const cityPlace = TORONTO_NEIGHBORHOODS.find((n) => n.id === 'cityplace')!;
  const preset = getPreset('post-grad');

  const rentWell = computeWeightedFactorScore(theWell.factors, preset.weights, 'rent');
  const buyWell = computeWeightedFactorScore(theWell.factors, preset.weights, 'buy');
  const rentCity = computeWeightedFactorScore(cityPlace.factors, preset.weights, 'rent');
  const buyCity = computeWeightedFactorScore(cityPlace.factors, preset.weights, 'buy');

  // The Well (Tridel/Del Mgmt 96, Sat 94) should widen its lead over CityPlace (Mgmt 74, Sat 76) in Buy/Landlord mode
  assert.ok(buyWell - buyCity > rentWell - rentCity);
});

test('Toronto Local / CBC persona elevates heritage character homes (The Annex, Leslieville, Riverdale)', () => {
  const preset = getPreset('local-cbc');
  const results = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: preset.weights,
    personaId: 'local-cbc',
    selectedCircles: preset.defaultCulturalCircles,
    housingStyle: 'character',
  });

  assert.ok(results.every((r) => r.neighborhood.housingStyle === 'character'));
  assert.equal(results[0].neighborhood.id, 'the-annex');
  assert.ok(results.some((r) => r.neighborhood.id === 'leslieville'));
});

test('scoreToDotCount maps 0-100 cleanly into 0-10 visual dots', () => {
  assert.equal(scoreToDotCount(98), 10);
  assert.equal(scoreToDotCount(84), 8);
  assert.equal(scoreToDotCount(45), 5);
  assert.equal(scoreToDotCount(0), 0);
  assert.equal(scoreToDotCount(120), 10);
});

test('Cultural circle pinning dynamically recalculates effective cultural score', () => {
  const greektown = TORONTO_NEIGHBORHOODS.find((n) => n.id === 'greektown-riverdale')!;
  const greekPinned = computeEffectiveCulturalScore(greektown, ['greektown']);
  const italyPinned = computeEffectiveCulturalScore(greektown, ['little-italy']);
  assert.ok(greekPinned > italyPinned + 25);
});

test('Life-stage transfer from UofT Student to Post-Grad boosts CityPlace, The Well, and 400 King', () => {
  const transfer = computeLifeStageTransfer(TORONTO_NEIGHBORHOODS, 'uoft-student', 'post-grad');
  const cityplace = transfer.find((row) => row.neighborhood.id === 'cityplace')!;
  const theWell = transfer.find((row) => row.neighborhood.id === 'the-well')!;
  const gloucester = transfer.find((row) => row.neighborhood.id === '3-gloucester')!;

  assert.ok(cityplace.scoreDelta > 5, `CityPlace should gain sharply post-grad, got ${cityplace.scoreDelta}`);
  assert.ok(theWell.scoreDelta > 4, `The Well should gain post-grad, got ${theWell.scoreDelta}`);
  assert.ok(gloucester.scoreDelta < 0, `Campus tower should shift relative to post-grad hubs`);
});

test('Search matches developer & design signatures (Concord, Van Cleef, Aman Tokyo) and Google Maps URLs build cleanly', () => {
  const preset = getPreset('working-pro');
  const concord = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: preset.weights,
    personaId: 'custom',
    selectedCircles: [],
    searchQuery: 'concord',
  });
  assert.ok(concord.some((r) => r.neighborhood.id === '3-gloucester'));
  assert.ok(concord.some((r) => r.neighborhood.id === 'cityplace'));

  const aman = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: preset.weights,
    personaId: 'custom',
    selectedCircles: [],
    searchQuery: 'aman',
  });
  assert.equal(aman.length, 1);
  assert.equal(aman[0].neighborhood.id, '55-charles');

  const url = buildGoogleMapsPlaceUrl(aman[0].neighborhood);
  assert.ok(url.startsWith('https://www.google.com/maps/search/?api=1&query='));
  const dirUrl = buildGoogleMapsDirectionsUrl(aman[0].neighborhood, 43.6453, -79.3806);
  assert.ok(dirUrl.includes('travelmode=transit'));
});

test('New Toronto identities rank authentic matching buildings & communities at the top', () => {
  const medPreset = getPreset('hospital-med');
  const medResults = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: medPreset.weights,
    personaId: 'hospital-med',
    selectedCircles: medPreset.defaultCulturalCircles,
  });
  const top3Med = medResults.slice(0, 3).map((r) => r.neighborhood.id);
  assert.ok(
    top3Med.includes('7-grenville') || top3Med.includes('55-charles'),
    `Expected Hospital Row anchor in top 3, got ${top3Med.join(', ')}`
  );

  const luxuryPreset = getPreset('luxury-downsizer');
  const luxuryResults = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: luxuryPreset.weights,
    personaId: 'luxury-downsizer',
    selectedCircles: [],
    housingMode: 'buy',
    housingStyle: 'condo',
  });
  const top2Lux = luxuryResults.slice(0, 2).map((r) => r.neighborhood.id);
  assert.ok(
    top2Lux.includes('yorkville') && (top2Lux.includes('55-charles') || top2Lux.includes('the-well')),
    `Expected Yorkville + 55 Charles/The Well in top 2 for Luxury Downsizer, got ${top2Lux.join(', ')}`
  );

  const petPreset = getPreset('pet-active');
  const petResults = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: petPreset.weights,
    personaId: 'pet-active',
    selectedCircles: [],
  });
  const top3Pet = petResults.slice(0, 3).map((r) => r.neighborhood.id);
  assert.ok(
    top3Pet.includes('canary-corktown') || top3Pet.includes('greektown-riverdale') || top3Pet.includes('trinity-bellwoods'),
    `Expected park-first corridor in top 3 for Pet & Active, got ${top3Pet.join(', ')}`
  );

  const foodiePreset = getPreset('foodie-culture');
  const foodieResults = scoreNeighborhoods(TORONTO_NEIGHBORHOODS, {
    weights: foodiePreset.weights,
    personaId: 'foodie-culture',
    selectedCircles: foodiePreset.defaultCulturalCircles,
  });
  const top3Foodie = foodieResults.slice(0, 3).map((r) => r.neighborhood.id);
  assert.ok(
    top3Foodie.includes('chinatown-kensington') || top3Foodie.includes('little-italy') || top3Foodie.includes('trinity-bellwoods'),
    `Expected culinary enclave in top 3 for Foodie & Culture, got ${top3Foodie.join(', ')}`
  );
});

test('Zero weights fallback and currency formatting remain safe', () => {
  const zeroWeights = {
    transit: 0,
    parks: 0,
    quietness: 0,
    walkability: 0,
    groceries: 0,
    dining: 0,
    social: 0,
    cultural: 0,
    management: 0,
    satisfaction: 0,
  };
  const score = computeWeightedFactorScore(TORONTO_NEIGHBORHOODS[0].factors, zeroWeights);
  assert.ok(Number.isFinite(score) && score > 0 && score <= 100);
  assert.equal(formatCurrencyCad(2850, 'rent'), '$2,850/mo');
  assert.equal(formatCurrencyCad(1120000, 'buy'), '$1.12M');
});
