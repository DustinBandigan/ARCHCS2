import { decimalToDecimal32 } from "./decimal32.js";
 
function hexToBinary(hex) {
  let bits = "";
  for (let i = 0; i < hex.length; i++) {
    bits = bits + parseInt(hex[i], 16).toString(2).padStart(4, "0");
  }
  return bits;
}
 
function decodeDeclet(bits) {
  const p = Number(bits[0]);
  const q = Number(bits[1]);
  const r = Number(bits[2]);
  const s = Number(bits[3]);
  const t = Number(bits[4]);
  const u = Number(bits[5]);
  const v = Number(bits[6]);
  const w = Number(bits[7]);
  const x = Number(bits[8]);
  const y = Number(bits[9]);
 
  const pqr = 4 * p + 2 * q + r;
  const stu = 4 * s + 2 * t + u;
  const wxy = 4 * w + 2 * x + y;
  const pqy = 4 * p + 2 * q + y;
  const pqu = 4 * p + 2 * q + u;
  const sty = 4 * s + 2 * t + y;
 
  if (v === 0) {
    return [pqr, stu, wxy];
  }
  if (w === 0 && x === 0) {
    return [pqr, stu, 8 + y];
  }
  if (w === 0 && x === 1) {
    return [pqr, 8 + u, sty];
  }
  if (w === 1 && x === 0) {
    return [8 + r, stu, pqy];
  }
  // from here v, w, x are all 1
  if (s === 0 && t === 0) {
    return [8 + r, 8 + u, pqy];
  }
  if (s === 0 && t === 1) {
    return [8 + r, pqu, 8 + y];
  }
  if (s === 1 && t === 0) {
    return [pqr, 8 + u, 8 + y];
  }
  return [8 + r, 8 + u, 8 + y];
}
 
function parseHex(text) {
  const hex = text.replace(/^0x/i, "");
 
  if (!/^[0-9a-f]{8}$/i.test(hex)) {
    throw new Error("Hex input must be exactly 8 hex digits.");
  }
 
  const fields = readFields(hex);
 
  if (fields.special === "NaN") {
    return NaN;
  }
  if (fields.special === "Infinity") {
    return Infinity;
  }
  if (fields.special === "-Infinity") {
    return -Infinity;
  }
 
  let sign = 1n;
  if (fields.negative) {
    sign = -1n;
  }
 
  if (fields.exponent >= 0) {
    return { num: sign * fields.coefficient * 10n ** BigInt(fields.exponent), den: 1n };
  } else {
    return { num: sign * fields.coefficient, den: 10n ** BigInt(-fields.exponent) };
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
    // remove zeros at the end of the decimals (9.250000 = 9.25)
    while (text.endsWith("0")) {
      text = text.slice(0, -1);
    }
    if (text.endsWith(".")) {
      text = text.slice(0, -1);
    }
  }
 
  return negative ? "-" + text : text;
}
 
// rounds a fraction to 7 significant digits (round to nearest, ties to even)
// numerator / denom
// num *10 / denom
// num * 100 / denom
// etc, etc until it reaches 8 digits for rounding
// also take note of exponent and exponent will adjust for the extra 0s
function roundToSevenDigits(num, den) {
  if (num === 0n) {
    return { result: "0", coefficient: 0n, exponent: 0, overflow: false, underflow: false };
  }
 
  const negative = num < 0n;
  const absNum = negative ? -num : num;
 
  let top = absNum;
  let moved = 0;
  while (top / den < 10000000n) {
    top = top * 10n;
    moved = moved + 1;
  }
  let digits = (top / den).toString();
  const leftOver = top % den !== 0n;
 
  let exp = -moved + (digits.length - 7);
 
  if (exp < -101) {
    exp = -101;
  }
  const cutCount = exp + moved;
 
  while (digits.length <= cutCount) {
    digits = "0" + digits;
  }
  const kept = digits.slice(0, digits.length - cutCount);
  const cutOff = digits.slice(digits.length - cutCount);
 
  // round to nearest, ties to even
  let q = BigInt(kept);
  const firstCut = Number(cutOff[0]);
  let moreAfter = leftOver;
  for (let i = 1; i < cutOff.length; i++) {
    if (cutOff[i] !== "0") {
      moreAfter = true;
    }
  }
 
  if (firstCut > 5) {
    // more than half, so round up
    q = q + 1n;
  } else if (firstCut === 5) {
    if (moreAfter) {
      // more than half, so round up
      q = q + 1n;
    } else if (q % 2n === 1n) {
      // half so round to the even 
      q = q + 1n;
    }
  }
  // less than half: keep q
 
  // rounding up can make 9999999 become 10000000 (8 digits)
  if (q === 10000000n) {
    q = 1000000n;
    exp = exp + 1;
  }
 
  if (exp > 90) {
    return {
      result: negative ? "-Infinity" : "Infinity",
      coefficient: null,
      exponent: null,
      overflow: true,
      underflow: false
    };
  }
 
  if (q === 0n) {
    return { result: "0", coefficient: 0n, exponent: -101, overflow: false, underflow: true };
  }
 
  const underflow = q < 1000000n;
 
  const result = makeDecimalString(negative, q, exp);
  return {
    result: result,
    coefficient: negative ? -q : q,
    exponent: exp,
    overflow: false,
    underflow: underflow
  };
}
 
