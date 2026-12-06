import { decimalToDecimal32 } from "./decimal32.js";
 
function decodeDeclet(declet) {
  const p = (declet >> 9) & 1;
  const q = (declet >> 8) & 1;
  const r = (declet >> 7) & 1;
  const s = (declet >> 6) & 1;
  const t = (declet >> 5) & 1;
  const u = (declet >> 4) & 1;
  const v = (declet >> 3) & 1;
  const w = (declet >> 2) & 1;
  const x = (declet >> 1) & 1;
  const y = declet & 1;
 
  function small(a, b, c) {
    return a * 4 + b * 2 + c;
  }
  function big(a) {
    return 8 + a;
  }
 
  if (v === 0) {
    return [small(p, q, r), small(s, t, u), small(w, x, y)];
  }
  if (w === 0 && x === 0) {
    return [small(p, q, r), small(s, t, u), big(y)];
  }
  if (w === 0 && x === 1) {
    return [small(p, q, r), big(u), small(s, t, y)];
  }
  if (w === 1 && x === 0) {
    return [big(r), small(s, t, u), small(p, q, y)];
  }
  // from here v, w, x are all 1
  if (s === 0 && t === 0) {
    return [big(r), big(u), small(p, q, y)];
  }
  if (s === 0 && t === 1) {
    return [big(r), small(p, q, u), big(y)];
  }
  if (s === 1 && t === 0) {
    return [small(p, q, r), big(u), big(y)];
  }
  return [big(r), big(u), big(y)];
}
 
// Converts an 8 digit hex string to a number (or NaN / Infinity)
function parseHex(text) {
  const hex = text.replace(/^0x/i, "");
 
  if (!/^[0-9a-f]{8}$/i.test(hex)) {
    throw new Error("Hex input must be exactly 8 hex digits.");
  }
 
  const bits = parseInt(hex, 16);
 
  // sign bit
  let sign = 1n;
  if ((bits >>> 31) === 1) {
    sign = -1n;
  }
 
  // combination field (5 bits after the sign)
  const combo = (bits >>> 26) & 31;
 
  if (combo === 31) {
    return NaN;
  }
  if (combo === 30) {
    return sign === 1n ? Infinity : -Infinity;
  }
 
  // the combination field gives the first digit and the top 2 bits of the exponent
  let expTop;
  let firstDigit;
  if ((combo >> 3) === 3) {
    // starts with 11, so the first digit is 8 or 9
    expTop = (combo >> 1) & 3;
    firstDigit = 8 + (combo & 1);
  } else {
    expTop = combo >> 3;
    firstDigit = combo & 7;
  }
 
  // exponent: 2 bits from the combo + 6 bits after it, bias is 101
  const expRest = (bits >>> 20) & 63;
  const exponent = ((expTop << 6) | expRest) - 101;
 
  // coefficient: first digit + 2 declets (3 digits each) = 7 digits
  const coefBits = bits & 0xfffff;
  const declet1 = decodeDeclet(coefBits >> 10);
  const declet2 = decodeDeclet(coefBits & 1023);
  const digits = [firstDigit].concat(declet1, declet2);
  const coefficient = BigInt(digits.join(""));
 
  if (exponent >= 0) {
    return { num: sign * coefficient * 10n ** BigInt(exponent), den: 1n };
  } else {
    return { num: sign * coefficient, den: 10n ** BigInt(-exponent) };
  }
}
  
function parseDecimal(text) {
  const lower = text.toLowerCase();
 
  if (lower === "nan") {
    return NaN;
  }
  if (lower === "infinity" || lower === "+infinity" || lower === "inf") {
    return Infinity;
  }
  if (lower === "-infinity" || lower === "-inf") {
    return -Infinity;
  }
 
  const match = text.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!match) {
    throw new Error("Invalid decimal number: " + text);
  }
 
  const sign = match[1];
  const wholePart = match[2];
  const fractionPart = match[3] || "";
 
  // "12.345" becomes 12345 / 1000
  let num = BigInt(wholePart + fractionPart);
  if (sign === "-") {
    num = -num;
  }
  const den = 10n ** BigInt(fractionPart.length);
 
  return { num: num, den: den };
}
 
function parseInput(value, format) {
  const text = String(value).trim();
  if (format === "hex") {
    return parseHex(text);
  }
  return parseDecimal(text);
}
 
 
const DIGITS = 7; // Decimal32 has a 7 digit coefficient
const LOWEST = 10n ** BigInt(DIGITS - 1); // 1000000, smallest 7 digit number
const HIGHEST = 10n ** BigInt(DIGITS);    // 10000000, first 8 digit number
 
