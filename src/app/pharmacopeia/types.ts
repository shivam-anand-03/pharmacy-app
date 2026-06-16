/**
 * Shape of the data returned by `ragMethods.searchAndExtract`.
 *
 * The tRPC procedure returns the LLM-parsed JSON as `any` (it comes out of a
 * `JsonOutputParser`), so we describe the contract here and cast at the call
 * site. These types mirror the monograph extraction schema in
 * `src/server/utils/prompts.ts`.
 */

export interface ProcedureStep {
  category: string;
  label: string;
  description: string;
  extractedValues?: Record<string, unknown>;
}

export interface IdentificationTest {
  test: string;
  procedure: string;
}

export interface PhaseOrder {
  phaseA_position: number | null;
  phaseB_position: number | null;
  phaseC_position: number | null;
  phaseD_position: number | null;
  description: string;
}

export interface SolubilityNumeric {
  value: number;
  unit: string;
  description: string;
}

export interface SolubilityQualitative {
  value: string;
  description: string;
}

export interface Stability {
  acidStable: boolean;
  baseStable: boolean;
  lightSensitive: boolean;
  oxidationSensitive: boolean;
  notes: string;
}

export interface MolecularData {
  name: string;
  molecularFormula: string;
  molecularWeight: number;
  smiles?: string;
  molFile?: string;
  sdfFile?: string;
  logP: number;
  logD?: number;
  pKa?: number;
  waterSolubility?: SolubilityNumeric;
  acnSolubility?: SolubilityQualitative;
  methanolSolubility?: SolubilityQualitative;
  tpsa: number;
  hBondDonors: number;
  hBondAcceptors: number;
  aromaticRings: number;
  ringCount: number;
  halogenCount?: number;
  rotatableBonds: number;
  formalCharge?: number;
  netChargeAtMethodPH?: number;
  functionalGroups: string[];
  uvLambdaMax?: number[];
  stability?: Stability;
}

export interface Impurity {
  name: string;
  molecularFormula: string;
  molecularWeight: number;
  smiles?: string;
  casNumber?: string;
  acceptanceCriteria: string;
  relativeRetentionTime: number | null;
  description: string;
  logP: number | null;
  pKa: number | null;
  tpsa: number | null;
  hBondDonors: number | null;
  hBondAcceptors: number | null;
  aromaticRings: number | null;
  rotatableBonds: number | null;
  functionalGroups: string[];
}

export type ElutionMode = "isocratic" | "gradient";

export interface HplcMethod {
  columnName: string;
  phase: string;
  length: number;
  innerDiameter: number;
  particleSize: number;
  mobilePhaseA: string;
  mobilePhaseB: string;
  mobilePhaseC?: string;
  mobilePhaseD?: string;
  diluent: string;
  elutionMode: ElutionMode;
  organicPercent: number;
  gradientStart: number | null;
  gradientEnd: number | null;
  gradientTime: number | null;
  flowRate: number;
  temperature: number;
  detectionWavelength: number;
  runTime: number;
  samplePrep: string;
  standardPrep: string;
}

export interface ProductData {
  productName: string;
  apiName: string;
  saltForm: string;
  dosageForm: string;
  casNumber: string;
  definition: string;
  identificationTests: IdentificationTest[];
  assayDetailedProcedure: string;
  dissolutionDetailedProcedure: string;
  impurityDetailedProcedure: string;
  assayProcedureSteps: ProcedureStep[];
  impurityProcedureSteps: ProcedureStep[];
  referenceStandards: string[];
  phaseOrderMetadata?: { assay: PhaseOrder; impurity: PhaseOrder };
  molecularData: MolecularData;
  impurities: Impurity[];
  assayMethod: HplcMethod;
  impurityMethod: HplcMethod;
  isAIGenerated?: boolean;
  generationNote?: string;
}

export interface SearchSource {
  id: string;
  score: number;
  text: string;
  source: string;
}

export interface SearchResult {
  success: boolean;
  query: string;
  response: {
    data: ProductData;
    sources: SearchSource[];
  };
}
