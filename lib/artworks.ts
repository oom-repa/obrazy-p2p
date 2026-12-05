// Číselníky a čistá logika (bez DB) – sdílí je stránky, server actions i testy.

export const TECHNIQUES = {
  olej: "Olej",
  akryl: "Akryl",
  akvarel: "Akvarel",
  grafika: "Grafika",
  fotografie: "Fotografie",
  jine: "Jiné",
} as const;
export type Technique = keyof typeof TECHNIQUES;

export const VALUE_BANDS = {
  do5: "do 5 tis. Kč",
  "5-20": "5–20 tis. Kč",
  "20-100": "20–100 tis. Kč",
  nad100: "nad 100 tis. Kč",
} as const;
export type ValueBand = keyof typeof VALUE_BANDS;

export const ARTWORK_STATUS = { available: "K zapůjčení", lent: "Právě půjčeno", hidden: "Skryto" } as const;
export type ArtworkStatus = keyof typeof ARTWORK_STATUS;

export const REQUEST_STATUS = { pending: "Čeká na vlastníka", accepted: "Přijato", rejected: "Odmítnuto" } as const;
export type RequestStatus = keyof typeof REQUEST_STATUS;

export const LOAN_STATUS = { agreed: "Domluveno", handed_over: "Předáno", returned: "Vráceno" } as const;
export type LoanStatus = keyof typeof LOAN_STATUS;

export const DURATIONS = [1, 3, 6] as const;

export const isTechnique = (v: string): v is Technique => v in TECHNIQUES;
export const isValueBand = (v: string): v is ValueBand => v in VALUE_BANDS;

/** Další stav zápůjčky: domluveno → předáno → vráceno. */
export function nextLoanStatus(status: LoanStatus): LoanStatus | null {
  if (status === "agreed") return "handed_over";
  if (status === "handed_over") return "returned";
  return null;
}

/** Plánovaný konec zápůjčky: od předání (nebo od domluvy) + počet měsíců. Vrací YYYY-MM-DD. */
export function loanDueDate(loan: { agreedAt: string; handedOverAt: string | null; durationMonths: number }) {
  const start = new Date(`${loan.handedOverAt ?? loan.agreedAt}T00:00:00Z`);
  start.setUTCMonth(start.getUTCMonth() + loan.durationMonths);
  return start.toISOString().slice(0, 10);
}

/** Blíží se konec? Běžící zápůjčka, které zbývá nejvýš `days` dní (nebo už je po termínu). */
export function isEndingSoon(
  loan: { status: LoanStatus; agreedAt: string; handedOverAt: string | null; durationMonths: number },
  today: string,
  days = 14,
) {
  if (loan.status === "returned") return false;
  const left = (Date.parse(loanDueDate(loan)) - Date.parse(today)) / 86_400_000;
  return left <= days;
}

export const formatDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("cs-CZ") : "–");
export const formatSize = (a: { widthCm: number; heightCm: number }) => `${a.widthCm} × ${a.heightCm} cm`;
export const formatDuration = (months: number) => `${months} ${months === 1 ? "měsíc" : months < 5 ? "měsíce" : "měsíců"}`;

export type CatalogFilters = {
  city?: string;
  technique?: Technique;
  valueBand?: ValueBand;
  widthMin?: number;
  widthMax?: number;
  heightMin?: number;
  heightMax?: number;
  onlyAvailable: boolean;
};

/** Filtry katalogu z query stringu. Neplatné hodnoty se tiše ignorují. */
export function parseFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const num = (k: string) => {
    const n = Number(one(k));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const technique = one("technique");
  const valueBand = one("value");
  return {
    city: one("city"),
    technique: technique && isTechnique(technique) ? technique : undefined,
    valueBand: valueBand && isValueBand(valueBand) ? valueBand : undefined,
    widthMin: num("wMin"),
    widthMax: num("wMax"),
    heightMin: num("hMin"),
    heightMax: num("hMax"),
    onlyAvailable: one("volne") === "1",
  };
}
