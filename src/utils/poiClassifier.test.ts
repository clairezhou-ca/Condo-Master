import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyDiningPoi,
  classifyGroceryPoi,
  getCondoEmphasis,
  getPoiEmphasis,
  normalizePriceLevel,
} from './poiClassifier';

test('Dining classifier tags Michelin-recognized and VERY_EXPENSIVE venues into michelin-luxury tier', () => {
  const alo = classifyDiningPoi(
    {
      id: 'p1',
      displayName: 'Alo Restaurant',
      priceLevel: 'VERY_EXPENSIVE',
      primaryType: 'french_restaurant',
      rating: 4.8,
      userRatingCount: 1800,
      lat: 43.6485,
      lng: -79.3958,
    },
    43.6431,
    -79.3965
  );
  assert.equal(alo.tier, 'michelin-luxury');
  assert.equal(alo.isMichelinRecognized, true);
  assert.equal(alo.priceLevelLabel, '$$$$');
  assert.ok(alo.cuisineOrMarketTag.includes('Michelin'));

  const upscale = classifyDiningPoi(
    {
      id: 'p2',
      displayName: 'King West Steakhouse',
      priceLevel: 'EXPENSIVE',
      primaryType: 'steak_house',
      rating: 4.5,
      lat: 43.645,
      lng: -79.394,
    },
    43.6431,
    -79.3965
  );
  assert.equal(upscale.tier, 'upscale');
  assert.equal(upscale.priceLevelLabel, '$$$');

  const koreanCasual = classifyDiningPoi(
    {
      id: 'p3',
      displayName: 'Buk Chang Dong Soon Tofu',
      priceLevel: 'INEXPENSIVE',
      primaryType: 'korean_restaurant',
      rating: 4.6,
      lat: 43.6645,
      lng: -79.415,
    },
    43.6695,
    -79.4048
  );
  assert.equal(koreanCasual.tier, 'casual');
  assert.equal(koreanCasual.cuisineOrMarketTag, 'Korean');
});

test('Grocery classifier distinguishes Organic/Luxury, Korean/Asian, Artisanal, and Everyday markets', () => {
  const wholeFoods = classifyGroceryPoi(
    {
      id: 'g1',
      displayName: 'Whole Foods Market',
      primaryType: 'grocery_store',
      lat: 43.6712,
      lng: -79.3942,
    },
    43.6708,
    -79.3912
  );
  assert.equal(wholeFoods.tier, 'organic-luxury');

  const patCentral = classifyGroceryPoi(
    {
      id: 'g2',
      displayName: 'PAT Central Market',
      primaryType: 'asian_grocery_store',
      lat: 43.6642,
      lng: -79.4163,
    },
    43.6695,
    -79.4048
  );
  assert.equal(patCentral.tier, 'korean-asian');
  assert.equal(patCentral.cuisineOrMarketTag, 'Korean Market');

  const luckyMoose = classifyGroceryPoi(
    {
      id: 'g3',
      displayName: 'Lucky Moose Food Mart',
      primaryType: 'grocery_store',
      lat: 43.6537,
      lng: -79.3947,
    },
    43.6534,
    -79.3992
  );
  assert.equal(luckyMoose.tier, 'korean-asian');

  const loblaws = classifyGroceryPoi(
    {
      id: 'g4',
      displayName: 'Loblaws Carlton Street',
      primaryType: 'supermarket',
      lat: 43.6621,
      lng: -79.3802,
    },
    43.6621,
    -79.3848
  );
  assert.equal(loblaws.tier, 'everyday');

  const stLawrence = classifyGroceryPoi(
    {
      id: 'g5',
      displayName: 'St. Lawrence Market',
      primaryType: 'market',
      lat: 43.6487,
      lng: -79.3715,
    },
    43.649,
    -79.3765
  );
  assert.equal(stLawrence.tier, 'artisanal');
});

test('Spotlight emphasis highlights clicked icon and dims all other icons into the background', () => {
  const activePoi = getPoiEmphasis({
    poiId: 'poi-1',
    spotlightPoiId: 'poi-1',
    isMichelin: false,
  });
  const bgPoi = getPoiEmphasis({
    poiId: 'poi-2',
    spotlightPoiId: 'poi-1',
    isMichelin: true,
  });
  assert.equal(activePoi.opacity, 1);
  assert.equal(activePoi.isSpotlight, true);
  assert.ok(activePoi.zIndex > bgPoi.zIndex);
  assert.ok(bgPoi.opacity <= 0.4);

  const selectedCondo = getCondoEmphasis({
    condoId: 'the-well',
    selectedCondoId: 'the-well',
    focusLayer: 'dining',
    spotlightPoiId: null,
    isTop3: true,
  });
  const backgroundCondo = getCondoEmphasis({
    condoId: 'cityplace',
    selectedCondoId: 'the-well',
    focusLayer: 'dining',
    spotlightPoiId: null,
    isTop3: true,
  });
  assert.equal(selectedCondo.opacity, 1);
  assert.ok(backgroundCondo.opacity < 0.3);
});

test('normalizePriceLevel handles both string enums and numeric price levels safely', () => {
  assert.equal(normalizePriceLevel('PRICE_LEVEL_VERY_EXPENSIVE'), 4);
  assert.equal(normalizePriceLevel('EXPENSIVE'), 3);
  assert.equal(normalizePriceLevel('MODERATE'), 2);
  assert.equal(normalizePriceLevel('INEXPENSIVE'), 1);
  assert.equal(normalizePriceLevel(4), 4);
  assert.equal(normalizePriceLevel(undefined), 0);

  // Michelin Bib Gourmand (moderate price) keeps true $$ badge while highlighted in Michelin tier
  const pai = classifyDiningPoi(
    {
      id: 'pai-1',
      displayName: 'PAI',
      priceLevel: 'PRICE_LEVEL_MODERATE',
      primaryType: 'thai_restaurant',
      rating: 4.6,
      lat: 43.6478,
      lng: -79.3886,
    },
    43.6431,
    -79.3965
  );
  assert.equal(pai.isMichelinRecognized, true);
  assert.equal(pai.tier, 'michelin-luxury');
  assert.equal(pai.priceLevelLabel, '$$');
});
