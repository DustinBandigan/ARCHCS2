function encodeDeclet(d1, d2, d3) {
  const a = d1.toString(2).padStart(4, "0");
  const b = d2.toString(2).padStart(4, "0");
  const c = d3.toString(2).padStart(4, "0");
  const key = a[0] + b[0] + c[0];

  switch (key) {
    case "000": return a.slice(1) + b.slice(1) + "0" + c.slice(1);
    case "001": return a.slice(1) + b.slice(1) + "100" + c[3];
    case "010": return a.slice(1) + c.slice(1, 3) + b[3] + "101" + c[3];
    case "100": return c.slice(1, 3) + a[3] + b.slice(1) + "110" + c[3];
    case "110": return c.slice(1, 3) + a[3] + "00" + b[3] + "111" + c[3];
    case "101": return b.slice(1, 3) + a[3] + "01" + b[3] + "111" + c[3];
    case "011": return a.slice(1) + "10" + b[3] + "111" + c[3];
    case "111": return "00" + a[3] + "11" + b[3] + "111" + c[3];
  }
}

function formatBits(bin32) {
  const spacedBinary = [
    bin32.slice(0, 1),   // Sign (1)
    bin32.slice(1, 6),   // Combination (5)
    bin32.slice(6, 12),  // Exponent Continuation (6)
    bin32.slice(12, 22), // Declet 1 (10)
    bin32.slice(22, 32)  // Declet 2 (10)
  ].join(" ");

  const hex = (parseInt(bin32, 2) >>> 0)
    .toString(16)
    .toUpperCase()
    .padStart(8, "0");

  return { binary: spacedBinary, hex: `0x${hex}` };
}

export function decimalToDecimal32(input) {
  let str = String(input).trim().toLowerCase();
  if (!str) {
    throw new Error("Enter a decimal number or special value (e.g. 12.34, Infinity, NaN).");
  }

  // Sign bit
  let sign = "0";
  if (str.startsWith("-")) {
    sign = "1";
    str = str.slice(1);
  } else if (str.startsWith("+")) {
    str = str.slice(1);
  }

  // Special Cases
  if (str === "snan") return formatBits(sign + "11111" + "100000" + "0".repeat(20));
  if (str === "nan" || str === "qnan") return formatBits(sign + "11111" + "000000" + "0".repeat(20));
  if (str === "inf" || str === "infinity") return formatBits(sign + "11110" + "000000" + "0".repeat(20));

  // Parse decimal / scientific notation
  const match = str.match(/^(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/);
  if (!match || (!match[1] && !match[2])) {
    throw new Error("Invalid decimal format. Example: -12.345 or 1.5e-3");
  }

  const intPart = match[1] || "";
  const fracPart = match[2] || "";
  let exponent = match[3] ? parseInt(match[3], 10) : 0;
  let digits = (intPart + fracPart).replace(/^0+/, "");
  exponent -= fracPart.length;

  // Handle Zero
  if (digits === "") {
    const biasedExp = Math.max(0, Math.min(191, exponent + 101));
    const expBin = biasedExp.toString(2).padStart(8, "0");
    return formatBits(sign + expBin.slice(0, 2) + "000" + expBin.slice(2) + "0".repeat(20));
  }

  // Round to 7 significant digits (default: round-to-nearest ties-to-even)
  if (digits.length > 7) {
    const shift = digits.length - 7;
    let kept = BigInt(digits.slice(0, 7));
    const firstDropped = Number(digits[7]);
    const restNonZero = /[1-9]/.test(digits.slice(8));

    if (firstDropped > 5 || (firstDropped === 5 && (restNonZero || kept % 2n === 1n))) {
      kept += 1n;
    }

    digits = kept.toString();
    exponent += shift;

    if (digits.length > 7) {
      digits = digits.slice(0, 7);
      exponent += 1;
    }
  }

  // Clamp exponent (-101 to 90, bias = 101)
  while (exponent > 90 && digits.length < 7) {
    digits += "0";
    exponent -= 1;
  }
  if (exponent > 90) {
    return formatBits(sign + "11110" + "000000" + "0".repeat(20)); // Overflow -> Infinity
  }
  if (exponent < -101) {
    const shift = -101 - exponent;
    digits = shift >= digits.length ? "0" : digits.slice(0, digits.length - shift);
    exponent = -101;
  }

  digits = digits.padStart(7, "0");

  // Combination (5 bits) + Exponent Continuation (6 bits)
  const expBin = (exponent + 101).toString(2).padStart(8, "0");
  const msd = Number(digits[0]);
  const combination = msd <= 7
    ? expBin.slice(0, 2) + msd.toString(2).padStart(3, "0")
    : "11" + expBin.slice(0, 2) + (msd - 8).toString(2);

  // Coefficient Continuation (two 10-bit DPD declets)
  const d1 = encodeDeclet(Number(digits[1]), Number(digits[2]), Number(digits[3]));
  const d2 = encodeDeclet(Number(digits[4]), Number(digits[5]), Number(digits[6]));

  return formatBits(sign + combination + expBin.slice(2) + d1 + d2);
}