function toSuperscript(n) {
  const map = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
                "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return String(n).split("").map(function (ch) { return map[ch]; }).join("");
}
  
function makeStep(title, lines) {
  return { title: title, lines: lines };
}
 
function fractionToString(f) {
  if (typeof f === "number") {
    if (Number.isNaN(f)) return "NaN";
    if (f > 0) return "Infinity";
    return "-Infinity";
  }
  const denText = f.den.toString();
  if (denText !== "1" + "0".repeat(denText.length - 1)) {
    // not a power of 10 (like 125 / 70), so do long division to get the decimal
    const isNegative = f.num < 0n;
    const top = isNegative ? -f.num : f.num;
    const whole = top / f.den;
    let remainder = top % f.den;
    let text = whole.toString();
    if (remainder === 0n) {
      return isNegative ? "-" + text : text;
    }
    text = text + ".";
    let sigDigits = 0; // digits counted from the first non-zero digit
    if (whole > 0n) {
      sigDigits = whole.toString().length;
    }
    while (remainder !== 0n && sigDigits < 12) {
      remainder = remainder * 10n;
      const digit = remainder / f.den;
      remainder = remainder % f.den;
      text = text + digit;
      if (sigDigits > 0 || digit > 0n) {
        sigDigits = sigDigits + 1;
      }
    }
    if (remainder !== 0n) {
      text = text + "..."; // the digits keep going
    }
    return isNegative ? "-" + text : text;
  }
  const negative = f.num < 0n;
  const absNum = negative ? -f.num : f.num;
  return makeDecimalString(negative, absNum, -(denText.length - 1));
}
 
function readFields(hex) {
  const bits = hexToBinary(hex.replace(/^0x/i, ""));
  const parts = [bits.slice(0, 1), bits.slice(1, 6), bits.slice(6, 12), bits.slice(12, 22), bits.slice(22, 32)];
  const combo = parts[1];
 
  if (combo === "11111") {
    return { parts: parts, special: "NaN" };
  }
  if (combo === "11110") {
    if (parts[0] === "1") {
      return { parts: parts, special: "-Infinity" };
    }
    return { parts: parts, special: "Infinity" };
  }
 
  let expTop;
  let firstDigit;
  if (combo.slice(0, 2) === "11") {
    expTop = combo.slice(2, 4);
    firstDigit = 8 + Number(combo[4]);
  } else {
    expTop = combo.slice(0, 2);
    firstDigit = parseInt(combo.slice(2), 2);
  }
 
  const biased = parseInt(expTop + parts[2], 2);
  const group1 = decodeDeclet(parts[3]).join("");
  const group2 = decodeDeclet(parts[4]).join("");
 
  return {
    parts: parts,
    special: null,
    negative: parts[0] === "1",
    expTop: expTop,
    firstDigit: firstDigit,
    biased: biased,
    exponent: biased - 101,
    group1: group1,
    group2: group2,
    coefficient: BigInt(String(firstDigit) + group1 + group2)
  };
}
 
// sign | combination | exponent | coefficient
function putTogether(title, binary, hex) {
  const lines = [
    "sign | combination | exponent | coefficient",
    "Binary: " + binary
  ];
  if (hex) {
    lines.push("Hexadecimal: " + hex);
  }
  return makeStep(title, lines);
}
 
