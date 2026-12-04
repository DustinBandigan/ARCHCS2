function parseInput(value, base) {
  if (base !== 10 && base !== 2) {
    throw new Error("Base must be 10 or 2.");
  }

  const raw = String(value).trim();

  const withoutPrefix = base === 2
    ? raw.replace(/^([+-]?)0b/i, "$1")
    : raw;

  const pattern = base === 2
    ? /^([+-]?)([01]+)(?:\.([01]+))?$/
    : /^([+-]?)(\d+)(?:\.(\d+))?$/;

  const match = withoutPrefix.match(pattern);

  if (!match) {
    throw new Error(
      base === 2
        ? "Enter a valid binary number, e.g. -101.101."
        : "Enter a valid decimal number, e.g. -12.345."
    );
  }

  const [, sign, integer, fractional = ""] = match;

  const digits = integer + fractional;

  const magnitude = BigInt(
    base === 2 ? `0b${digits}` : digits
  );

  const denominator =
    BigInt(base) ** BigInt(fractional.length);

  return {
    numerator: sign === "-" ? -magnitude : magnitude,
    denominator
  };
}

function formatScaled(scaled, base, precision) {
  const negative = scaled < 0n;
  const magnitude = negative ? -scaled : scaled;

  const radix = BigInt(base);
  const scale = radix ** BigInt(precision);

  const whole = (magnitude / scale).toString(base);

  const fraction = precision > 0
    ? "." + (magnitude % scale)
        .toString(base)
        .padStart(precision, "0")
    : "";

  return `${negative ? "-" : ""}${whole}${fraction}`;
}

export function roundAll(value, inputFormat, precision) {
  const base = inputFormat === "binary"
    ? 2
    : inputFormat === "decimal"
      ? 10
      : null;

  if (!base) {
    throw new Error(
      "Input format must be decimal or binary."
    );
  }

  if (
    !Number.isSafeInteger(precision) ||
    precision < 0 ||
    precision > 100
  ) {
    throw new Error(
      "Precision must be a whole number from 0 to 100."
    );
  }

  const { numerator, denominator } =
    parseInput(value, base);

  const scaledNumerator =
    numerator * BigInt(base) ** BigInt(precision);

  // CHOPPING: Truncate toward zero
  const trunc = scaledNumerator / denominator;

  const remainder = scaledNumerator % denominator;

  // ROUND-UP: Toward positive infinity
  const up = trunc + (
    remainder !== 0n && scaledNumerator > 0n
      ? 1n
      : 0n
  );

  // ROUND-DOWN: Toward negative infinity
  const down = trunc - (
    remainder !== 0n && scaledNumerator < 0n
      ? 1n
      : 0n
  );

  // ROUND-TO-NEAREST TIES-TO-EVEN
  const absoluteRemainder =
    remainder < 0n ? -remainder : remainder;

  const twice = 2n * absoluteRemainder;

  const odd =
    (trunc < 0n ? -trunc : trunc) % 2n === 1n;

  const awayFromZero =
    scaledNumerator < 0n ? -1n : 1n;

  const nearest =
    twice > denominator ||
    (twice === denominator && odd)
      ? trunc + awayFromZero
      : trunc;

  return {
    chopping: formatScaled(trunc, base, precision),
    roundUp: formatScaled(up, base, precision),
    roundDown: formatScaled(down, base, precision),
    nearestEven: formatScaled(nearest, base, precision)
  };
}
