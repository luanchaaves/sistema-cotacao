import assert from 'node:assert/strict';
import { calculateQuote } from '../src/lib/calculator';
import { syncOriginCacheFingerprint, calculateDrivingDistance } from '../src/lib/distance';
import type { CompanySetting, ServiceItem, ComboItem, CharacterItem } from '../src/lib/types';

const baseSetting: CompanySetting = {
  id: 'default',
  companyName: 'Robô LED Partner',
  originCep: '37600-000',
  originStreet: 'Rua Coronel Lambert',
  originNumber: '611',
  originComplement: '',
  originNeighborhood: 'Centro',
  originCity: 'Cambui',
  originState: 'MG',
  originLat: -22.6122,
  originLng: -46.0575,
  vehicleConsumptionKmL: 10,
  gasPricePerLiter: 7,
  displacementMarginFixed: 30,
  minShippingPrice: 50,
  whatsappPhone: '5511919973647',
  instagramUrl: '',
  linktreeUrl: '',
  maxEventsPerDay: 2,
};

const services: ServiceItem[] = [
  {
    id: 'svc-robo',
    name: 'Robô LED',
    slug: 'robo-led',
    price: 1200,
    priceType: 'hourly',
    category: 'attraction',
    isActive: true,
    order: 1,
  },
  {
    id: 'svc-chars',
    name: 'Personagens Vivos',
    slug: 'personagens',
    price: 450,
    priceType: 'hourly',
    category: 'character',
    isActive: true,
    order: 2,
  },
];

const combos: ComboItem[] = [];

const characters: CharacterItem[] = [
  {
    id: 'char-1',
    name: 'Hulk',
    slug: 'hulk',
    category: 'Super-heróis',
    price: 620,
    isActive: true,
    order: 1,
  },
  {
    id: 'char-2',
    name: 'Stitch',
    slug: 'stitch',
    category: 'Infantil',
    price: 530,
    isActive: true,
    order: 2,
  },
];

// 1. Individual character pricing test (multi-character + 2h duration)
const quote = calculateQuote({
  setting: baseSetting,
  allServices: services,
  allCombos: combos,
  allCharacters: characters,
  selectedComboId: null,
  selectedServicesMap: {
    'svc-chars': { selected: true, durationHours: 2 },
  },
  selectedCharacterNames: ['Hulk', 'Stitch'],
  distanceOneWayKm: 150,
  manualTollAmount: 40,
  generalDurationHours: 2,
});

// Expected: (620 + 530) * 2 = 2300 (NOT generic 450 * 2 * 2 = 1800)
assert.equal(quote.servicesSubtotal, 2300, 'Must use individual character prices instead of generic 450');
assert.equal(quote.shipping.distanceTotalKm, 300);
assert.equal(quote.shipping.fuelCost, 210);
assert.equal(quote.shipping.finalShipping, 280); // 210 fuel + 30 margin + 40 tolls
assert.equal(quote.totalAmount, 2580);

// 2. Cache fingerprint invalidation test
assert.equal(syncOriginCacheFingerprint('fp-sbc'), false);
assert.equal(syncOriginCacheFingerprint('fp-sbc'), false);
assert.equal(syncOriginCacheFingerprint('fp-cambui'), true);

// 3. Real OSRM driving distance test: Cambui/MG -> Sao Bernardo do Campo/SP
const routeSbc = await calculateDrivingDistance(-22.6122, -46.0575, -23.6914, -46.5646);
assert.equal(routeSbc.isEstimated, false, 'OSRM route must not be estimated fallback');
assert.ok(routeSbc.distanceKm > 120 && routeSbc.distanceKm < 220, `Unexpected Cambui->SBC km: ${routeSbc.distanceKm}`);

console.log('VERIFICADO:', {
  servicesSubtotal: quote.servicesSubtotal,
  finalShipping: quote.shipping.finalShipping,
  totalAmount: quote.totalAmount,
  cambuiToSbcKm: routeSbc.distanceKm,
  cambuiToSbcMin: routeSbc.durationMinutes,
});
