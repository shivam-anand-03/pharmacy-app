import { llm } from "../core/lang-chain";
import { chromatogramZodSchema } from "./output-schmes";
import {
  getCalculateMethodPrompt,
  getPredictionFromCompositionPrompt,
} from "./prompts";

export async function calculateMethodChromatogram(
  column: {
    length: number;
    innerDiameter: number;
    particleSize: number;
    kPB: number;
    alphaCH2: number;
    alphaTO: number;
    alphaCP: number;
    alphaBP: number;
  },
  compounds: Array<{
    name: string;
    logP: number;
    tpsa: number;
    hBondDonors: number;
    hBondAcceptors: number;
    aromaticRings: number;
    ringCount: number;
    molecularWeight?: number;
    observedRT?: number;
  }>,
  method: {
    elutionMode: "isocratic" | "gradient";
    organicPercent?: number | null;
    gradientStart?: number | null;
    gradientEnd?: number | null;
    gradientTime?: number | null;
    flowRate?: number | null;
    temperature: number | null;
    runTime: number | null;
    mobilePhaseA?: string | null;
    mobilePhaseB?: string | null;
    mobilePhaseC?: string | null;
    mobilePhaseD?: string | null;
    mobilePhasePercents?: {
      A?: number | null;
      B?: number | null;
      C?: number | null;
      D?: number | null;
    } | null;
    bufferText?: string | null;
  },
): Promise<{
  t0: number;
  plateCount: number;
  peaks: Array<{
    name: string;
    retentionTime: number;
    capacityFactor: number;
    peakWidth: number;
  }>;
  resolutions: Array<{
    compounds: string[];
    resolution: number;
  }>;
  minResolution: number;
  hasCoElution: boolean;
  hasEarlyElution: boolean;
  warnings: string[];
  reasoningLogs: string[];
}> {
  const systemPrompt = getCalculateMethodPrompt(column, compounds, method);

  const userPrompt = `COLUMN CONFIGURATION:
${JSON.stringify(column, null, 2)}

COMPOUNDS:
${JSON.stringify(compounds, null, 2)}

METHOD PARAMETERS:
${JSON.stringify(method, null, 2)}`;

  const structuredModel = llm.withStructuredOutput(chromatogramZodSchema, {
    name: "chromatogram_simulation",
  });

  // `withStructuredOutput` forces the Anthropic tool and returns the already
  // parsed + schema-validated object — no manual JSON parsing needed.
  const result = await structuredModel.invoke([
    ["system", systemPrompt],
    ["user", userPrompt],
  ]);

  return result;
}

export async function predictChromatogramForComposition(
  column: any,
  compounds: any,
  method: any,
  priorResult: any,
  composition: {
    A: number; // volume %
    B: number;
    C: number;
    D: number;
  },
  observedRetentionTimes?: {
    compoundName: string;
    retentionTime: number;
  }[],
): Promise<{
  t0: number;
  plateCount: number;
  peaks: Array<{
    name: string;
    retentionTime: number;
    capacityFactor: number;
    peakWidth: number;
  }>;
  resolutions: Array<{
    compounds: string[];
    resolution: number;
  }>;
  minResolution: number;
  hasCoElution: boolean;
  hasEarlyElution: boolean;
  warnings: string[];
  reasoningLogs: string[];
}> {
  const systemPrompt = getPredictionFromCompositionPrompt(
    column,
    compounds,
    method,
    composition,
    priorResult,
    observedRetentionTimes,
  );

  const userPrompt = `Return the predicted chromatogram for the given composition.`;

  const structuredModel = llm.withStructuredOutput(chromatogramZodSchema, {
    name: "chromatogram_simulation_for_composition",
  });

  const result = await structuredModel.invoke([
    ["system", systemPrompt],
    ["user", userPrompt],
  ]);

  return result;
}
