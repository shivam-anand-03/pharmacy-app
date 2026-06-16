import { z } from "zod";

/**
 * Zod schema for the chromatogram-simulation result.
 *
 * This is the canonical contract used with `llm.withStructuredOutput(...)`.
 * Passing a Zod schema makes LangChain force the model to emit a matching
 * object and return it already-parsed (and validated) — so callers get a typed
 * value back instead of having to hand-parse the model's text. `ChromatogramResult`
 * (below) is the inferred TS type shared by the server and the UI.
 */
export const chromatogramZodSchema = z.object({
  // Column dead time t0 (min) — the void-volume marker every RT is measured from.
  t0: z.number(),
  // Theoretical plate count N — the column's efficiency for this run.
  plateCount: z.number(),
  // One entry per analyte: where it elutes and how sharp the peak is.
  peaks: z.array(
    z.object({
      name: z.string(),
      retentionTime: z.number(), // RT in minutes
      capacityFactor: z.number(), // k' = (RT - t0) / t0
      peakWidth: z.number(), // FWHM in minutes — used to draw the Gaussian
    }),
  ),
  // Pairwise resolution Rs between adjacent peaks (≥ 1.5 = baseline separated).
  resolutions: z.array(
    z.object({
      compounds: z.array(z.string()),
      resolution: z.number(),
    }),
  ),
  minResolution: z.number(), // worst adjacent Rs in the run
  hasCoElution: z.boolean(), // true if any adjacent Rs < 1.5
  hasEarlyElution: z.boolean(), // true if any peak elutes at/near the dead time
  warnings: z.array(z.string()), // tailing, assumptions, risks
  reasoningLogs: z.array(z.string()), // step-by-step physical-chem working
});

export type ChromatogramResult = z.infer<typeof chromatogramZodSchema>;

/**
 * Zod schema for an AI-proposed optimized method.
 *
 * Returned by the Anthropic-backed optimizer when the original simulation shows
 * co-elution or early elution. Only the tunable knobs are returned; the calling
 * code merges these onto the existing method (mobile-phase names, etc. are kept).
 */
export const optimizedMethodZodSchema = z.object({
  elutionMode: z.enum(["isocratic", "gradient"]),
  organicPercent: z.number().nullable(), // isocratic %B (null for gradient)
  gradientStart: z.number().nullable(), // gradient start %B
  gradientEnd: z.number().nullable(), // gradient end %B
  gradientTime: z.number().nullable(), // gradient duration (min)
  flowRate: z.number(), // mL/min
  temperature: z.number(), // °C
  runTime: z.number(), // total run length (min)
  mobilePhaseA: z.string(), // aqueous / buffer
  mobilePhaseB: z.string(), // organic
  rationale: z.string(), // human-readable explanation of the change
});

export type OptimizedMethod = z.infer<typeof optimizedMethodZodSchema>;

export const chromatogramSchema = {
  type: "json_schema",
  json_schema: {
    name: "chromatogram_simulation",
    strict: true,
    schema: {
      type: "object",
      properties: {
        t0: { type: "number" },
        plateCount: { type: "number" },
        peaks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              retentionTime: { type: "number" },
              capacityFactor: { type: "number" },
              peakWidth: { type: "number" },
            },
            required: ["name", "retentionTime", "capacityFactor", "peakWidth"],
            additionalProperties: false,
          },
        },
        resolutions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              compounds: {
                type: "array",
                items: { type: "string" },
              },
              resolution: { type: "number" },
            },
            required: ["compounds", "resolution"],
            additionalProperties: false,
          },
        },
        minResolution: { type: "number" },
        hasCoElution: { type: "boolean" },
        hasEarlyElution: { type: "boolean" },
        warnings: {
          type: "array",
          items: { type: "string" },
        },
        reasoningLogs: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: [
        "t0",
        "plateCount",
        "peaks",
        "resolutions",
        "minResolution",
        "hasCoElution",
        "hasEarlyElution",
        "warnings",
        "reasoningLogs",
      ],
      additionalProperties: false,
    },
  },
} as const;
