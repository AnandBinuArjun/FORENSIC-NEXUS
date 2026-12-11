export type CurrencyCode = "USD" | "GBP" | "EUR";

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: "$",
  GBP: "£",
  EUR: "€",
};

export interface TcoInputs {
  examiners: number;
  commercialSeatQuote: number;
  annualInfra: number;
  initialStorageTb: number;
  storageCostPerTbYear: number;
  annualBackupEgress: number;
  annualOpsTraining: number;
  annualGrowthPct: number;
  annualEscalationPct: number;
  years: number;
}

export interface TcoYearRow {
  year: number;
  storageTb: number;
  fnAnnual: number;
  commercialAnnual: number;
}

export interface TcoResult {
  fnTotal: number;
  commercialTotal: number;
  licenceDeltaTotal: number;
  breakdown: TcoYearRow[];
}

export function calculateTco(inputs: TcoInputs): TcoResult {
  const years = Math.min(5, Math.max(1, Math.round(inputs.years)));
  const growth = Math.max(0, inputs.annualGrowthPct) / 100;
  const escalation = Math.max(0, inputs.annualEscalationPct) / 100;

  let fnTotal = 0;
  let commercialTotal = 0;
  let licenceDeltaTotal = 0;
  const breakdown: TcoYearRow[] = [];

  for (let y = 1; y <= years; y += 1) {
    const escFactor = Math.pow(1 + escalation, y - 1);
    const storageTb = Number((inputs.initialStorageTb * Math.pow(1 + growth, y - 1)).toFixed(1));
    const storageCost = storageTb * inputs.storageCostPerTbYear * escFactor;
    const sharedOps = (inputs.annualInfra + inputs.annualBackupEgress + inputs.annualOpsTraining) * escFactor;
    const fnAnnual = Math.round(storageCost + sharedOps);
    const licences = Math.round(inputs.examiners * inputs.commercialSeatQuote * escFactor);
    const commercialAnnual = fnAnnual + licences;

    fnTotal += fnAnnual;
    commercialTotal += commercialAnnual;
    licenceDeltaTotal += licences;
    breakdown.push({ year: y, storageTb, fnAnnual, commercialAnnual });
  }

  return { fnTotal, commercialTotal, licenceDeltaTotal, breakdown };
}
