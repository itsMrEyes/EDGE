export interface MoneyFormat {
  currencySymbol: string;
  currencyPosition: "prefix" | "suffix";
  decimals: number;
  grouping: boolean;
}

const DIGIT_MAP: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

export function normalizeDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (char) => DIGIT_MAP[char] ?? char);
}

export function parseScaled(
  input: string,
  decimals: number,
  options?: { allowZero?: boolean },
): number | null {
  const cleaned = normalizeDigits(input).trim().replace(/,/g, "").replace(/\s/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const [wholePart, fractionPart = ""] = cleaned.split(".");
  if (fractionPart.length > decimals) return null;
  const scale = 10 ** decimals;
  const whole = Number(wholePart);
  const fraction = Number((fractionPart + "0".repeat(decimals)).slice(0, decimals) || "0");
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(fraction)) return null;
  const value = whole * scale + fraction;
  if (!Number.isSafeInteger(value)) return null;
  if (value < 0) return null;
  if (value === 0 && !options?.allowZero) return null;
  return value;
}

export function parseMoney(input: string, decimals: number): number | null {
  return parseScaled(input, decimals);
}

export function formatScaled(amount: number, decimals: number, grouping: boolean): string {
  const negative = amount < 0;
  const absolute = Math.abs(amount);
  const scale = 10 ** decimals;
  const whole = Math.floor(absolute / scale);
  const fraction = absolute % scale;
  const wholeText = grouping ? whole.toLocaleString("en-US") : String(whole);
  const number =
    decimals === 0 ? wholeText : `${wholeText}.${String(fraction).padStart(decimals, "0")}`;
  return negative ? `-${number}` : number;
}

export function formatMoney(amount: number, prefs: MoneyFormat): string {
  const number = formatScaled(amount, prefs.decimals, prefs.grouping);
  const negative = number.startsWith("-");
  const body = negative ? number.slice(1) : number;
  const text =
    prefs.currencyPosition === "prefix" ? `${prefs.currencySymbol}${body}` : `${body} ${prefs.currencySymbol}`;
  return negative ? `-${text}` : text;
}

export function formatQuantity(minor: number): string {
  const negative = minor < 0;
  const absolute = Math.abs(minor);
  const whole = Math.floor(absolute / 100);
  const fraction = absolute % 100;
  let text = String(whole);
  if (fraction !== 0 && fraction % 10 === 0) text = `${whole}.${fraction / 10}`;
  else if (fraction !== 0) text = `${whole}.${String(fraction).padStart(2, "0")}`;
  return negative ? `-${text}` : text;
}

export function moneyToMajor(amount: number, decimals: number): string {
  return formatScaled(amount, decimals, false);
}
