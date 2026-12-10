import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatThousandDigits,
  parseThousandDigitsInput,
  applyDependentsCountQuota,
  toggleFamilyRelationQuota,
  maskAndBlurName,
  maskEmail,
  splitRealVsDummyTenants,
} from '../dataminingInputHelpers.ts';
import {
  INDONESIA_LOCATION_PRESETS,
  type KostKuPropertyItem,
  computeHaversineKm,
  findNearbyKostkuProperties,
  isGoogleMapsShortUrl,
  parseGoogleMapsInput,
  resolveNearestLocationPreset,
} from '../dataminingEngine.ts';

describe('formatThousandDigits', () => {
  it('formats standard Rupiah amounts with dot separators', () => {
    assert.equal(formatThousandDigits(1000), '1.000');
    assert.equal(formatThousandDigits(1000000), '1.000.000');
    assert.equal(formatThousandDigits(1500000), '1.500.000');
    assert.equal(formatThousandDigits(185000), '185.000');
  });

  it('rounds floats cleanly before formatting so decimals do not inflate digits', () => {
    assert.equal(formatThousandDigits(18415.0), '18.415');
    assert.equal(formatThousandDigits(16250.6), '16.251');
  });

  it('handles zero, empty, and leading zeros safely', () => {
    assert.equal(formatThousandDigits(0), '0');
    assert.equal(formatThousandDigits('', false), '0');
    assert.equal(formatThousandDigits('', true), '');
    assert.equal(formatThousandDigits('0001000'), '1.000');
    assert.equal(formatThousandDigits('Rp 2.500.000'), '2.500.000');
  });
});

describe('parseThousandDigitsInput', () => {
  it('strips non-digits and clamps to max without corrupting intermediate zero-min typing', () => {
    assert.deepEqual(parseThousandDigitsInput('1.000.000', 0, 25000000), {
      digits: '1000000',
      numericVal: 1000000,
    });
    assert.deepEqual(parseThousandDigitsInput('99.000.000', 0, 25000000), {
      digits: '25000000',
      numericVal: 25000000,
    });
    assert.deepEqual(parseThousandDigitsInput('', 0, 25000000), {
      digits: '',
      numericVal: 0,
    });
  });
});

describe('Smart Dependents & Family Relation Checkbox Quota', () => {
  it('auto-bumps Dependents_Count to 1 when checking a relation from 0', () => {
    const start = {
      Dependents_Count: 0,
      Support_Own_Family: 0,
      Support_InLaw_Family: 0,
      Support_Distant_Family: 0,
    };
    const next = toggleFamilyRelationQuota(start, 'Support_Own_Family');
    assert.equal(next.Dependents_Count, 1);
    assert.equal(next.Support_Own_Family, 1);
    assert.equal(next.Support_InLaw_Family, 0);
  });

  it('prevents checking more relation checkboxes than Dependents_Count allows', () => {
    const twoDeps = {
      Dependents_Count: 2,
      Support_Own_Family: 1,
      Support_InLaw_Family: 1,
      Support_Distant_Family: 0,
    };
    const blocked = toggleFamilyRelationQuota(twoDeps, 'Support_Distant_Family');
    assert.equal(blocked.Support_Distant_Family, 0);
    assert.deepEqual(blocked, twoDeps);

    // Unchecking one frees quota for another
    const unchecked = toggleFamilyRelationQuota(twoDeps, 'Support_Own_Family');
    assert.equal(unchecked.Support_Own_Family, 0);
    const swapped = toggleFamilyRelationQuota(unchecked, 'Support_Distant_Family');
    assert.equal(swapped.Support_Distant_Family, 1);
  });

  it('trims excess relation checkboxes cleanly when Dependents_Count decreases', () => {
    const threeDeps = {
      Dependents_Count: 3,
      Support_Own_Family: 1,
      Support_InLaw_Family: 1,
      Support_Distant_Family: 1,
    };
    const downToOne = applyDependentsCountQuota(threeDeps, 1);
    assert.equal(downToOne.Dependents_Count, 1);
    assert.equal(downToOne.Support_Own_Family, 1);
    assert.equal(downToOne.Support_InLaw_Family, 0);
    assert.equal(downToOne.Support_Distant_Family, 0);

    const downToZero = applyDependentsCountQuota(threeDeps, 0);
    assert.equal(downToZero.Dependents_Count, 0);
    assert.equal(downToZero.Support_Own_Family, 0);
    assert.equal(downToZero.Support_InLaw_Family, 0);
    assert.equal(downToZero.Support_Distant_Family, 0);
  });
});

