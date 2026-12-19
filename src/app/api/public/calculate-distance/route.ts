import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensureDatabaseSeeded } from '@/lib/seed';
import { fetchAddressByCep, geocodeAddress, calculateDrivingDistance, syncOriginCacheFingerprint } from '@/lib/distance';
import { calculateShippingBreakdown } from '@/lib/calculator';
import { getEffectiveSetting } from '@/lib/central-setting';

export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseSeeded();
    const body = await req.json();

    const {
      cep,
      street,
      number,
      neighborhood,
      city,
      state,
      destLat,
      destLng,
      manualTollAmount = 0,
    } = body;

    let setting;
    try {
      setting = await getEffectiveSetting({ strict: Boolean(process.env.CENTRAL_API_URL) });
    } catch (settingErr: any) {
      return NextResponse.json(
        { error: 'Não foi possível validar as regras de frete e parâmetros operacionais junto à plataforma central. Tente novamente em instantes.' },
        { status: 503 }
      );
    }
    if (!setting) {
      return NextResponse.json({ error: 'Configurações de origem não encontradas' }, { status: 500 });
    }

    let targetLat = typeof destLat === 'number' ? destLat : null;
    let targetLng = typeof destLng === 'number' ? destLng : null;
    let resolvedAddress = '';

    // If coordinates are not given, attempt fast CEP lookup or geocode
    if (targetLat === null || targetLng === null) {
      if (cep && typeof cep === 'string' && cep.replace(/\D/g, '').length === 8) {
        const cepData = await fetchAddressByCep(cep);
        if (cepData && cepData.lat && cepData.lng) {
          targetLat = cepData.lat;
          targetLng = cepData.lng;
          resolvedAddress = `${cepData.logradouro || street || ''}, ${neighborhood || cepData.bairro || ''}, ${city || cepData.localidade} - ${state || cepData.uf}`;
        }
      }

      if (targetLat === null || targetLng === null) {
        const queryParts = [street, number, neighborhood, city, state, 'Brasil'].filter(Boolean);
        const query = queryParts.join(', ');

        const geoResult = await geocodeAddress(query);
        if (geoResult) {
          targetLat = geoResult.lat;
          targetLng = geoResult.lng;
          resolvedAddress = geoResult.displayName;
        } else if (city && state) {
          // Fallback geocode city
          const cityGeo = await geocodeAddress(`${city}, ${state}, Brasil`);
          if (cityGeo) {
            targetLat = cityGeo.lat;
            targetLng = cityGeo.lng;
            resolvedAddress = `${city} - ${state}`;
          }
        }
      }
    }

    if (targetLat === null || targetLng === null) {
      return NextResponse.json(
        {
          error: 'Não foi possível localizar as coordenadas do endereço informado. Verifique o CEP, Cidade e Estado.',
        },
        { status: 400 }
      );
    }

    const originFingerprint = [
      setting.originCep || '',
      setting.originStreet || '',
      setting.originNumber || '',
      setting.originCity || '',
      setting.originState || '',
    ].map((s) => s.trim().toLowerCase()).join('|');

    syncOriginCacheFingerprint(originFingerprint);

    let effectiveOriginLat = setting.originLat;
    let effectiveOriginLng = setting.originLng;

    // Safeguard: se as coordenadas persistidas ainda estiverem nos valores padrão legados de SBC mas a cidade for outra,
    // geocodifica a origem oficial dinamicamente sem exigir rebuild do container.
    const isLegacySbcCoords =
      (Math.abs(effectiveOriginLat - -23.7) < 0.015 && Math.abs(effectiveOriginLng - -46.55) < 0.025) ||
      (Math.abs(effectiveOriginLat - -23.6914) < 0.015 && Math.abs(effectiveOriginLng - -46.5646) < 0.025);
    const originIsSbc = /s[aã]o\s+bernardo/i.test(setting.originCity || '');

    if (!Number.isFinite(effectiveOriginLat) || !Number.isFinite(effectiveOriginLng) || (isLegacySbcCoords && !originIsSbc)) {
      const originQuery = [setting.originStreet, setting.originNumber, setting.originCity, setting.originState, 'Brasil'].filter(Boolean).join(', ');
      const originGeo = (await geocodeAddress(originQuery)) || (await geocodeAddress(`${setting.originCity}, ${setting.originState}, Brasil`));
      if (!originGeo) {
        return NextResponse.json(
          { error: `Não foi possível geocodificar o endereço de origem configurado (${setting.originCity}/${setting.originState}).` },
          { status: 503 }
        );
      }
      effectiveOriginLat = originGeo.lat;
      effectiveOriginLng = originGeo.lng;
    }

    // Calculate driving route from verified official origin
    let route;
    try {
      route = await calculateDrivingDistance(
        effectiveOriginLat,
        effectiveOriginLng,
        targetLat,
        targetLng
      );
    } catch (routeErr: any) {
      return NextResponse.json(
        { error: routeErr?.message || 'Serviço de rotas temporariamente indisponível. Tente recalcular em instantes.' },
        { status: 503 }
      );
    }

    const shipping = calculateShippingBreakdown({
      distanceOneWayKm: route.distanceKm,
      consumptionKmL: setting.vehicleConsumptionKmL,
      gasPricePerLiter: setting.gasPricePerLiter,
      displacementMarginFixed: setting.displacementMarginFixed,
      tollsCost: Number(manualTollAmount) || 0,
      minShippingPrice: setting.minShippingPrice,
    });

    return NextResponse.json({
      success: true,
      originFingerprint,
      origin: {
        address: `${setting.originStreet}, ${setting.originNumber} - ${setting.originCity} - ${setting.originState}`,
        city: setting.originCity,
        state: setting.originState,
        lat: effectiveOriginLat,
        lng: effectiveOriginLng,
      },
      destination: {
        address: resolvedAddress || `${street || ''} ${number || ''}, ${city} - ${state}`,
        city: city || '',
        state: state || '',
        lat: targetLat,
        lng: targetLng,
      },
      distanceOneWayKm: route.distanceKm,
      distanceTotalKm: shipping.distanceTotalKm,
      durationMinutes: route.durationMinutes,
      isEstimated: route.isEstimated,
      shipping,
    });
  } catch (err: any) {
    console.error('Error calculating distance:', err);
    return NextResponse.json(
      { error: 'Erro ao calcular distância e frete', details: err.message },
      { status: 500 }
    );
  }
}
