import {
  Info,
  Ruler,
  Boxes,
  Sigma,
  Zap,
  Microscope,
  ShieldCheck,
  Tag,
} from "lucide-react";

export type FieldType = "text" | "number" | "boolean";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  unit?: string;
  required?: boolean;
  step?: number;
  placeholder?: string;
}

export interface FieldGroup {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  fields: FieldDef[];
}

/**
 * Single source of truth for the `Column` model's fields, grouped exactly like
 * the Prisma schema. Used to render the detail view and the create form.
 */
export const FIELD_GROUPS: FieldGroup[] = [
  {
    title: "Basic Information",
    icon: Info,
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "manufacturer", label: "Manufacturer", type: "text", required: true },
    ],
  },
  {
    title: "Physical Dimensions",
    icon: Ruler,
    fields: [
      { key: "particleSize", label: "Particle size", type: "number", unit: "µm", required: true, step: 0.1 },
      { key: "length", label: "Length", type: "number", unit: "mm", required: true, step: 1 },
      { key: "innerDiameter", label: "Inner diameter", type: "number", unit: "mm", required: true, step: 0.1 },
    ],
  },
  {
    title: "Packing Material",
    icon: Boxes,
    fields: [
      { key: "poreSize", label: "Pore size", type: "number", unit: "Å", step: 1 },
      { key: "carbonLoad", label: "Carbon load", type: "number", unit: "%", step: 0.1 },
      { key: "endcapped", label: "Endcapped", type: "boolean" },
    ],
  },
  {
    title: "Tanaka Parameters",
    icon: Sigma,
    fields: [
      { key: "kPB", label: "k(PB)", type: "number", required: true, step: 0.01 },
      { key: "alphaCH2", label: "α(CH₂)", type: "number", required: true, step: 0.01 },
      { key: "alphaTO", label: "α(T/O)", type: "number", required: true, step: 0.01 },
      { key: "alphaCP", label: "α(C/P)", type: "number", required: true, step: 0.01 },
      { key: "alphaBP", label: "α(B/P) pH 7.6", type: "number", required: true, step: 0.01 },
      { key: "alphaBP27", label: "α(B/P) pH 2.7", type: "number", step: 0.01 },
    ],
  },
  {
    title: "Ion Exchange Properties",
    icon: Zap,
    fields: [
      { key: "ionCapacity", label: "Ion capacity", type: "number", required: true, step: 0.01 },
      { key: "ionCapacity27", label: "Ion capacity pH 2.7", type: "number", step: 0.01 },
      { key: "ionCapacity76", label: "Ion capacity pH 7.6", type: "number", step: 0.01 },
    ],
  },
  {
    title: "Extended Characterization",
    icon: Microscope,
    fields: [
      { key: "surfaceCoverage", label: "Surface coverage", type: "number", unit: "µmol/m²", step: 0.1 },
      { key: "specificSurface", label: "Specific surface", type: "number", unit: "m²/g", step: 1 },
    ],
  },
  {
    title: "Stability",
    icon: ShieldCheck,
    fields: [
      { key: "pHMin", label: "pH min", type: "number", step: 0.1 },
      { key: "pHMax", label: "pH max", type: "number", step: 0.1 },
      { key: "maxTemperature", label: "Max temperature", type: "number", unit: "°C", step: 1 },
    ],
  },
  {
    title: "Classification",
    icon: Tag,
    fields: [
      { key: "usp", label: "USP designation", type: "text", placeholder: "e.g. L1" },
      { key: "phase", label: "Phase", type: "text", required: true, placeholder: "C18" },
    ],
  },
];

/** Common stationary phases offered as quick-pick options in the form. */
export const PHASE_OPTIONS = [
  "C18",
  "C8",
  "C4",
  "Phenyl",
  "Phenyl-Hexyl",
  "PFP",
  "Biphenyl",
  "HILIC",
  "Amino",
  "Cyano",
];
