export function decimal(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new TypeError(`Expected a finite monetary value, got ${value}`);
  }
  const text = String(value).trim();
  const match = text.match(/^([+-]?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match) throw new TypeError(`Invalid decimal monetary value: ${value}`);
  const [, sign, whole, fraction = "", exponentText = "0"] = match;
  const exponent = Number(exponentText);
  let cents = BigInt(`${whole}${fraction}` || "0");
  const scale = fraction.length - exponent;
  if (scale < 2) {
    cents *= 10n ** BigInt(2 - scale);
  } else {
    const divisor = 10n ** BigInt(scale - 2);
    const remainder = cents % divisor;
    cents /= divisor;
    if (remainder * 2n >= divisor) cents += 1n;
  }
  const amount = Number(cents) / 100;
  return sign === "-" ? -amount : amount;
}

export function formatMoney(value) {
  return decimal(value).toFixed(2);
}

export function moneyEquals(actual, expected, tolerance = 0) {
  return Math.abs(decimal(actual) - decimal(expected)) <= tolerance;
}

export function addMoney(...values) {
  return decimal(values.reduce((total, value) => total + decimal(value), 0));
}

export function multiplyMoney(quantity, unitPrice) {
  return decimal(Number(quantity) * Number(unitPrice));
}
