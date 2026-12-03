import { Scenario } from '../types/scenarios';
import { GlobalProcessInputs, DecanterState } from '../types/process';

export const PREDEFINED_SCENARIOS: Scenario[] = [
  {
    id: 'SCENARIO-01',
    nameFr: '1. Marche Nominale Établie',
    nameEn: '1. Steady-State Normal Operation',
    category: 'OPERATIONAL',
    descriptionFr: 'Conditions de référence (400 t/j Cu · 85 t/j Co) : débit alimentation 400 t/h solides, 40% densité, eau de lavage 629 m³/h (W/Lu = 1.65). Régulation automatique active.',
    descriptionEn: 'Baseline conditions (400 t/d Cu · 85 t/d Co): 400 t/h dry solids feed, 40% density, 629 m³/h wash water (W/Lu = 1.65). Automatic mud bed level control active.',
    expectedBehaviorFr: 'Stabilité des 7 étages, rendement Cu > 98.5%, Co > 98.5%, cathodes 400 t/j, Co 85 t/j, bilan massique équilibré.',
    expectedBehaviorEn: 'All 7 stages stable, Cu recovery > 98.5%, Co > 98.5%, 400 t/d Cu cathodes, 85 t/d Co, conservative mass balance.',
    evaluationCriteriaFr: 'Tolérance bilan < 1.5%, niveau de lit entre 1.6m et 2.0m, aucune alarme active.',
    evaluationCriteriaEn: 'Balance error < 1.5%, bed levels 1.6m - 2.0m, zero active alarms.',
    applyChanges: (inputs, decanters) => {
      const newInputs: GlobalProcessInputs = {
        ...inputs,
        feedSolidsTph: 400.0,
        feedSlurryFlowM3h: 709.4,
        feedFlowM3h: 709.4,
        feedSolidsDensityPct: 40.0,
        washWaterFlowM3h: 628.6,
        feedCuGl: 28.2,
        feedCoGl: 9.28,
      };
      const newDecanters = decanters.map(d => ({
        ...d,
        status: 'RUNNING' as const,
        controlMode: 'AUTO' as const,
        underflowPumpRunning: true,
        bedLevelSetpointM: 1.80,
      }));
      return {
        inputs: newInputs,
        decanters: newDecanters,
        explanationFr: 'Rétablissement des paramètres nominaux (400 t/j Cu · 85 t/j Co) sur l\'ensemble du circuit.',
        explanationEn: 'Restored nominal operating parameters (400 t/d Cu · 85 t/d Co) across the plant.',
      };
    },
  },
  {
    id: 'SCENARIO-02',
    nameFr: '2. Augmentation Débit Alimentation (+30%)',
    nameEn: '2. Increased Feed Solids Flow (+30%)',
    category: 'OPERATIONAL',
    descriptionFr: 'Le broyeur amont augmente la cadence de 400 t/h à 520 t/h de solides secs. La charge volumique et massique augmente.',
    descriptionEn: 'Upstream milling boosts throughput from 400 t/h to 520 t/h dry solids. Mass and volumetric loading rise.',
    expectedBehaviorFr: 'Montée des niveaux de boue dans les premiers décanteurs, augmentation automatique du débit des pompes de sousverse, légère baisse du ratio de lavage.',
    expectedBehaviorEn: 'Mud bed rise in front stages, automatic underflow pump acceleration, minor drop in wash ratio unless wash water is adjusted.',
    evaluationCriteriaFr: 'Observer la réponse des régulateurs de niveau et ajuster le débit d\'eau de lavage pour maintenir le ratio W/Lu.',
    evaluationCriteriaEn: 'Monitor bed level controllers and increase wash water to preserve the W/Lu ratio.',
    applyChanges: (inputs, decanters) => {
      const newInputs: GlobalProcessInputs = {
        ...inputs,
        feedSolidsTph: 520.0,
        feedSlurryFlowM3h: 922.2,
        feedFlowM3h: 922.2,
      };
      return {
        inputs: newInputs,
        decanters,
        explanationFr: 'Débit solide augmenté à 520 t/h (+30%). Les décanteurs amont réagissent.',
        explanationEn: 'Feed dry solids boosted to 520 t/h (+30%). Front-end thickeners respond.',
      };
    },
  },
  {
    id: 'SCENARIO-03',
    nameFr: '3. Restriction Soutirage Sousverse CCD-04',
    nameEn: '3. Restricted Underflow at CCD-04',
    category: 'UPSET',
    descriptionFr: 'Engorgement partiel ou colmatage de la ligne de soutirage de la cuve CCD-04. Le débit max est bridé à 260 m³/h en mode manuel.',
    descriptionEn: 'Partial line choking or suction restriction on CCD-04 underflow. Flow clamped to 260 m³/h in manual mode.',
    expectedBehaviorFr: 'Accumulation rapide de solides dans CCD-04, montée du lit de boue au-delà de 2.6m, élévation du couple râteau, alarme niveau/couple.',
    expectedBehaviorEn: 'Rapid solids accumulation in CCD-04, bed level climbs over 2.6m, rake torque surges, triggering alarms.',
    evaluationCriteriaFr: 'Détecter la montée en couple sur CCD-04 avant déclenchement d\'alarme critique et procéder au débouchage/reprise de régulation.',
    evaluationCriteriaEn: 'Identify torque climb on CCD-04 prior to critical alarm and restore pump capacity.',
    applyChanges: (inputs, decanters) => {
      const newDecanters = decanters.map(d => {
        if (d.id === 'CCD-04') {
          return {
            ...d,
            controlMode: 'MANUAL' as const,
            manualFlowSetpointM3h: 260.0,
            underflowTargetFlowM3h: 260.0,
            underflowActualFlowM3h: 260.0,
            underflowPumpSpeedPct: 35.0,
          };
        }
        return d;
      });
      return {
        inputs,
        decanters: newDecanters,
        explanationFr: 'Soutirage CCD-04 bridé manuellement à 260 m³/h. Surveillance du niveau et couple requise.',
        explanationEn: 'CCD-04 underflow throttled to 260 m³/h manually. Monitor bed level and torque.',
      };
    },
  },
  {
    id: 'SCENARIO-04',
    nameFr: '4. Déclenchement Pompe Sousverse CCD-03',
    nameEn: '4. Underflow Pump Trip at CCD-03',
    category: 'EQUIPMENT_FAILURE',
    descriptionFr: 'Arrêt intempestif de la pompe de sousverse CCD-03 (déclenchement disjoncteur électrique ou obstruction rotor).',
    descriptionEn: 'Sudden electrical or mechanical trip of CCD-03 underflow slurry pump.',
    expectedBehaviorFr: 'Débit sousverse nul à CCD-03. Les solides ne passent plus vers CCD-04. Risque d\'envasement majeur du râteau de CCD-03 sous 30 minutes.',
    expectedBehaviorEn: 'Zero underflow from CCD-03. Solids stop feeding CCD-04. Severe bogging risk for CCD-03 rake mechanism.',
    evaluationCriteriaFr: 'Acquitter l\'alarme immédiatement, basculer sur pompe de réserve ou redémarrer la pompe après diagnostic.',
    evaluationCriteriaEn: 'Acknowledge alarm immediately, switch to standby pump or restart following safety check.',
    applyChanges: (inputs, decanters) => {
      const newDecanters = decanters.map(d => {
        if (d.id === 'CCD-03') {
          return {
            ...d,
            underflowPumpRunning: false,
            underflowActualFlowM3h: 0,
            underflowSolidsTph: 0,
            status: 'ALARM' as const,
          };
        }
        return d;
      });
      return {
        inputs,
        decanters: newDecanters,
        explanationFr: 'Pompe de sousverse CCD-03 arrêtée. Alarme critique générée.',
        explanationEn: 'CCD-03 underflow pump stopped. Critical alarm raised.',
      };
    },
  },
  {
    id: 'SCENARIO-05',
    nameFr: '5. Réduction Débit Eau de Lavage (-45%)',
    nameEn: '5. Reduced Wash Water Flow (-45%)',
    category: 'PROCESS_CHEMISTRY',
    descriptionFr: 'Pénurie au réservoir d\'eau de lavage : le débit injecté en CCD-07 chute de 629 m³/h à 345 m³/h (W/Lu chute sous 0.95).',
    descriptionEn: 'Wash water header pressure drop: wash injected into CCD-07 drops from 629 to 345 m³/h (W/Lu drops below 0.95).',
    expectedBehaviorFr: 'Dilution insuffisante, élévation graduelle des teneurs résiduelles en Cu et Co dans le résidu rejeté (CCD-07 sousverse). Baisse du rendement global.',
    expectedBehaviorEn: 'Insufficient washing, gradual rise in dissolved Cu and Co losses in final underflow. Recovery plunges.',
    evaluationCriteriaFr: 'Quantifier l\'augmentation des pertes de cuivre en kg/h et réajuster l\'appoint d\'eau.',
    evaluationCriteriaEn: 'Quantify increase in Cu loss (kg/h) and restore wash water header rate.',
    applyChanges: (inputs, decanters) => {
      const newInputs: GlobalProcessInputs = {
        ...inputs,
        washWaterFlowM3h: 345.0,
        manualWashWaterFlowM3h: 345.0,
      };
      return {
        inputs: newInputs,
        decanters,
        explanationFr: 'Eau de lavage réduite à 345 m³/h. Alarme ratio de lavage activée.',
        explanationEn: 'Wash water cut to 345 m³/h. Wash ratio warning triggered.',
      };
    },
  },
  {
    id: 'SCENARIO-06',
    nameFr: '6. Surdensité Alimentation Pulpe (45% Solides)',
    nameEn: '6. High Feed Slurry Density (45% Solids)',
    category: 'UPSET',
    descriptionFr: 'La pulpe venant de la lixiviation arrive anormalement dense (45% de solides au lieu de 40%). Moins de liquide porteur.',
    descriptionEn: 'Leach slurry arrives unusually thick (45% solids instead of 40%). Lower carrying liquor volume.',
    expectedBehaviorFr: 'Augmentation de la viscosité apparente et du tassement rapide dans CCD-01. Hausse du couple râteau sur CCD-01.',
    expectedBehaviorEn: 'Elevated viscosity and fast compaction in CCD-01. Rake torque increases on CCD-01.',
    evaluationCriteriaFr: 'Vérifier la dilution au puits d\'alimentation et le dosage floculant.',
    evaluationCriteriaEn: 'Verify feedwell dilution and adjust flocculant dosage.',
    applyChanges: (inputs, decanters) => {
      const newInputs: GlobalProcessInputs = {
        ...inputs,
        feedSolidsDensityPct: 45.0,
        feedSlurryFlowM3h: 603.5,
        feedFlowM3h: 603.5,
      };
      return {
        inputs: newInputs,
        decanters,
        explanationFr: 'Densité pulpe alimentation portée à 45%. Couple râteau CCD-01 en hausse.',
        explanationEn: 'Feed solids density raised to 45%. CCD-01 rake torque increases.',
      };
    },
  },
  {
    id: 'SCENARIO-07',
    nameFr: '7. By-Pass d\'un Décanteur (CCD-05)',
    nameEn: '7. Decanter Bypass (CCD-05 Out of Service)',
    category: 'OPERATIONAL',
    descriptionFr: 'CCD-05 est isolé pour maintenance du mécanisme d\'entraînement. Le circuit fonctionne temporairement sur 6 étages (CCD-04 alimente CCD-06).',
    descriptionEn: 'CCD-05 is isolated for rake gearbox inspection. Circuit runs in 6-stage mode temporarily.',
    expectedBehaviorFr: 'Légère dégradation de l\'efficacité de lavage (-1.5 à -2.5% de rendement), report des flux hydrauliques sur les étages adjacents.',
    expectedBehaviorEn: 'Slight decline in overall wash efficiency (-1.5 to -2.5% recovery), hydraulic load transferred to adjacent stages.',
    evaluationCriteriaFr: 'Évaluer la perte de rendement économique et planifier la réintégration.',
    evaluationCriteriaEn: 'Assess economic metal loss and plan return to full 7-stage service.',
    applyChanges: (inputs, decanters) => {
      const newDecanters = decanters.map(d => {
        if (d.id === 'CCD-05') {
          return {
            ...d,
            status: 'MAINTENANCE' as const,
            underflowActualFlowM3h: 0,
            overflowFlowM3h: 0,
            bedLevelM: 0.2,
            rakeTorquePct: 0,
          };
        }
        return d;
      });
      return {
        inputs,
        decanters: newDecanters,
        explanationFr: 'CCD-05 consigné et isolé. Circuit reconfiguré en 6 étages actifs.',
        explanationEn: 'CCD-05 locked out and bypassed. Circuit running on 6 active stages.',
      };
    },
  },
  {
    id: 'SCENARIO-08',
    nameFr: '8. Surcharge Couple Râteau CCD-02 (88%)',
    nameEn: '8. High Rake Torque Overload at CCD-02 (88%)',
    category: 'EQUIPMENT_FAILURE',
    descriptionFr: 'Formation d\'une zone de boue très compactée et visqueuse dans le cône de CCD-02. Le couple monte à 88%. Risque d\'avarie mécanique.',
    descriptionEn: 'Compacted heavy mud formation in CCD-02 hopper. Rake torque reaches 88%. Mechanical damage risk.',
    expectedBehaviorFr: 'Alarme couple haute-haute, activation automatique du vérin de relevage du râteau (rake lift) et accélération de la pompe de sousverse.',
    expectedBehaviorEn: 'High-high torque alarm, auto activation of rake lift cylinder and underflow pump acceleration.',
    evaluationCriteriaFr: 'Actionner le relevage râteau et augmenter le soutirage pour évacuer les boues lourdes.',
    evaluationCriteriaEn: 'Engage rake lift and increase underflow pumping to clear heavy mud.',
    applyChanges: (inputs, decanters) => {
      const newDecanters = decanters.map(d => {
        if (d.id === 'CCD-02') {
          return {
            ...d,
            rakeTorquePct: 88.0,
            bedLevelM: 2.85,
            status: 'ALARM' as const,
          };
        }
        return d;
      });
      return {
        inputs,
        decanters: newDecanters,
        explanationFr: 'Couple râteau CCD-02 forcé à 88%. Alarme de surcharge déclenchée.',
        explanationEn: 'CCD-02 rake torque forced to 88%. Overload alarm triggered.',
      };
    },
  },
  {
    id: 'SCENARIO-09',
    nameFr: '9. Déséquilibre Hydraulique (Excès Surverse)',
    nameEn: '9. Hydraulic Imbalance (Overflow Flooding)',
    category: 'UPSET',
    descriptionFr: 'Apport excessif d\'eau de dilution non coordonné (+50% eau de lavage). Débit surverse frôle la capacité max des goulottes.',
    descriptionEn: 'Uncoordinated excess dilution water injection (+50% wash flow). Overflow approaches launder hydraulic limit.',
    expectedBehaviorFr: 'Vitesse ascensionnelle accrue dans les cuves, risque de turbidité / entraînement de fines solides en surverse.',
    expectedBehaviorEn: 'Increased upflow velocity, clarity degradation and solids carryover in overflows.',
    evaluationCriteriaFr: 'Analyser l\'impact sur la clarté NTU et équilibrer le bilan hydraulique.',
    evaluationCriteriaEn: 'Analyze impact on overflow clarity NTU and balance liquid flows.',
    applyChanges: (inputs, decanters) => {
      const newInputs: GlobalProcessInputs = {
        ...inputs,
        washWaterFlowM3h: 940.0,
        manualWashWaterFlowM3h: 940.0,
      };
      const newDecanters = decanters.map(d => ({
        ...d,
        clarityNtu: d.clarityNtu + 25.0,
      }));
      return {
        inputs: newInputs,
        decanters: newDecanters,
        explanationFr: 'Eau de lavage augmentée à 940 m³/h (+50%). Débits de surverse très élevés.',
        explanationEn: 'Wash water increased to 940 m³/h (+50%). High overflow flow rates.',
      };
    },
  },
  {
    id: 'SCENARIO-10',
    nameFr: '10. Test Déviation Bilan Massique',
    nameEn: '10. Mass Balance Deviation Diagnostic Test',
    category: 'PROCESS_CHEMISTRY',
    descriptionFr: 'Injection d\'une dérive artificielle dans le calcul pour tester la détection d\'erreur de conservation et le diagnostic d\'instrumentation défaillante.',
    descriptionEn: 'Injection of an artificial calculation imbalance to test conservation checks and instrumentation fault detection.',
    expectedBehaviorFr: 'Détection immédiate par l\'algorithme de contrôle du bilan massique, passage du badge en DÉVIATION, alarme de validation.',
    expectedBehaviorEn: 'Immediate detection by mass balance verification routine, status changes to DEVIATION, validation alarm.',
    evaluationCriteriaFr: 'Vérifier la détection par la supervision SCADA et interpréter les écarts de débit.',
    evaluationCriteriaEn: 'Verify SCADA detection and diagnose the flow transmitter mismatch.',
    applyChanges: (inputs, decanters) => {
      // Create artificial mismatch in flow reporting
      const newDecanters = decanters.map((d, idx) => {
        if (idx === 6) {
          return {
            ...d,
            underflowActualFlowM3h: d.underflowActualFlowM3h * 0.7,
            underflowSolidsTph: d.underflowSolidsTph * 0.7,
          };
        }
        return d;
      });
      return {
        inputs,
        decanters: newDecanters,
        explanationFr: 'Test déviation bilan injecté : écart intentionnel sur mesure sousverse CCD-07.',
        explanationEn: 'Balance deviation test injected: intentional discrepancy on CCD-07 underflow.',
      };
    },
  },
];