function divideScaled(absNum, den, exp) {
  let n = absNum;
  let d = den;
  if (exp <= 0) {
    n = absNum * 10n ** BigInt(-exp);
  } else {
    d = den * 10n ** BigInt(exp);
  }
  return { q: n / d, r: n % d, d: d };
}
 
function makeDecimalString(negative, coefficient, exponent) {
  let digits = coefficient.toString();
  let text;
 
  if (exponent >= 0) {
    text = digits + "0".repeat(exponent);
  } else {
    const decimals = -exponent;
    // add zeros on the left if the point goes before the first digit
    while (digits.length <= decimals) {
      digits = "0" + digits;
    }
    const cut = digits.length - decimals;
    text = digits.slice(0, cut) + "." + digits.slice(cut);
    // remove zeros at the end of the decimals (9.250000 -> 9.25)
    text = text.replace(/0+$/, "").replace(/\.$/, "");
  }
 
  return negative ? "-" + text : text;
}
 
// Decimal32 limits for the exponent of the LAST digit of the coefficient
const MIN_EXP = -101; // smaller than this is underflow
const MAX_EXP = 90;   // bigger than this is overflow (largest value is 9.999999 x 10^96)
 
// rounds a fraction to 7 significant digits (round to nearest, ties to even)
// also checks for overflow and underflow
function roundToSevenDigits(num, den, steps) {
  if (num === 0n) {
    steps.push("The exact result is 0, nothing to round.");
    return { result: "0", coefficient: 0n, exponent: 0, overflow: false, underflow: false };
  }
 
  const negative = num < 0n;
  const absNum = negative ? -num : num;
 
  // guess the exponent using the number of digits, then fix it
  // we want the quotient to have exactly 7 digits
  let exp = absNum.toString().length - den.toString().length - DIGITS;
  let parts = divideScaled(absNum, den, exp);
 
  while (parts.q >= HIGHEST) {
    exp = exp + 1;
    parts = divideScaled(absNum, den, exp);
  }
  while (parts.q < LOWEST) {
    exp = exp - 1;
    parts = divideScaled(absNum, den, exp);
  }
 
  steps.push("Scale so there are exactly 7 digits: exponent = " + exp);
 
  // underflow: the exponent is too small, so we use the smallest exponent
  // and keep fewer than 7 digits (a subnormal number)
  if (exp < MIN_EXP) {
    exp = MIN_EXP;
    parts = divideScaled(absNum, den, exp);
    steps.push("Exponent is below " + MIN_EXP + " (underflow), so use exponent " + MIN_EXP + " and keep fewer digits");
  }
 
  steps.push("Quotient = " + parts.q + ", remainder = " + parts.r + " out of " + parts.d);
 
  // round to nearest, ties to even
  let q = parts.q;
  const twiceRemainder = 2n * parts.r;
  const isOdd = q % 2n === 1n;
 
  if (parts.r === 0n) {
    steps.push("Remainder is 0, so no rounding is needed.");
  } else if (twiceRemainder > parts.d) {
    q = q + 1n;
    steps.push("Remainder is more than half, so round up to " + q);
  } else if (twiceRemainder === parts.d) {
    if (isOdd) {
      q = q + 1n;
      steps.push("Remainder is exactly half and " + parts.q + " is odd, so round up to " + q);
    } else {
      steps.push("Remainder is exactly half and " + parts.q + " is even, so keep it");
    }
  } else {
    steps.push("Remainder is less than half, so keep " + q);
  }
 
  // rounding up can make 9999999 become 10000000 (8 digits)
  if (q === HIGHEST) {
    q = LOWEST;
    exp = exp + 1;
    steps.push("Rounding gave 8 digits, so use " + q + " and add 1 to the exponent");
  }
 
  // overflow: the number is too big for Decimal32, so the result is Infinity
  if (exp > MAX_EXP) {
    steps.push("Exponent " + exp + " is above " + MAX_EXP + " (overflow), so the result is Infinity");
    return {
      result: negative ? "-Infinity" : "Infinity",
      coefficient: null,
      exponent: null,
      overflow: true,
      underflow: false
    };
  }
 
  // underflow all the way to zero
  if (q === 0n) {
    steps.push("The result is too small and rounds to 0 (underflow)");
    return { result: "0", coefficient: 0n, exponent: MIN_EXP, overflow: false, underflow: true };
  }
 
  // fewer than 7 digits at the smallest exponent means a subnormal number
  const underflow = q < LOWEST;
  if (underflow) {
    steps.push("Only " + q.toString().length + " digits are left, so this is a subnormal number (underflow)");
  }
 
  const result = makeDecimalString(negative, q, exp);
  return {
    result: result,
    coefficient: negative ? -q : q,
    exponent: exp,
    overflow: false,
    underflow: underflow
  };
}
 