// convert back into coefficient x 10^exponent
function readNumber(title, fields) {
  if (fields.special) {
    return makeStep(title, [fields.special + " has no coefficient or exponent."]);
  }
  const sign = fields.negative ? -1n : 1n;
  const shown = fractionToString(
    fields.exponent >= 0
      ? { num: sign * fields.coefficient * 10n ** BigInt(fields.exponent), den: 1n }
      : { num: sign * fields.coefficient, den: 10n ** BigInt(-fields.exponent) }
  );
  return makeStep(title, [
    "Sign bit " + fields.parts[0] + " = " + (fields.negative ? "negative" : "positive"),
    "Exponent bits = " + fields.expTop + " (from combination) + " + fields.parts[2] +
      " = " + fields.biased + ". Then " + fields.biased + " - 101 (bias) = " + fields.exponent,
    "Coefficient digits = " + fields.firstDigit + " (from combination) + " + fields.group1 + " + " + fields.group2 +
      " = " + fields.coefficient,
    "Number = " + (fields.negative ? "-" : "") + fields.coefficient + " * 10" + toSuperscript(fields.exponent) + " = " + shown
  ]);
}
 
 
// returns the sign of an operand: 1, -1 or 0 (works for NaN / Infinity too)
function signOf(x) {
  if (typeof x === "number") {
    return x;
  }
  if (x.num > 0n) return 1;
  if (x.num < 0n) return -1;
  return 0;
}
 
// a hex input gets two steps: its bits, then its decimal and exponent
function addHexSteps(steps, name, value, format) {
  if (format !== "hex") {
    return; // a decimal input is already a decimal
  }
  const fields = readFields(String(value).trim());
  steps.push(putTogether(name + ": putting it together", fields.parts.join(" ")));
  steps.push(readNumber(name + ": decimal and exponent", fields));
}
 
 
function operationLine(operation, A, B, resultText) {
  let symbol = "÷";
  if (operation === "subtract") {
    symbol = "-";
  }
  let bText = fractionToString(B);
  if (bText[0] === "-") {
    bText = "(" + bText + ")";
  }
  return fractionToString(A) + " " + symbol + " " + bText + " = " + resultText;
}
 
export function calculate(operation, a, b, options = {}) {
  const aFormat = options.aFormat || "decimal";
  const bFormat = options.bFormat || "decimal";
 
  if (operation !== "subtract" && operation !== "divide") {
    throw new Error("Operation must be subtract or divide.");
  }
 
  const A = parseInput(a, aFormat);
  const B = parseInput(b, bFormat);
 
 
  // special cases: NaN, Infinity, or dividing by zero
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
    const formats = decimalToDecimal32(String(special));
 
    const steps = [];
    addHexSteps(steps, "First number", a, aFormat);
    addHexSteps(steps, "Second number", b, bFormat);
    steps.push(makeStep("Operation", [operationLine(operation, A, B, String(special)) + " (special case)"]));
    steps.push(makeStep("Round", ["Special values are not rounded."]));
    steps.push(putTogether("Result: putting it together", formats.binary, formats.hex));
 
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
 
 
  const rounded = roundToSevenDigits(num, den);
 
  let encodeInput;
  let notation = null;
  let finalCoefficient = rounded.coefficient;
  let finalExponent = rounded.exponent;
  if (rounded.overflow) {
    encodeInput = rounded.result;
  } else if (rounded.coefficient === 0n) {
    encodeInput = rounded.underflow ? "0e-101" : "0";
    notation = "0";
  } else {
    while (finalExponent < 0 && finalCoefficient % 10n === 0n) {
      finalCoefficient = finalCoefficient / 10n;
      finalExponent = finalExponent + 1;
    }
    encodeInput = finalCoefficient.toString() + "e" + finalExponent;
    notation = finalCoefficient + " * 10" + toSuperscript(finalExponent);
  }
 
 
  const formats = decimalToDecimal32(encodeInput);
 
  const exactText = fractionToString({ num: num, den: den });
  const steps = [];
  addHexSteps(steps, "First number", a, aFormat);
  addHexSteps(steps, "Second number", b, bFormat);
  steps.push(makeStep("Operation", [operationLine(operation, A, B, exactText)]));
 
  const roundLines = [];
  if (rounded.overflow) {
    roundLines.push("Too big for Decimal32 (exponent above 90), so the result is " + rounded.result + ".");
  } else if (rounded.underflow) {
    roundLines.push("Too small for Decimal32 (exponent below -101), so it is rounded to the smallest exponent: " + rounded.result);
  } else if (exactText !== rounded.result) {
    roundLines.push("Keep 7 digits and round to nearest, ties to even.");
    roundLines.push(exactText + " = " + rounded.result);
  } else {
    roundLines.push("The result fits in 7 digits, so no rounding is needed: " + rounded.result);
  }
  steps.push(makeStep("Round", roundLines));
  steps.push(putTogether("Result: putting it together", formats.binary, formats.hex));
 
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
 