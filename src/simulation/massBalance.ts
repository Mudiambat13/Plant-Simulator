import {
  DecanterState,
  GlobalProcessInputs,
  MassBalanceValidation,
  OverallRecoveryKPIs,
  NeutralizationTankState,
  NeutralizationSpeciesBalance,
} from '../types/process';

export const calculateMassBalanceAndKPIs = (
  inputs: GlobalProcessInputs,
  decanters: DecanterState[]
): {
  kpis: OverallRecoveryKPIs;
  validation: MassBalanceValidation;
} => {
  const ccd1 = decanters[0];
  const ccd7 = decanters[decanters.length - 1];

  // Feed liquid calculations
  const feedSolidsFraction = Math.max(0.05, Math.min(0.70, inputs.feedSolidsDensityPct / 100));
  const feedLiquidTph = inputs.feedSolidsTph * (1 - feedSolidsFraction) / feedSolidsFraction;
  const feedLiquidM3h = feedLiquidTph / inputs.feedLiquidDensityTpm3;

  // Wash liquid
  const washLiquidM3h = inputs.washWaterFlowM3h;

  // Total input liquid & metals
  const totalInputLiquidM3h = feedLiquidM3h + washLiquidM3h;
  const inputCuKgH = feedLiquidM3h * inputs.feedCuGl + washLiquidM3h * inputs.washWaterCuGl;
  const inputCoKgH = feedLiquidM3h * inputs.feedCoGl + washLiquidM3h * inputs.washWaterCoGl;
  const inputSolidsTph = inputs.feedSolidsTph;

  // Output streams:
  // 1. PLS is overflow of CCD-01
  const plsFlowM3h = ccd1.overflowFlowM3h;
  const plsCuGl = ccd1.cuConcentrationGl;
  const plsCoGl = ccd1.coConcentrationGl;
  const plsCuTph = (plsFlowM3h * plsCuGl) / 1000.0;
  const plsCoTph = (plsFlowM3h * plsCoGl) / 1000.0;
  const plsCuKgH = plsFlowM3h * plsCuGl;
  const plsCoKgH = plsFlowM3h * plsCoGl;

  // 2. Final Washed Tailings is underflow of CCD-07
  const tailingsSlurryM3h = ccd7.underflowActualFlowM3h;
  const tailingsSolidsTph = ccd7.underflowSolidsTph;
  const tailingsDensityFrac = Math.max(0.20, Math.min(0.65, ccd7.underflowDensityPct / 100));
  const tailingsLiquidTph = tailingsSolidsTph * (1 - tailingsDensityFrac) / tailingsDensityFrac;
  const tailingsLiquidM3h = tailingsLiquidTph / inputs.feedLiquidDensityTpm3;
  const tailingsCuGl = ccd7.cuConcentrationGl;
  const tailingsCoGl = ccd7.coConcentrationGl;
  const tailingsCuLossKgH = tailingsLiquidM3h * tailingsCuGl;
  const tailingsCoLossKgH = tailingsLiquidM3h * tailingsCoGl;

  // Overall Outputs
  const totalOutputLiquidM3h = plsFlowM3h + tailingsLiquidM3h;
  const totalOutputSolidsTph = tailingsSolidsTph + ccd1.overflowSolidsTph;
  const totalOutputCuKgH = plsCuKgH + tailingsCuLossKgH;
  const totalOutputCoKgH = plsCoKgH + tailingsCoLossKgH;

  // Wash Ratio W / Lu
  const washRatio = tailingsLiquidM3h > 0 ? washLiquidM3h / tailingsLiquidM3h : 0;

  // Metal recoveries
  const cuRecoveryPct = inputCuKgH > 0
    ? Math.min(99.9, Math.max(0, (plsCuKgH / inputCuKgH) * 100))
    : 0;
  const coRecoveryPct = inputCoKgH > 0
    ? Math.min(99.9, Math.max(0, (plsCoKgH / inputCoKgH) * 100))
    : 0;

  // Conservation balance errors
  const solidsBalanceErrorTph = Math.abs(inputSolidsTph - totalOutputSolidsTph);
  const solidsBalanceErrorPct = inputSolidsTph > 0 ? (solidsBalanceErrorTph / inputSolidsTph) * 100 : 0;

  const liquidBalanceErrorM3h = Math.abs(totalInputLiquidM3h - totalOutputLiquidM3h);
  const liquidBalanceErrorPct = totalInputLiquidM3h > 0 ? (liquidBalanceErrorM3h / totalInputLiquidM3h) * 100 : 0;

  const cuBalanceErrorKgH = Math.abs(inputCuKgH - totalOutputCuKgH);
  const cuBalanceErrorPct = inputCuKgH > 0 ? (cuBalanceErrorKgH / inputCuKgH) * 100 : 0;

  const coBalanceErrorKgH = Math.abs(inputCoKgH - totalOutputCoKgH);
  const coBalanceErrorPct = inputCoKgH > 0 ? (coBalanceErrorKgH / inputCoKgH) * 100 : 0;

  const tolerancePct = 1.5; // 1.5% engineering tolerance threshold
  const maxErr = Math.max(solidsBalanceErrorPct, liquidBalanceErrorPct, cuBalanceErrorPct, coBalanceErrorPct);
  const isValid = maxErr <= tolerancePct;

  const statusText = isValid
    ? 'VALID (Erreur max < 1.5%)'
    : `DÉVIATION BILAN (${maxErr.toFixed(2)}% > tolérance)`;

  const specificWashRatioM3PerTonne = tailingsSolidsTph > 0 ? washLiquidM3h / tailingsSolidsTph : 0;

  const kpis: OverallRecoveryKPIs = {
    cuRecoveryPct,
    coRecoveryPct,
    washRatio,
    specificWashRatioM3PerTonne,
    plsFlowM3h,
    plsCuGl,
    plsCoGl,
    plsCuTph,
    plsCoTph,
    tailingsUnderflowFlowM3h: tailingsSlurryM3h,
    tailingsLiquidM3h,
    tailingsSolidsTph,
    tailingsSolidsPct: ccd7.underflowDensityPct,
    tailingsCuLossGl: tailingsCuGl,
    tailingsCuGl: tailingsCuGl,
    tailingsCoLossGl: tailingsCoGl,
    tailingsCuLossKgH,
    tailingsCoLossKgH,
  };

  const validation: MassBalanceValidation = {
    solidsBalanceErrorTph,
    solidsBalanceErrorPct,
    liquidBalanceErrorM3h,
    liquidBalanceErrorPct,
    cuBalanceErrorKgH,
    cuBalanceErrorPct,
    coBalanceErrorKgH,
    coBalanceErrorPct,
    isValid,
    statusText,
    tolerancePct,
  };

  return { kpis, validation };
};