// writes a number using superscript characters, e.g. -6 -> "⁻⁶"
function toSuperscript(n) {
  const map = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
                "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return String(n).split("").map(function (ch) { return map[ch]; }).join("");
}
 
// ---------- Main function ----------
 
// returns the sign of an operand: 1, -1 or 0 (works for NaN / Infinity too)
function signOf(x) {
  if (typeof x === "number") {
    return x;
  }
  if (x.num > 0n) return 1;
  if (x.num < 0n) return -1;
  return 0;
}
 
export function calculate(operation, a, b, options = {}) {
  const aFormat = options.aFormat || "decimal";
  const bFormat = options.bFormat || "decimal";
 
  if (operation !== "subtract" && operation !== "divide") {
    throw new Error("Operation must be subtract or divide.");
  }
 
  const A = parseInput(a, aFormat);
  const B = parseInput(b, bFormat);
 
  const steps = [];
  steps.push("A = " + a + " (" + aFormat + "), B = " + b + " (" + bFormat + ")");
 
  const aIsSpecial = typeof A === "number";
  const bIsSpecial = typeof B === "number";
  const divideByZero = operation === "divide" && !bIsSpecial && B.num === 0n;
 
  if (aIsSpecial || bIsSpecial || divideByZero) {
    let special;
    if (operation === "subtract") {
      special = signOf(A) - signOf(B);
    } else {
      special = signOf(A) / signOf(B);
    }
    steps.push("Special case, result is " + special);
    const formats = decimalToDecimal32(String(special));
    steps.push("Decimal32 binary = " + formats.binary);
    steps.push("Decimal32 hex = " + formats.hex);
    return {
      result: String(special),
      notation: null,
      binary: formats.binary,
      hex: formats.hex,
      coefficient: null,
      exponent: null,
      overflow: false,
      underflow: false,
      steps: steps
    };
  }
 
  // exact result as a fraction
  let num;
  let den;
  if (operation === "subtract") {
    // a/b - c/d = (a*d - c*b) / (b*d)
    num = A.num * B.den - B.num * A.den;
    den = A.den * B.den;
  } else {
    // (a/b) / (c/d) = (a*d) / (b*c)
    num = A.num * B.den;
    den = A.den * B.num;
  }
 
  // keep the denominator positive
  if (den < 0n) {
    num = -num;
    den = -den;
  }
 
  steps.push("Exact result = " + num + "/" + den);
  steps.push("Round to " + DIGITS + " significant digits (nearest, ties to even):");
 
  const rounded = roundToSevenDigits(num, den, steps);
  steps.push("Final result (decimal) = " + rounded.result);
 
  let encodeInput;
  let notation = null;
  let finalCoefficient = rounded.coefficient;
  let finalExponent = rounded.exponent;
  if (rounded.overflow) {
    encodeInput = rounded.result; // "Infinity" or "-Infinity"
  } else if (rounded.coefficient === 0n) {
    // zero that came from underflow uses the smallest exponent
    encodeInput = rounded.underflow ? "0e" + MIN_EXP : "0";
    notation = "0";
  } else {
    // drop zeros at the end of the fraction part so we match the converter
    // e.g. 9250000 x 10^-6 becomes 925 x 10^-2, and -1000000 x 10^-6 becomes -1 x 10^0
    // (we stop at exponent 0 so whole numbers like 100 keep their zeros)
    while (finalExponent < 0 && finalCoefficient % 10n === 0n) {
      finalCoefficient = finalCoefficient / 10n;
      finalExponent = finalExponent + 1;
    }
    encodeInput = finalCoefficient.toString() + "e" + finalExponent;
    notation = finalCoefficient + " × 10" + toSuperscript(finalExponent);
  }
 
  if (notation !== null) {
    steps.push("Decimal32 form = " + notation);
  }
 
  const formats = decimalToDecimal32(encodeInput);
  steps.push("Decimal32 binary = " + formats.binary);
  steps.push("Decimal32 hex = " + formats.hex);
 
  return {
    result: rounded.result,
    notation: notation,
    binary: formats.binary,
    hex: formats.hex,
    coefficient: finalCoefficient === null ? null : finalCoefficient.toString(),
    exponent: finalExponent,
    overflow: rounded.overflow,
    underflow: rounded.underflow,
    steps: steps
  };
}
 
export function subtract(a, b, options) {
  return calculate("subtract", a, b, options);
}
 
export function divide(a, b, options) {
  return calculate("divide", a, b, options);
}
 