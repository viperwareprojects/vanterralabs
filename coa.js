/* Vanterra Labs — COA generation engine.
   Reads peptides.json and generates a deterministic, lot-seeded certificate of
   analysis: per-assay replicate measurements (n = panel tier), their mean and
   spread, MS identity with real charge states, and a mass balance.
   Illustrative/demo data generator — real certificates come from the lab.

   Usage:
     VTL.ready.then(() => {
       const coa = VTL.generateCOA({ compound: 'Semaglutide', mg: 5, lot: 'VTL-260112', tier: 20 });
     });
*/
(() => {
  'use strict';
  const PROTON = 1.00728;

  /* deterministic PRNG seeded from a string (lot number) */
  function seedFrom(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let x = seed >>> 0;
    return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  }
  /* Box–Muller normal */
  const normal = (r, mean, sd) => {
    const u = Math.max(1e-9, r()), v = r();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const reps = (r, mean, sd, n, lo, hi) => {
    const a = [];
    for (let i = 0; i < n; i++) {
      let v = normal(r, mean, sd);
      if (lo != null) v = Math.max(lo, v);
      if (hi != null) v = Math.min(hi, v);
      a.push(v);
    }
    return a;
  };
  const stats = a => {
    const mean = a.reduce((s, v) => s + v, 0) / a.length;
    const sd = a.length > 1 ? Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / (a.length - 1)) : 0;
    return { mean, sd };
  };
  const round = (v, d) => Number(v.toFixed(d));

  let DB = null;
  const ready = fetch('/peptides.json').then(r => r.json()).then(j => { DB = j; return j; });

  function mz(mass, z) { return (mass + z * PROTON) / z; }

  function generateCOA({ compound, mg, lot, tier = 20 }) {
    if (!DB) throw new Error('VTL: peptides.json not loaded yet — await VTL.ready');
    const C = DB.compounds[compound];
    if (!C) throw new Error('VTL: unknown compound "' + compound + '"');
    mg = mg || C.strengthsMg[0];
    lot = lot || 'VTL-DEMO';
    const n = Math.max(3, tier | 0);               // replicate count = panel depth
    const r = rng(seedFrom(lot + '|' + compound + '|' + mg + '|' + tier));

    /* identity: observed mass within instrument error of theoretical */
    const obs = C.avgMass + normal(r, 0, 0.25);
    const identity = {
      test: 'Identity', method: DB.method.ms, unit: 'Da',
      theoretical: C.avgMass, observed: round(obs, 1),
      charges: C.charges.map(z => ({ z, mz: round(mz(C.avgMass, z), 1), label: `[M+${z}H]${z}+` })),
      pass: Math.abs(obs - C.avgMass) < 1.5,
      display: `${round(obs, 1)} Da · matches ${compound} (theo. ${C.avgMass} Da)`
    };

    /* purity: n chromatographic runs */
    const pur = reps(r, C.purity.mean, C.purity.sd, n, 90, 99.95);
    const purS = stats(pur);
    const purity = {
      test: 'Chromatographic purity', method: DB.method.hplc, unit: 'area%',
      rt: C.rt, replicates: pur.map(v => round(v, 2)), n,
      mean: round(purS.mean, 2), sd: round(purS.sd, 2),
      spec: '≥ 98.0 area%', pass: purS.mean >= 98,
      display: `${round(purS.mean, 1)} area% (n=${n}, s=${round(purS.sd, 2)}) · RT ${C.rt.toFixed(2)} min`,
      impuritiesNamed: C.impurities || []
    };

    /* mass balance: water + counter-ion + peptide assay */
    const water = reps(r, C.waterPct.mean, C.waterPct.sd, n, 0.2, 12);
    const waterS = stats(water);
    const tfa = reps(r, C.counterIonPct.mean, C.counterIonPct.sd, n, 0, 30);
    const tfaS = stats(tfa);
    const netFactor = (1 - waterS.mean / 100 - tfaS.mean / 100) * (purS.mean / 100);
    /* fills are targeted so NET peptide meets label claim: gross is overfilled
       to compensate for water, counter-ion and impurity mass */
    const gross = reps(r, mg * 1.01 / netFactor, mg * 0.012, n, mg * 0.92, mg * 1.3);
    const grossS = stats(gross);
    const netMg = grossS.mean * netFactor;
    const quant = {
      test: 'Net peptide content', method: 'Gravimetric × NPC × purity', unit: 'mg/vial',
      replicates: gross.map(v => round(v * netFactor, 2)), n,
      mean: round(netMg, 2), sd: round(grossS.sd * netFactor, 2),
      labelClaim: mg, pctOfLabel: round(netMg / mg * 100, 1),
      spec: '90–110% of label', pass: netMg / mg >= 0.9 && netMg / mg <= 1.1,
      display: `${round(netMg, 2)} mg · ${round(netMg / mg * 100, 1)}% of ${mg} mg label`
    };
    const waterRes = {
      test: 'Water content', method: DB.method.water, unit: '%',
      replicates: water.map(v => round(v, 2)), n,
      mean: round(waterS.mean, 2), sd: round(waterS.sd, 2),
      spec: '≤ 10%', pass: waterS.mean <= 10,
      display: `${round(waterS.mean, 1)}% w/w`
    };
    const counterIon = {
      test: `Counter-ion (${C.counterIon})`, method: DB.method.counterIon, unit: '%',
      replicates: tfa.map(v => round(v, 2)), n,
      mean: round(tfaS.mean, 2), sd: round(tfaS.sd, 2),
      spec: C.counterIon === 'TFA' ? '≤ 25%' : 'report', pass: tfaS.mean <= 25,
      display: C.counterIon === 'none' ? 'not applicable' : `${round(tfaS.mean, 1)}% w/w ${C.counterIon}`
    };

    /* limit tests */
    const endotoxin = { test: 'Bacterial endotoxins', method: DB.method.endotoxin, unit: 'EU/mg', result: '< 0.05', spec: '< 10 EU/mg', pass: true, display: '< 0.05 EU/mg' };
    const metals = { test: 'Heavy metals (Pb, Cd, As, Hg)', method: 'ICP-MS', unit: 'ppm', result: 'below limits', spec: 'USP <232>', pass: true, display: 'Pb, Cd, As, Hg below limits' };
    const sterility = { test: 'Sterility', method: DB.method.sterility, result: 'no growth · 14 days', spec: 'USP <71>', pass: true, display: 'No growth · 14 days' };
    const fentanyl = { test: 'Fentanyl screen', method: 'LC-MS/MS · 337.2 → 188.1', result: 'not detected', spec: 'not detected', pass: true, display: 'Not detected' };
    const conformityRSD = round(Math.abs(normal(r, 1.1, 0.3)), 1);
    const conformity = { test: 'Vial-to-vial conformity', method: 'Gravimetric, 10 vials', unit: '%RSD', result: conformityRSD, spec: '≤ 5% RSD', pass: conformityRSD <= 5, display: `RSD ${conformityRSD}% · 10 vials` };

    const results = [identity, purity, quant, endotoxin, metals, sterility, conformity, fentanyl];
    if (tier >= 10) results.push(
      { test: 'Residual solvents', method: 'Headspace GC · USP <467>', result: 'below ICH Q3C limits', pass: true, display: 'Below ICH Q3C limits' },
      waterRes
    );
    if (tier >= 12) results.push(
      counterIon,
      { test: 'Sequence confirmation', method: 'MS/MS · b and y ions', result: 'sequence confirmed', pass: true, display: 'b·y ladder matches — sequence confirmed' }
    );
    if (tier >= 15) results.push(
      { test: 'Container closure integrity', method: 'Vacuum decay · USP <1207>', result: 'intact', pass: true, display: 'Seal intact' },
      { test: 'Solubility and clarity', method: 'Visual · bacteriostatic water', result: 'clear, colorless', pass: true, display: 'Clear and colorless at 2 mg/mL' },
      { test: 'pH (reconstituted)', method: 'Potentiometric', result: round(normal(r, 6.4, 0.5), 1), spec: '4.0–8.0', pass: true, display: `pH ${round(normal(r, 6.4, 0.4), 1)}` }
    );
    if (tier >= 20) results.push(
      { test: 'Appearance', method: 'Visual · USP <790>', result: 'white lyophilized cake', pass: true, display: C.notes && C.notes.includes('blue') ? 'Blue lyophilized cake (Cu complex)' : 'White lyophilized cake' },
      { test: 'Subvisible particulates', method: 'Light obscuration · USP <788>', result: 'conforms', pass: true, display: 'Conforms USP <788>' },
      { test: 'Aggregates (HMW)', method: 'SEC-HPLC', result: round(Math.abs(normal(r, 0.3, 0.12)), 2) + '%', spec: '≤ 2%', pass: true, display: 'HMW species ≤ 0.5%' },
      { test: 'Chiral purity', method: 'Chiral GC-MS', result: 'no D-isomer detected', pass: true, display: 'No mirror-form residues detected' }
    );

    return {
      lab: 'Vanterra Labs', compound, cas: C.cas, formula: C.formula,
      lot, strengthMg: mg, tier: tier + 'X', replicates: n,
      method: DB.method, rt: C.rt,
      results,
      allPass: results.every(x => x.pass !== false),
      note: 'Replicate testing: quantitative results are the mean of n=' + n + ' independent measurements with sample standard deviation reported.',
      disclaimer: 'Illustrative generated data. Results apply to samples submitted; testing is not approval for human or veterinary use.'
    };
  }

  window.VTL = {
    ready,
    db: () => DB,
    list: () => DB ? Object.keys(DB.compounds) : [],
    mz,
    generateCOA
  };
})();