/**
 * Rigorous Chemical Species Mass Balance for the 4-Tank Neutralization Circuit
 * Models: H2SO4, Cu2+, Co2+, Fe3+, Al3+, Ca(OH)2, Gypsum CaSO4.2H2O, and Heavy Metal Hydroxides.
 */
export const calculateNeutralizationSpeciesBalance = (
  inflowSlurryM3h: number,
  inflowSolidsTph: number,
  inflowCuGl: number,
  inflowCoGl: number,
  freeAcidGl: number,
  tanks: NeutralizationTankState[],
  limeMilkDensityPct: number = 20.0
): {
  speciesBalance: NeutralizationSpeciesBalance;
  updatedTanks: NeutralizationTankState[];
} => {
  // Estimate liquid flow rate in incoming slurry (assuming SG ~2.9, solids ~50%)
  const solidsVolM3h = inflowSolidsTph / 2.9;
  const inflowLiquidM3h = Math.max(10, inflowSlurryM3h - solidsVolM3h);

  // Inflow Chemical Rates (kg/h)
  const inflowAcidKgH = inflowLiquidM3h * freeAcidGl; // H2SO4
  const inflowCuKgH = inflowLiquidM3h * inflowCuGl; // Cu2+
  const inflowCoKgH = inflowLiquidM3h * inflowCoGl; // Co2+
  // Typical dissolved iron and aluminum in acidic oxide/sulfate leach tailings
  const inflowFeKgH = inflowLiquidM3h * Math.min(1.8, Math.max(0.4, freeAcidGl * 0.15)); // Fe3+
  const inflowAlKgH = inflowLiquidM3h * Math.min(0.9, Math.max(0.2, freeAcidGl * 0.08)); // Al3+

  let currentLiquidM3h = inflowLiquidM3h;
  let runningAcidKgH = inflowAcidKgH;
  let runningCuKgH = inflowCuKgH;
  let runningCoKgH = inflowCoKgH;
  let runningFeKgH = inflowFeKgH;
  let runningAlKgH = inflowAlKgH;

  let totalLimeMilkM3h = 0;
  let totalDryLimeKgH = 0;
  let totalGypsumTph = 0;
  let totalMetalHydroxidesTph = 0;

  const updatedTanks: NeutralizationTankState[] = [];

  tanks.forEach((tank, idx) => {
    const updatedTank = { ...tank };
    const stageNum = idx + 1;

    // Lime milk addition to this stage (m3/h & kg/h dry Ca(OH)2)
    const limeMilkM3h = updatedTank.precipitantFlowM3h;
    // 20% Ca(OH)2 w/w lime milk has density ~1.15 t/m3 => 1 m3 contains ~230 kg active Ca(OH)2
    const dryLimeKgH = limeMilkM3h * (limeMilkDensityPct / 100) * 1150;
    updatedTank.precipitantDosingKgH = Number(dryLimeKgH.toFixed(1));

    totalLimeMilkM3h += limeMilkM3h;
    totalDryLimeKgH += dryLimeKgH;

    // Stage hydraulic balance
    updatedTank.inflowM3h = Number((idx === 0 ? inflowSlurryM3h : updatedTanks[idx - 1].outflowM3h).toFixed(1));
    updatedTank.outflowM3h = Number((updatedTank.inflowM3h + limeMilkM3h).toFixed(1));
    currentLiquidM3h += limeMilkM3h;

    // Chemical Reactions in this tank based on measured pH
    const pH = updatedTank.currentPh;

    // 1. Acid Neutralization (H2SO4 + Ca(OH)2 -> CaSO4.2H2O)
    // 1 kg H2SO4 requires 0.755 kg Ca(OH)2 and produces 1.755 kg Gypsum
    let stageNeutralizedAcidKgH = 0;
    if (stageNum === 1) {
      stageNeutralizedAcidKgH = Math.min(runningAcidKgH, runningAcidKgH * (pH >= 3.5 ? 0.95 : (pH - 2.0) * 0.6));
    } else if (stageNum === 2) {
      stageNeutralizedAcidKgH = runningAcidKgH; // almost 100% neutralized by stage 2
    } else {
      stageNeutralizedAcidKgH = 0;
    }
    runningAcidKgH = Math.max(0, runningAcidKgH - stageNeutralizedAcidKgH);
    updatedTank.freeAcidGl = Number(((runningAcidKgH / currentLiquidM3h)).toFixed(3));

    const stageGypsumTph = (stageNeutralizedAcidKgH * 1.755) / 1000.0;
    updatedTank.gypsumProducedTph = Number(stageGypsumTph.toFixed(2));
    totalGypsumTph += stageGypsumTph;

    // 2. Iron Precipitation (Fe3+ + 3OH- -> Fe(OH)3): starts at pH > 3.0, complete by pH 4.5
    let stageFePrecipFrac = 0;
    if (pH < 3.0) stageFePrecipFrac = 0.15;
    else if (pH < 4.5) stageFePrecipFrac = 0.15 + ((pH - 3.0) / 1.5) * 0.80;
    else stageFePrecipFrac = 0.998;
    const initialFeStage = runningFeKgH;
    runningFeKgH = Math.max(0.001, inflowFeKgH * (1 - stageFePrecipFrac));
    const fePrecipitatedThisStage = Math.max(0, initialFeStage - runningFeKgH);
    updatedTank.dissolvedFePpm = Number(((runningFeKgH / currentLiquidM3h) * 1000).toFixed(2));
    updatedTank.stageFePrecipPct = Number((stageFePrecipFrac * 100).toFixed(1));

    // 3. Aluminum Precipitation (Al3+ + 3OH- -> Al(OH)3): starts at pH > 4.5, complete by pH 6.0
    let stageAlPrecipFrac = 0;
    if (pH < 4.2) stageAlPrecipFrac = 0.05;
    else if (pH < 6.0) stageAlPrecipFrac = 0.05 + ((pH - 4.2) / 1.8) * 0.92;
    else stageAlPrecipFrac = 0.995;
    runningAlKgH = Math.max(0.001, inflowAlKgH * (1 - stageAlPrecipFrac));
    updatedTank.dissolvedAlPpm = Number(((runningAlKgH / currentLiquidM3h) * 1000).toFixed(2));

    // 4. Copper Precipitation (Cu2+ + 2OH- -> Cu(OH)2): intense from pH 5.5 to 7.8
    let stageCuPrecipFrac = 0;
    if (pH < 4.5) {
      stageCuPrecipFrac = 0.04;
    } else if (pH < 6.0) {
      stageCuPrecipFrac = 0.04 + ((pH - 4.5) / 1.5) * 0.65;
    } else if (pH < 7.5) {
      stageCuPrecipFrac = 0.69 + ((pH - 6.0) / 1.5) * 0.30;
    } else {
      stageCuPrecipFrac = Math.min(0.9998, 0.99 + ((pH - 7.5) / 2.0) * 0.009);
    }
    const initialCuStage = runningCuKgH;
    runningCuKgH = Math.max(0.0005, inflowCuKgH * (1 - stageCuPrecipFrac));
    const cuPrecipitatedThisStage = Math.max(0, initialCuStage - runningCuKgH);
    updatedTank.dissolvedCuPpm = Number(((runningCuKgH / currentLiquidM3h) * 1000).toFixed(2));
    updatedTank.stageCuPrecipPct = Number((stageCuPrecipFrac * 100).toFixed(2));

    // 5. Cobalt Precipitation (Co2+ + 2OH- -> Co(OH)2): intense from pH 7.2 to 8.8
    let stageCoPrecipFrac = 0;
    if (pH < 6.0) {
      stageCoPrecipFrac = 0.02;
    } else if (pH < 7.5) {
      stageCoPrecipFrac = 0.02 + ((pH - 6.0) / 1.5) * 0.40;
    } else if (pH < 8.5) {
      stageCoPrecipFrac = 0.42 + ((pH - 7.5) / 1.0) * 0.52;
    } else {
      stageCoPrecipFrac = Math.min(0.9985, 0.94 + ((pH - 8.5) / 1.5) * 0.058);
    }
    const initialCoStage = runningCoKgH;
    runningCoKgH = Math.max(0.001, inflowCoKgH * (1 - stageCoPrecipFrac));
    const coPrecipitatedThisStage = Math.max(0, initialCoStage - runningCoKgH);
    updatedTank.dissolvedCoPpm = Number(((runningCoKgH / currentLiquidM3h) * 1000).toFixed(2));
    updatedTank.stageCoPrecipPct = Number((stageCoPrecipFrac * 100).toFixed(2));

    // Metal Hydroxides Mass generated in stage (t/h)
    const stageHydroxidesKgH =
      (fePrecipitatedThisStage * 1.91) +
      (cuPrecipitatedThisStage * 1.535) +
      (coPrecipitatedThisStage * 1.577);
    totalMetalHydroxidesTph += stageHydroxidesKgH / 1000.0;

    updatedTanks.push(updatedTank);
  });

  // Overall Circuit Chemical Balance Summary
  const neutralizedAcidKgH = inflowAcidKgH - runningAcidKgH;
  const acidNeutralizationPct = inflowAcidKgH > 0 ? (neutralizedAcidKgH / inflowAcidKgH) * 100 : 100;

  const precipitatedCuKgH = inflowCuKgH - runningCuKgH;
  const cuPrecipitationPct = inflowCuKgH > 0 ? (precipitatedCuKgH / inflowCuKgH) * 100 : 0;
  const effluentCuPpm = (runningCuKgH / currentLiquidM3h) * 1000;

  const precipitatedCoKgH = inflowCoKgH - runningCoKgH;
  const coPrecipitationPct = inflowCoKgH > 0 ? (precipitatedCoKgH / inflowCoKgH) * 100 : 0;
  const effluentCoPpm = (runningCoKgH / currentLiquidM3h) * 1000;

  const precipitatedFeKgH = inflowFeKgH - runningFeKgH;
  const effluentFePpm = (runningFeKgH / currentLiquidM3h) * 1000;

  const precipitatedAlKgH = inflowAlKgH - runningAlKgH;
  const effluentAlPpm = (runningAlKgH / currentLiquidM3h) * 1000;

  const additionalSolidsTph = totalGypsumTph + totalMetalHydroxidesTph;
  const totalTailingsSolidsTph = inflowSolidsTph + additionalSolidsTph;

  const specificLimeConsumptionKgPerTonne = inflowSolidsTph > 0 ? totalDryLimeKgH / inflowSolidsTph : 0;
  const specificLimeConsumptionKgPerM3 = inflowSlurryM3h > 0 ? totalDryLimeKgH / inflowSlurryM3h : 0;

  const finalPh = updatedTanks[updatedTanks.length - 1]?.currentPh ?? 8.5;
  const cuCompliant = effluentCuPpm <= 0.50;
  const coCompliant = effluentCoPpm <= 1.00;
  const phCompliant = finalPh >= 6.5 && finalPh <= 9.0;
  const feCompliant = effluentFePpm <= 3.5;
  const allCompliant = cuCompliant && coCompliant && phCompliant && feCompliant;

  let complianceScorePct = 0;
  if (cuCompliant) complianceScorePct += 30;
  if (coCompliant) complianceScorePct += 30;
  if (phCompliant) complianceScorePct += 25;
  if (feCompliant) complianceScorePct += 15;

  const speciesBalance: NeutralizationSpeciesBalance = {
    inflowAcidKgH: Number(inflowAcidKgH.toFixed(1)),
    outflowAcidKgH: Number(runningAcidKgH.toFixed(2)),
    neutralizedAcidKgH: Number(neutralizedAcidKgH.toFixed(1)),
    acidNeutralizationPct: Number(acidNeutralizationPct.toFixed(1)),

    inflowCuKgH: Number(inflowCuKgH.toFixed(2)),
    outflowCuKgH: Number(runningCuKgH.toFixed(4)),
    precipitatedCuKgH: Number(precipitatedCuKgH.toFixed(2)),
    cuPrecipitationPct: Number(cuPrecipitationPct.toFixed(2)),
    effluentCuPpm: Number(effluentCuPpm.toFixed(2)),

    inflowCoKgH: Number(inflowCoKgH.toFixed(2)),
    outflowCoKgH: Number(runningCoKgH.toFixed(4)),
    precipitatedCoKgH: Number(precipitatedCoKgH.toFixed(2)),
    coPrecipitationPct: Number(coPrecipitationPct.toFixed(2)),
    effluentCoPpm: Number(effluentCoPpm.toFixed(2)),

    inflowFeKgH: Number(inflowFeKgH.toFixed(2)),
    precipitatedFeKgH: Number(precipitatedFeKgH.toFixed(2)),
    effluentFePpm: Number(effluentFePpm.toFixed(2)),

    inflowAlKgH: Number(inflowAlKgH.toFixed(2)),
    precipitatedAlKgH: Number(precipitatedAlKgH.toFixed(2)),
    effluentAlPpm: Number(effluentAlPpm.toFixed(2)),

    gypsumPrecipitatedTph: Number(totalGypsumTph.toFixed(2)),
    metalHydroxidesTph: Number(totalMetalHydroxidesTph.toFixed(3)),
    additionalSolidsTph: Number(additionalSolidsTph.toFixed(2)),
    totalTailingsSolidsTph: Number(totalTailingsSolidsTph.toFixed(2)),

    totalLimeMilkM3h: Number(totalLimeMilkM3h.toFixed(1)),
    totalDryLimeKgH: Number(totalDryLimeKgH.toFixed(0)),
    specificLimeConsumptionKgPerTonne: Number(specificLimeConsumptionKgPerTonne.toFixed(1)),
    specificLimeConsumptionKgPerM3: Number(specificLimeConsumptionKgPerM3.toFixed(1)),

    environmentalCompliance: {
      cuCompliant,
      coCompliant,
      phCompliant,
      feCompliant,
      allCompliant,
      complianceScorePct,
    },
  };

  return { speciesBalance, updatedTanks };
};
