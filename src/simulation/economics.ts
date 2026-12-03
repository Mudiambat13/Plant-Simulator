import { SimulationState } from '../types/simulation';
import { createDefaultFullPlantState } from './defaultState';

export interface EconomicAssumptions {
  cuPriceUsdPerTonne: number;
  coPriceUsdPerTonne: number;
  coPayabilityPct: number;
  powerPriceUsdPerMwh: number;
  acidPriceUsdPerTonne: number;
  limePriceUsdPerTonne: number;
  limestonePriceUsdPerTonne: number;
  smbsPriceUsdPerTonne: number;
  mgoPriceUsdPerTonne: number;
  so2PriceUsdPerTonne: number;
  flocculantPriceUsdPerKg: number;
  sxOrganicPriceUsdPerKg: number;
  rawWaterPriceUsdPerM3: number;
  operatingHoursPerYear: number;
}

export const DEFAULT_ECONOMIC_ASSUMPTIONS: EconomicAssumptions = {
  cuPriceUsdPerTonne: 9200,
  coPriceUsdPerTonne: 26500,
  coPayabilityPct: 72,
  powerPriceUsdPerMwh: 75,
  acidPriceUsdPerTonne: 145,
  limePriceUsdPerTonne: 165,
  limestonePriceUsdPerTonne: 45,
  smbsPriceUsdPerTonne: 580,
  mgoPriceUsdPerTonne: 420,
  so2PriceUsdPerTonne: 390,
  flocculantPriceUsdPerKg: 3.8,
  sxOrganicPriceUsdPerKg: 9.5,
  rawWaterPriceUsdPerM3: 0.65,
  operatingHoursPerYear: 8000,
};

export interface CostLineItem {
  id: string;
  unitCode: string;
  labelFr: string;
  labelEn: string;
  consumptionRate: string;
  costUsdPerHour: number;
  sharePct: number;
  category: 'reagents' | 'energy' | 'water';
}

export interface WashTradeoffPoint {
  washRatio: number;
  cuRecoveryPct: number;
  coRecoveryPct: number;
  extraCuRevenueUsdH: number;
  extraCoRevenueUsdH: number;
  extraWaterAndLimeCostUsdH: number;
  netGainVsBaseUsdH: number;
}

export interface TechnoEconomicBreakdown {
  cuRevenueUsdH: number;
  coRevenueUsdH: number;
  totalRevenueUsdH: number;
  totalRevenueUsdDay: number;

  totalOpexUsdH: number;
  totalOpexUsdDay: number;
  reagentsCostUsdH: number;
  energyCostUsdH: number;
  waterCostUsdH: number;

  netMarginUsdH: number;
  netMarginUsdDay: number;
  annualizedMarginMUsd: number;
  marginPct: number;

  opexPerTonneRomUsd: number;
  revenuePerTonneRomUsd: number;
  marginPerTonneRomUsd: number;
  cashCostPerLbCuNetCoUsd: number;

  waterReclaimSavingsUsdH: number;
  waterReclaimSavingsUsdDay: number;
  romThroughputTph: number;

  costItems: CostLineItem[];
  washTradeoffCurve: WashTradeoffPoint[];
}

