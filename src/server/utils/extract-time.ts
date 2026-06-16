import crypto from "crypto";

export const extractTargetCommentRT = (comment: string): number | null => {
  const cleanText = comment.trim().toLowerCase();
  if (!cleanText) return null;

  // 1. First try to find any number that appears after words like: want, make, move, set, put, get, need, change, adjust, target, should, at, on, to
  const prefixMatch = cleanText.match(
    /\b(?:want|make|move|set|put|get|need|change|adjust|target|should|at|on|to)\b[^0-9]*?(\d+(?:\.\d+)?)/i,
  );
  if (prefixMatch?.[1]) {
    const val = parseFloat(prefixMatch[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }
  // 2. Then try the existing unit-based pattern (X min, X minutes)
  const unitMatch = cleanText.match(
    /(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)/i,
  );
  if (unitMatch?.[1]) {
    const val = parseFloat(unitMatch[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }

  // 3. Then try standalone number
  const numberMatch = cleanText.match(/(\d+(?:\.\d+)?)/);
  if (numberMatch?.[1]) {
    const val = parseFloat(numberMatch[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }

  return null;
};

export const extractMultipleTargetCommentRTs = (comment: string): number[] => {
  const matches = [
    ...comment.matchAll(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)?/gi),
  ];

  const values: number[] = [];

  for (const m of matches) {
    if (m[1]) {
      const val = parseFloat(m[1]);
      if (Number.isFinite(val) && val > 0) {
        values.push(val);
      }
    }
  }

  return [...new Set(values)].sort((a, b) => a - b);
};

export function generateCalculationKey(
  column: unknown,
  compounds: unknown,
  method: unknown,
) {
  const payload = JSON.stringify({
    column,
    compounds,
    method,
  });

  return crypto.createHash("sha256").update(payload).digest("hex");
}

export function generateCacheKey(
  column: {
    id: string;
    length?: number;
    internalDiameter?: number;
    particleSize?: number;
  },
  compounds: unknown,
  method: unknown,
) {
  const payload = JSON.stringify({
    column: {
      id: column.id,
      length: column.length,
      internalDiameter: column.internalDiameter,
      particleSize: column.particleSize,
    },
    compounds,
    method,
  });

  return crypto.createHash("sha256").update(payload).digest("hex");
}