describe('Real/Dummy Data Split & Tester Name Privacy Masking', () => {
  it('fully censors tester names and emails with zero readable PII letters', () => {
    assert.equal(maskAndBlurName('Oscar Herdian Wijaya'), '█████ ███████ ██████');
    assert.equal(maskAndBlurName('Budi'), '████');
    assert.equal(maskAndBlurName(''), '██████ ██████');
    assert.equal(maskEmail('oscarwijaya156@gmail.com'), '•••••@••••.███');
    assert.equal(maskEmail('-'), '-');
  });

  it('splits real, dummy, and tester/QA accounts cleanly', () => {
    const sample = [
      { id: 1, is_real_verified: true, name: 'Real User', email: 'real@kostku.id' },
      { id: 2, is_real_verified: false, name: 'Annisa Rahmawati', email: 'penghuni@kostku.id' },
      { id: 3, is_real_verified: false, name: 'Budi Test Tenant', email: 'test.tenant@gmail.com' },
      { id: 4, is_real_verified: false, name: 'Pemilik Kode Referral', email: 'ref@example.com' },
    ];
    const { realTenants, dummyTenants, testerTenants } = splitRealVsDummyTenants(sample);
    assert.deepEqual(
      realTenants.map((r) => r.id),
      [1]
    );
    assert.deepEqual(
      dummyTenants.map((r) => r.id),
      [2]
    );
    assert.deepEqual(
      testerTenants.map((r) => r.id),
      [3, 4]
    );
  });
});

describe('Google Maps URL / Coordinate Parser & Regional Hub Resolver', () => {
  it('parses Google Maps @lat,lng, ?q=, !3d!4d, and raw coordinate strings cleanly', () => {
    assert.deepEqual(
      parseGoogleMapsInput('https://www.google.com/maps/place/Monas/@-6.1753924,106.8271528,17z'),
      { lat: -6.1753924, lng: 106.8271528 }
    );
    assert.deepEqual(parseGoogleMapsInput('https://maps.google.com/?q=-7.2575,112.7521'), {
      lat: -7.2575,
      lng: 112.7521,
    });
    assert.deepEqual(
      parseGoogleMapsInput('https://www.google.com/maps/place/UGM/data=!3d-7.7713!4d110.3775'),
      { lat: -7.7713, lng: 110.3775 }
    );
    assert.deepEqual(parseGoogleMapsInput('-6.9826, 110.4091'), { lat: -6.9826, lng: 110.4091 });
    assert.equal(parseGoogleMapsInput('Jalan Pemuda Semarang'), null);
    assert.equal(isGoogleMapsShortUrl('https://maps.app.goo.gl/abc123'), true);
    assert.equal(isGoogleMapsShortUrl('https://goo.gl/maps/xyz987'), true);
    assert.equal(isGoogleMapsShortUrl('https://evil.example.com/maps'), false);
  });

  it('resolves nearest Indonesian UMK & Bapanas province preset by coordinates', () => {
    const jkt = resolveNearestLocationPreset(-6.2, 106.82, 'Thamrin Jakarta');
    assert.equal(jkt.key, 'jakarta');
    assert.equal(jkt.province_id, 11);
    assert.equal(jkt.umk_2026, 5729876);

    const sby = resolveNearestLocationPreset(-7.26, 112.74);
    assert.equal(sby.key, 'surabaya');
    assert.equal(sby.province_id, 15);
    assert.equal(INDONESIA_LOCATION_PRESETS[0].key, 'semarang');
  });

  it('filters real KostKu DB properties by real Haversine distance without inventing prices', () => {
    const sample: KostKuPropertyItem[] = [
      {
        uid: 'KOST-OJN64X',
        kost_name: 'Kostku Residence Udinus',
        city: 'Semarang',
        address: 'Jl. Imam Bonjol No. 207',
        lat: -6.9826,
        lng: 110.4091,
        gmaps_url: 'https://maps.google.com/?q=-6.9826,110.4091',
        source_db: 'db.json (Produksi)',
        is_production: true,
        room_count: 4,
        prices_idr: [1450000, 1500000, 1550000, 1750000],
        min_price_idr: 1450000,
        max_price_idr: 1750000,
      },
      {
        uid: 'KOST-JAKSEL-01',
        kost_name: 'Kost Taman Sukun Co-Living',
        city: 'Jakarta',
        address: 'Jl. Tebet Barat Dalam Raya No. 42',
        lat: -6.2383,
        lng: 106.8532,
        gmaps_url: 'https://maps.google.com/?q=-6.2383,106.8532',
        source_db: 'demo_db.json (Mitra)',
        is_production: false,
        room_count: 4,
        prices_idr: [2400000, 2600000, 2800000],
        min_price_idr: 2400000,
        max_price_idr: 2800000,
      },
    ];
    assert.ok(computeHaversineKm(-6.9826, 110.4091, -6.2383, 106.8532) > 350);
    const nearSemarang = findNearbyKostkuProperties(sample, -6.9826, 110.4091, 35);
    assert.equal(nearSemarang.length, 1);
    assert.equal(nearSemarang[0].uid, 'KOST-OJN64X');
    const nearMedan = findNearbyKostkuProperties(sample, 3.5952, 98.6722, 35);
    assert.equal(nearMedan.length, 0);
  });
});