export function calculateTechnoEconomics(
  state: SimulationState,
  assumptions: EconomicAssumptions = DEFAULT_ECONOMIC_ASSUMPTIONS
): TechnoEconomicBreakdown {
  const fp = state.fullPlant;
  const defaults = createDefaultFullPlantState();
  const flot = fp.flotation ?? defaults.flotation!;
  const leaching = fp.leaching;
  const sx = fp.sx;
  const ew = fp.ew;
  const feMn = fp.ironMnRemoval ?? defaults.ironMnRemoval!;
  const cobalt = fp.cobalt;
  const coFilt = fp.cobaltFiltration ?? defaults.cobaltFiltration!;
  const wtp = fp.waterTreatment ?? defaults.waterTreatment;
  const pondsState = fp.solutionPonds ?? defaults.solutionPonds;
  const neutBalance = state.neutralizationSection.speciesBalance;

  const romThroughputTph = Math.max(0.1, flot.romSolidsTph > 0 ? flot.romSolidsTph : state.inputs.feedSolidsTph);

  // 1. Revenues ($/h)
  const purityFactor = ew.cathodePurityPct >= 99.99 ? 1.0 : 0.985;
  const cuRevenueUsdH = ew.cathodeCuProductionTph * assumptions.cuPriceUsdPerTonne * purityFactor;
  const coRevenueUsdH =
    cobalt.coMetalProductionTph *
    assumptions.coPriceUsdPerTonne *
    (Math.max(0, Math.min(100, assumptions.coPayabilityPct)) / 100);
  const totalRevenueUsdH = cuRevenueUsdH + coRevenueUsdH;
  const totalRevenueUsdDay = totalRevenueUsdH * 24;

  // 2. Operating Costs ($/h)
  const acidTph = leaching.acidConsumptionKgH / 1000;
  const acidCost = acidTph * assumptions.acidPriceUsdPerTonne;

  const neutDryLimeTph = neutBalance.totalDryLimeKgH / 1000;
  const feMnLimeTph = (feMn.limeDosingKgH ?? 0) / 1000;
  const totalLimeTph = neutDryLimeTph + feMnLimeTph;
  const limeCost = totalLimeTph * assumptions.limePriceUsdPerTonne;

  const limestoneTph = (feMn.limestoneDosingKgH ?? 0) / 1000;
  const limestoneCost = limestoneTph * assumptions.limestonePriceUsdPerTonne;

  const smbsTph = leaching.smbsDosingKgH / 1000;
  const smbsCost = smbsTph * assumptions.smbsPriceUsdPerTonne;

  const coPrecipTph = cobalt.reagentConsumptionKgH / 1000;
  const coPrecipUnitPrice =
    cobalt.reagentType === 'MgO' ? assumptions.mgoPriceUsdPerTonne : assumptions.limePriceUsdPerTonne;
  const coPrecipCost = coPrecipTph * coPrecipUnitPrice;

  const so2Tph = (feMn.so2AirDosingKgH ?? 0) / 1000;
  const so2Cost = so2Tph * assumptions.so2PriceUsdPerTonne;

  const wtpFlocKgH = (wtp.totalWtpInflowM3h * wtp.flocculantDosingPpm) / 1000;
  const totalFlocKgH = state.inputs.flocculantTotalKgH + wtpFlocKgH;
  const flocCost = totalFlocKgH * assumptions.flocculantPriceUsdPerKg;

  const paxKgH = flot.flotationEnabled ? (flot.romSolidsTph * flot.collectorDosingGpt) / 1000 : 0;
  const nahsKgH = flot.flotationEnabled ? (flot.romSolidsTph * flot.sulfidizerDosingGpt) / 1000 : 0;
  const mibcKgH = flot.flotationEnabled ? (flot.romSolidsTph * flot.frotherDosingGpt) / 1000 : 0;
  const flotReagentCost = paxKgH * 3.4 + nahsKgH * 1.15 + mibcKgH * 2.6;

  const sxAqFlow = sx.plsInflowM3h + (sx.flotationSx?.inflowM3h ?? 0) + (sx.cobaltSx?.inflowM3h ?? 0);
  const sxMakeupKgH = sxAqFlow * 0.035;
  const sxOrganicCost = sxMakeupKgH * assumptions.sxOrganicPriceUsdPerKg;

  const energyCostUsdH = fp.totalPlantPowerMw * assumptions.powerPriceUsdPerMwh;
  const dryerThermalCostUsdH = (coFilt.dryerThermalPowerMw ?? 0) * 32.0; // ~$32/MWh_th steam/fuel equivalent
  const waterCostUsdH = pondsState.rawWaterMakeupM3h * assumptions.rawWaterPriceUsdPerM3;
  const waterReclaimSavingsUsdH = wtp.recycleToWashPondM3h * assumptions.rawWaterPriceUsdPerM3;

  const rawItems: Omit<CostLineItem, 'sharePct'>[] = [
    {
      id: 'power',
      unitCode: 'U-010..700',
      labelFr: 'Énergie Électrique Usine',
      labelEn: 'Plant Electrical Power',
      consumptionRate: `${fp.totalPlantPowerMw.toFixed(1)} MW`,
      costUsdPerHour: energyCostUsdH,
      category: 'energy',
    },
    {
      id: 'acid',
      unitCode: 'U-100',
      labelFr: 'Acide Sulfurique (H₂SO₄)',
      labelEn: 'Sulfuric Acid (H₂SO₄)',
      consumptionRate: `${acidTph.toFixed(2)} t/h`,
      costUsdPerHour: acidCost,
      category: 'reagents',
    },
    {
      id: 'lime',
      unitCode: 'U-450/600',
      labelFr: 'Chaux Vive / Hydratée',
      labelEn: 'Quick / Hydrated Lime',
      consumptionRate: `${totalLimeTph.toFixed(2)} t/h`,
      costUsdPerHour: limeCost,
      category: 'reagents',
    },
    {
      id: 'smbs',
      unitCode: 'U-100',
      labelFr: 'Métabisulfite (SMBS)',
      labelEn: 'Sodium Metabisulfite (SMBS)',
      consumptionRate: `${leaching.smbsDosingKgH.toFixed(0)} kg/h`,
      costUsdPerHour: smbsCost,
      category: 'reagents',
    },
    {
      id: 'sx-org',
      unitCode: 'U-300/510',
      labelFr: 'Appoint Organique SX',
      labelEn: 'SX Organic Makeup',
      consumptionRate: `${sxMakeupKgH.toFixed(1)} kg/h`,
      costUsdPerHour: sxOrganicCost,
      category: 'reagents',
    },
    {
      id: 'flot-reag',
      unitCode: 'U-050',
      labelFr: 'Réactifs Flottation (PAX/NaHS/MIBC)',
      labelEn: 'Flotation Reagents (PAX/NaHS/MIBC)',
      consumptionRate: `${(paxKgH + nahsKgH + mibcKgH).toFixed(0)} kg/h`,
      costUsdPerHour: flotReagentCost,
      category: 'reagents',
    },
    {
      id: 'co-reag',
      unitCode: 'U-500',
      labelFr: `Précipitant Cobalt (${cobalt.reagentType})`,
      labelEn: `Cobalt Precipitant (${cobalt.reagentType})`,
      consumptionRate: `${cobalt.reagentConsumptionKgH.toFixed(0)} kg/h`,
      costUsdPerHour: coPrecipCost,
      category: 'reagents',
    },
    {
      id: 'floc',
      unitCode: 'U-200/700',
      labelFr: 'Floculant (CCD & WTP)',
      labelEn: 'Flocculant (CCD & WTP)',
      consumptionRate: `${totalFlocKgH.toFixed(1)} kg/h`,
      costUsdPerHour: flocCost,
      category: 'reagents',
    },
    {
      id: 'so2',
      unitCode: 'U-450',
      labelFr: 'Réactif SO₂ / Air',
      labelEn: 'SO₂ / Air Reagent',
      consumptionRate: `${(feMn.so2AirDosingKgH ?? 0).toFixed(0)} kg/h`,
      costUsdPerHour: so2Cost,
      category: 'reagents',
    },
    {
      id: 'limestone',
      unitCode: 'U-450',
      labelFr: 'Calcaire Déferrage',
      labelEn: 'Deironing Limestone',
      consumptionRate: `${limestoneTph.toFixed(2)} t/h`,
      costUsdPerHour: limestoneCost,
      category: 'reagents',
    },
    {
      id: 'water',
      unitCode: 'U-700',
      labelFr: 'Appoint Eau Brute',
      labelEn: 'Raw Water Makeup',
      consumptionRate: `${pondsState.rawWaterMakeupM3h.toFixed(1)} m³/h`,
      costUsdPerHour: waterCostUsdH,
      category: 'water',
    },
    {
      id: 'co-dryer-thermal',
      unitCode: 'U-520',
      labelFr: 'Énergie Thermique Sécheur Co',
      labelEn: 'Cobalt Dryer Thermal Energy',
      consumptionRate: `${(coFilt.dryerThermalPowerMw ?? 0).toFixed(1)} MWth`,
      costUsdPerHour: dryerThermalCostUsdH,
      category: 'energy',
    },
  ];

  const reagentsCostUsdH =
    acidCost +
    limeCost +
    limestoneCost +
    smbsCost +
    coPrecipCost +
    so2Cost +
    flocCost +
    flotReagentCost +
    sxOrganicCost;

  const totalOpexUsdH = reagentsCostUsdH + energyCostUsdH + dryerThermalCostUsdH + waterCostUsdH;
  const totalOpexUsdDay = totalOpexUsdH * 24;

  const costItems: CostLineItem[] = rawItems
    .map(item => ({
      ...item,
      sharePct: totalOpexUsdH > 0 ? (item.costUsdPerHour / totalOpexUsdH) * 100 : 0,
    }))
    .sort((a, b) => b.costUsdPerHour - a.costUsdPerHour);

  const netMarginUsdH = totalRevenueUsdH - totalOpexUsdH;
  const netMarginUsdDay = netMarginUsdH * 24;
  const annualizedMarginMUsd = (netMarginUsdH * assumptions.operatingHoursPerYear) / 1_000_000;
  const marginPct = totalRevenueUsdH > 0 ? (netMarginUsdH / totalRevenueUsdH) * 100 : 0;

  const opexPerTonneRomUsd = totalOpexUsdH / romThroughputTph;
  const revenuePerTonneRomUsd = totalRevenueUsdH / romThroughputTph;
  const marginPerTonneRomUsd = netMarginUsdH / romThroughputTph;

  // C1-style Cash Cost ($/lb Cu net of Cobalt by-product credit)
  const cuLbPerHour = Math.max(1, ew.cathodeCuProductionTph * 2204.6226);
  const cashCostPerLbCuNetCoUsd = (totalOpexUsdH - coRevenueUsdH) / cuLbPerHour;

  // 3. Wash-Ratio Economic Trade-off Curve (W/Lu = 1.0 .. 3.0)
  // Analytical 7-stage CCD washing efficiency curve E(R) = (R^8 - R) / (R^8 - 1) modified by stage mixing efficiency (~0.92)
  const calcCcdRec = (ratio: number): number => {
    const rEff = Math.max(0.45, ratio * 0.94);
    if (Math.abs(rEff - 1.0) < 0.01) return (7 / 8) * 100;
    const num = Math.pow(rEff, 8) - rEff;
    const den = Math.pow(rEff, 8) - 1;
    return Math.min(99.5, Math.max(55, (num / den) * 100));
  };

  const baseRatio = Math.max(0.6, state.kpis.washRatio);
  const baseAnalyticRec = calcCcdRec(baseRatio);
  const washRatios = [1.0, 1.25, 1.5, 1.8, 2.1, 2.5, 3.0];
  const underflowLiqEst = Math.max(60, state.kpis.tailingsUnderflowFlowM3h * 0.65);

  const washTradeoffCurve: WashTradeoffPoint[] = washRatios.map(w => {
    const rec = calcCcdRec(w);
    const deltaFrac = (rec - baseAnalyticRec) / Math.max(10, baseAnalyticRec);
    const extraCuRevenueUsdH = cuRevenueUsdH * deltaFrac;
    const extraCoRevenueUsdH = coRevenueUsdH * deltaFrac;
    const deltaWashM3h = (w - baseRatio) * underflowLiqEst;
    // Marginal pumping + WTP RO + lime polishing cost (~$0.48/m³ additional wash solution)
    const extraWaterAndLimeCostUsdH = deltaWashM3h * (assumptions.rawWaterPriceUsdPerM3 * 0.35 + 0.25);
    const netGainVsBaseUsdH = extraCuRevenueUsdH + extraCoRevenueUsdH - extraWaterAndLimeCostUsdH;
    return {
      washRatio: w,
      cuRecoveryPct: Number(rec.toFixed(2)),
      coRecoveryPct: Number(Math.max(52, rec - 0.15).toFixed(2)),
      extraCuRevenueUsdH: Number(extraCuRevenueUsdH.toFixed(0)),
      extraCoRevenueUsdH: Number(extraCoRevenueUsdH.toFixed(0)),
      extraWaterAndLimeCostUsdH: Number(extraWaterAndLimeCostUsdH.toFixed(0)),
      netGainVsBaseUsdH: Number(netGainVsBaseUsdH.toFixed(0)),
    };
  });

  return {
    cuRevenueUsdH,
    coRevenueUsdH,
    totalRevenueUsdH,
    totalRevenueUsdDay,
    totalOpexUsdH,
    totalOpexUsdDay,
    reagentsCostUsdH,
    energyCostUsdH,
    waterCostUsdH,
    netMarginUsdH,
    netMarginUsdDay,
    annualizedMarginMUsd,
    marginPct,
    opexPerTonneRomUsd,
    revenuePerTonneRomUsd,
    marginPerTonneRomUsd,
    cashCostPerLbCuNetCoUsd,
    waterReclaimSavingsUsdH,
    waterReclaimSavingsUsdDay: waterReclaimSavingsUsdH * 24,
    romThroughputTph,
    costItems,
    washTradeoffCurve,
  };
}
