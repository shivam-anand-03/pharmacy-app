"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Droplets,
  FlaskConical,
  Loader2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { api } from "@/trpc/react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Chromatogram from "./chromatogram";
import type {
  HplcMethod,
  Impurity,
  MolecularData,
  ProcedureStep,
  ProductData,
} from "../types";
import { useChromatogramStore } from "@/store/chromato-gram-store";
import type { ChromatogramResult } from "@/server/utils/output-schmes";

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** null/NaN → 0 (descriptors the retention model requires). */
const n = (v: number | null | undefined): number =>
  v == null || Number.isNaN(v) ? 0 : v;

/** Stringify a numeric field for a controlled <Input>. */
const s = (v: number | null | undefined): string =>
  v == null || Number.isNaN(v) ? "" : String(v);

/** Trimmed-empty → null, otherwise parsed (invalid → null). */
const numOrNull = (v: string): number | null => {
  const t = v.trim();
  if (!t) return null;
  const parsed = Number.parseFloat(t);
  return Number.isNaN(parsed) ? null : parsed;
};

type SimCompound = {
  name: string;
  logP: number;
  tpsa: number;
  hBondDonors: number;
  hBondAcceptors: number;
  aromaticRings: number;
  ringCount: number;
  molecularWeight?: number;
  pKa?: number | null;
  smiles?: string;
  rotatableBonds?: number;
  functionalGroups?: string[];
  relativeRetentionTime?: number | null;
};

const apiToCompound = (m: MolecularData): SimCompound => ({
  name: m.name,
  logP: n(m.logP),
  tpsa: n(m.tpsa),
  hBondDonors: n(m.hBondDonors),
  hBondAcceptors: n(m.hBondAcceptors),
  aromaticRings: n(m.aromaticRings),
  ringCount: n(m.ringCount),
  molecularWeight: m.molecularWeight,
  pKa: m.pKa ?? null,
  smiles: m.smiles,
  rotatableBonds: m.rotatableBonds,
  functionalGroups: m.functionalGroups,
});

const impurityToCompound = (i: Impurity): SimCompound => ({
  name: i.name,
  logP: n(i.logP),
  tpsa: n(i.tpsa),
  hBondDonors: n(i.hBondDonors),
  hBondAcceptors: n(i.hBondAcceptors),
  aromaticRings: n(i.aromaticRings),
  ringCount: 0,
  molecularWeight: i.molecularWeight,
  pKa: i.pKa,
  smiles: i.smiles,
  rotatableBonds: i.rotatableBonds ?? undefined,
  functionalGroups: i.functionalGroups,
  relativeRetentionTime: i.relativeRetentionTime,
});

interface MethodDraft {
  elutionMode: "isocratic" | "gradient";
  organicPercent: string;
  gradientStart: string;
  gradientEnd: string;
  gradientTime: string;
  flowRate: string;
  temperature: string;
  runTime: string;
  mobilePhaseA: string;
  mobilePhaseB: string;
  mobilePhaseC: string;
  mobilePhaseD: string;
  pctA: string;
  pctB: string;
  pctC: string;
  pctD: string;
  bufferText: string;
}

interface Composition {
  pctA: string;
  pctB: string;
  pctC: string;
  pctD: string;
}

const EMPTY_COMPOSITION: Composition = {
  pctA: "",
  pctB: "",
  pctC: "",
  pctD: "",
};

/** Chromatogram result as returned by both prediction endpoints (+ its thread). */
type SimResult = ChromatogramResult & { threadKey: string };

/** Pull every number out of a ratio string like "25:25:50" or "70:30 (v/v)". */
const parseRatioNums = (raw: unknown): number[] => {
  if (typeof raw !== "string") return [];
  const matches = raw.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map(Number).filter((x) => Number.isFinite(x));
};

const fmtPct = (v: number): string =>
  Number.isFinite(v) ? String(Math.round(v * 10) / 10) : "";

/**
 * Resolve the A/B/C/D mobile-phase composition from whatever the monograph gave
 * us: first an explicit `mobilePhaseRatio` captured during extraction, then the
 * organic fraction (A = aqueous, B = organic by convention).
 */
const deriveComposition = (
  method: HplcMethod,
  steps: ProcedureStep[],
): Composition => {
  let nums: number[] = [];
  for (const step of steps) {
    const found = parseRatioNums(step.extractedValues?.mobilePhaseRatio);
    if (found.length >= 2) {
      nums = found;
      break;
    }
  }

  if (nums.length >= 2) {
    const sum = nums.reduce((a, b) => a + b, 0);
    const pct = sum > 0 ? nums.map((x) => (x / sum) * 100) : nums;
    return {
      pctA: pct[0] != null ? fmtPct(pct[0]) : "",
      pctB: pct[1] != null ? fmtPct(pct[1]) : "",
      pctC: pct[2] != null ? fmtPct(pct[2]) : "",
      pctD: pct[3] != null ? fmtPct(pct[3]) : "",
    };
  }

  const organic =
    method.elutionMode === "gradient"
      ? method.gradientStart
      : method.organicPercent;
  if (
    organic != null &&
    Number.isFinite(organic) &&
    organic > 0 &&
    method.mobilePhaseB
  ) {
    return {
      ...EMPTY_COMPOSITION,
      pctA: fmtPct(100 - organic),
      pctB: fmtPct(organic),
    };
  }

  return EMPTY_COMPOSITION;
};

const toDraft = (m: HplcMethod, steps: ProcedureStep[]): MethodDraft => ({
  elutionMode: m.elutionMode,
  organicPercent: s(m.organicPercent),
  gradientStart: s(m.gradientStart),
  gradientEnd: s(m.gradientEnd),
  gradientTime: s(m.gradientTime),
  flowRate: s(m.flowRate),
  temperature: s(m.temperature),
  runTime: s(m.runTime),
  mobilePhaseA: m.mobilePhaseA ?? "",
  mobilePhaseB: m.mobilePhaseB ?? "",
  mobilePhaseC: m.mobilePhaseC ?? "",
  mobilePhaseD: m.mobilePhaseD ?? "",
  ...deriveComposition(m, steps),
  bufferText: "",
});

/* -------------------------------------------------------------------------- */
/*  Small presentational pieces                                               */
/* -------------------------------------------------------------------------- */

const SyncBadge = ({ modified }: { modified: boolean }) =>
  modified ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-400">
      <AlertTriangle size={11} /> MODIFIED
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-400">
      <CheckCircle2 size={11} /> MATCHED
    </span>
  );

const NumInput = ({
  value,
  onChange,
  suffix,
  className,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  className?: string;
  placeholder?: string;
}) => (
  <div className="flex items-center gap-1">
    <Input
      value={value}
      placeholder={placeholder}
      inputMode="decimal"
      onChange={(e) => onChange(e.target.value)}
      className={cn("h-8 px-2 text-sm", className)}
    />
    {suffix && (
      <span className="text-muted-foreground shrink-0 text-xs">{suffix}</span>
    )}
  </div>
);

const SelectivityRow = ({
  label,
  value,
}: {
  label: string;
  value: number | null | undefined;
}) => (
  <div className="border-border/60 flex items-center justify-between border-b py-2 last:border-b-0">
    <span className="text-primary/90 text-sm font-medium">{label}</span>
    <span className="font-mono text-sm font-semibold">
      {value == null || Number.isNaN(value) ? "—" : value.toFixed(2)}
    </span>
  </div>
);

/* -------------------------------------------------------------------------- */
/*  Main component                                                            */
/* -------------------------------------------------------------------------- */

const MethodsTab = ({ data }: { data: ProductData }) => {
  const columnsQuery = api.columns.list.useQuery();
  const columns = columnsQuery.data;
  const sim = api.ragMethods.predictRts.useMutation();
  const tune = api.ragMethods.predicRtFromComposition.useMutation();

  const [methodType, setMethodType] = useState<"assay" | "impurity">("assay");
  const baseMethod =
    methodType === "assay" ? data.assayMethod : data.impurityMethod;
  const baseSteps = useMemo<ProcedureStep[]>(
    () =>
      (methodType === "assay"
        ? data.assayProcedureSteps
        : data.impurityProcedureSteps) ?? [],
    [methodType, data],
  );

  // The composition the monograph implies — the read-only baseline shown in the
  // "Monograph Specification" column and the default for the editable inputs.
  const monoComposition = useMemo(
    () => deriveComposition(baseMethod, baseSteps),
    [baseMethod, baseSteps],
  );

  const [draft, setDraft] = useState<MethodDraft>(() =>
    toDraft(baseMethod, baseSteps),
  );
  const [columnId, setColumnId] = useState("");
  const [dims, setDims] = useState({
    length: "",
    innerDiameter: "",
    particleSize: "",
  });

  // The thread key returned by the last full simulation — the anchor the
  // composition-tuning re-evaluation runs against.
  const [threadKey, setThreadKey] = useState<string | null>(null);
  // The chromatogram currently displayed: a full simulation or a composition tweak.
  const [activeResult, setActiveResult] = useState<SimResult | null>(null);
  // Editable A/B/C/D mobile-phase ratio for quick re-evaluation.
  const [tuneComp, setTuneComp] = useState<Composition>(EMPTY_COMPOSITION);
  // Lab-measured retention times, keyed by compound name.
  // `observedRts` = what's currently typed in the inputs.
  // `savedRts`    = explicitly saved (temp); these are the anchors sent to the
  //                 API when a composition is evaluated.
  const [observedRts, setObservedRts] = useState<Record<string, string>>({});
  const [savedRts, setSavedRts] = useState<Record<string, string>>({});

  const selectedColumn = columns?.find((c) => c.id === columnId);

  // Analytes = API + its related impurities (shared across both methods).
  const compounds = useMemo<SimCompound[]>(() => {
    const apiCompound = apiToCompound(data.molecularData);
    const imps = (data.impurities ?? []).map(impurityToCompound);
    return [apiCompound, ...imps];
  }, [data]);

  // Reset the editable method whenever the target monograph method changes
  // (method-type toggle or a freshly searched product).
  useEffect(() => {
    setDraft(toDraft(baseMethod, baseSteps));
    sim.reset();
    tune.reset();
    setThreadKey(null);
    setActiveResult(null);
    setObservedRts({});
    setSavedRts({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseMethod]);

  // Default the column once the list loads.
  useEffect(() => {
    if (columns && columns.length > 0 && !columnId) {
      setColumnId(columns[0]!.id);
    }
  }, [columns, columnId]);

  // Reset dimension overrides to the selected column's native geometry.
  useEffect(() => {
    if (selectedColumn) {
      setDims({
        length: String(selectedColumn.length),
        innerDiameter: String(selectedColumn.innerDiameter),
        particleSize: String(selectedColumn.particleSize),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedColumn?.id]);

  const set = <K extends keyof MethodDraft>(key: K, value: MethodDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const isGradient = draft.elutionMode === "gradient";

  // Seed the composition tuner from whatever the user simulated: explicit
  // A/B/C/D %, else the organic fraction (B = organic), else a 50/50 split.
  const seedComposition = (): Composition => {
    const anyPct = [draft.pctA, draft.pctB, draft.pctC, draft.pctD].some(
      (p) => p.trim() !== "",
    );
    if (anyPct) {
      return {
        pctA: draft.pctA,
        pctB: draft.pctB,
        pctC: draft.pctC,
        pctD: draft.pctD,
      };
    }
    const organic = isGradient
      ? numOrNull(draft.gradientStart)
      : numOrNull(draft.organicPercent);
    if (organic != null && organic > 0 && organic <= 100) {
      return {
        ...EMPTY_COMPOSITION,
        pctA: fmtPct(100 - organic),
        pctB: fmtPct(organic),
      };
    }
    return { pctA: "50", pctB: "50", pctC: "", pctD: "" };
  };

  const runSimulation = () => {
    if (!columnId) return;
    const anyPct = [draft.pctA, draft.pctB, draft.pctC, draft.pctD].some(
      (p) => p.trim() !== "",
    );
    sim.mutate(
      {
        columnId,
        customDimensions: {
          length: Number.parseFloat(dims.length),
          innerDiameter: Number.parseFloat(dims.innerDiameter),
          particleSize: Number.parseFloat(dims.particleSize),
        },
        compounds,
        method: {
          elutionMode: draft.elutionMode,
          organicPercent: isGradient ? null : numOrNull(draft.organicPercent),
          gradientStart: isGradient ? numOrNull(draft.gradientStart) : null,
          gradientEnd: isGradient ? numOrNull(draft.gradientEnd) : null,
          gradientTime: isGradient ? numOrNull(draft.gradientTime) : null,
          flowRate: numOrNull(draft.flowRate),
          temperature: numOrNull(draft.temperature),
          runTime: numOrNull(draft.runTime),
          mobilePhaseA: draft.mobilePhaseA || null,
          mobilePhaseB: draft.mobilePhaseB || null,
          mobilePhaseC: draft.mobilePhaseC || null,
          mobilePhaseD: draft.mobilePhaseD || null,
          mobilePhasePercents: anyPct
            ? {
                A: numOrNull(draft.pctA),
                B: numOrNull(draft.pctB),
                C: numOrNull(draft.pctC),
                D: numOrNull(draft.pctD),
              }
            : null,
          bufferText: draft.bufferText || null,
        },
      },
      {
        onSuccess: (res) => {
          setThreadKey(res.threadKey);
          setActiveResult(res);
          setTuneComp(seedComposition());
          useChromatogramStore.getState().setCalculationId(res.threadKey);
        },
      },
    );
  };

  // Live composition totals for the tuning panel.
  const tuneNums = {
    A: numOrNull(tuneComp.pctA) ?? 0,
    B: numOrNull(tuneComp.pctB) ?? 0,
    C: numOrNull(tuneComp.pctC) ?? 0,
    D: numOrNull(tuneComp.pctD) ?? 0,
  };
  const tuneSum = tuneNums.A + tuneNums.B + tuneNums.C + tuneNums.D;
  const tuneSumOk = Math.abs(tuneSum - 100) <= 0.5;

  const setTune = (key: keyof Composition, value: string) =>
    setTuneComp((c) => ({ ...c, [key]: value }));

  /* ----------------------- Lab / observed retention times ----------------- */

  const setObservedRt = (name: string, value: string) =>
    setObservedRts((o) => ({ ...o, [name]: value }));

  // Commit the typed lab RTs to temp storage — no API call. They become the
  // calibration anchors used the next time a composition is evaluated.
  const saveObservedRts = () => setSavedRts(observedRts);

  const clearObservedRts = () => {
    setObservedRts({});
    setSavedRts({});
  };

  // Normalise a RT map to its sorted list of valid (name, value) pairs.
  const validRts = (m: Record<string, string>) =>
    Object.entries(m)
      .map(([compoundName, v]) => ({ compoundName, retentionTime: numOrNull(v) }))
      .filter(
        (o): o is { compoundName: string; retentionTime: number } =>
          o.retentionTime != null && o.retentionTime > 0,
      )
      .sort((a, b) => (a.compoundName < b.compoundName ? -1 : 1));

  // The saved lab RTs sent as calibration anchors when evaluating.
  const observedRtList = validRts(savedRts);
  // Valid RTs currently typed (drives the Save button's enabled state).
  const typedRtCount = validRts(observedRts).length;
  // True when the typed RTs differ from what's saved (unsaved changes).
  const hasUnsavedRts =
    JSON.stringify(validRts(observedRts)) !== JSON.stringify(observedRtList);

  // Re-evaluate retention against the cached thread for a new A/B/C/D ratio —
  // no full re-simulation; just re-predicts every RT, resolution and the graph.
  // Any saved lab RTs are sent along as calibration anchors at the new ratio.
  const runEvaluate = () => {
    if (!threadKey || !tuneSumOk) return;
    tune.mutate(
      {
        threadId: threadKey,
        compositionA: tuneNums.A,
        compositionB: tuneNums.B,
        compositionC: tuneNums.C,
        compositionD: tuneNums.D,
        observedRetentionTimes: observedRtList.length
          ? observedRtList
          : undefined,
      },
      { onSuccess: (res) => setActiveResult(res) },
    );
  };

  const result = activeResult;

  // Dimensions differ from the monograph column?
  const dimsModified =
    Number.parseFloat(dims.length) !== baseMethod.length ||
    Number.parseFloat(dims.innerDiameter) !== baseMethod.innerDiameter ||
    Number.parseFloat(dims.particleSize) !== baseMethod.particleSize;

  const columnModified =
    !!selectedColumn && selectedColumn.name !== baseMethod.columnName;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-4">
        {/* ---------------------------------------------------------------- */}
        {/*  Method Playground & Custom Builder                              */}
        {/* ---------------------------------------------------------------- */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">
                  Method Playground &amp; Custom Builder
                </CardTitle>
                <p className="text-muted-foreground mt-1 text-xs">
                  Fine-tune HPLC parameters, then run a column simulation to
                  predict retention.
                </p>
              </div>
              <Badge variant="outline" className="text-[11px]">
                Monograph Active Sync
              </Badge>
            </div>
            <p className="text-primary mt-2 text-xs font-semibold tracking-wide uppercase">
              {methodType} · {data.apiName || data.productName}
            </p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[22%]">Property</TableHead>
                    <TableHead className="w-[26%]">
                      Monograph Specification
                    </TableHead>
                    <TableHead>Active Solver / Simulated Value</TableHead>
                    <TableHead className="text-right">Sync</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Column */}
                  <TableRow>
                    <TableCell className="font-medium">Column</TableCell>
                    <TableCell className="text-muted-foreground">
                      {baseMethod.columnName || "—"}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={columnId}
                        onValueChange={(val) => setColumnId(val ?? "")}
                      >
                        <SelectTrigger className="w-full" size="sm">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          {!columns?.length ? (
                            <SelectItem value="none" disabled>
                              No columns available
                            </SelectItem>
                          ) : (
                            columns.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name} ({c.phase})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <SyncBadge modified={columnModified} />
                    </TableCell>
                  </TableRow>

                  {/* Phase / Dimensions */}
                  <TableRow>
                    <TableCell className="font-medium">
                      Phase / Dimensions
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {baseMethod.phase} · {baseMethod.length} ×{" "}
                      {baseMethod.innerDiameter} mm · {baseMethod.particleSize}{" "}
                      µm
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <NumInput
                          value={dims.length}
                          onChange={(v) =>
                            setDims((d) => ({ ...d, length: v }))
                          }
                          suffix="mm"
                          className="w-16"
                        />
                        <span className="text-muted-foreground">×</span>
                        <NumInput
                          value={dims.innerDiameter}
                          onChange={(v) =>
                            setDims((d) => ({ ...d, innerDiameter: v }))
                          }
                          suffix="mm"
                          className="w-16"
                        />
                        <NumInput
                          value={dims.particleSize}
                          onChange={(v) =>
                            setDims((d) => ({ ...d, particleSize: v }))
                          }
                          suffix="µm"
                          className="w-16"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <SyncBadge modified={dimsModified} />
                    </TableCell>
                  </TableRow>

                  {/* Elution mode */}
                  <TableRow>
                    <TableCell className="font-medium">Elution mode</TableCell>
                    <TableCell className="text-muted-foreground capitalize">
                      {baseMethod.elutionMode}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={draft.elutionMode}
                        onValueChange={(val) =>
                          set(
                            "elutionMode",
                            val as MethodDraft["elutionMode"],
                          )
                        }
                      >
                        <SelectTrigger className="w-40" size="sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="isocratic">
                            Isocratic
                          </SelectItem>
                          <SelectItem value="gradient">
                            Gradient
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <SyncBadge
                        modified={draft.elutionMode !== baseMethod.elutionMode}
                      />
                    </TableCell>
                  </TableRow>

                  {/* Organic % OR gradient */}
                  {isGradient ? (
                    <TableRow>
                      <TableCell className="font-medium">
                        Gradient %B (start → end / time)
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-xs">
                        {baseMethod.gradientStart ?? "—"}% →{" "}
                        {baseMethod.gradientEnd ?? "—"}% over{" "}
                        {baseMethod.gradientTime ?? "—"} min
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <NumInput
                            value={draft.gradientStart}
                            onChange={(v) => set("gradientStart", v)}
                            suffix="%"
                            className="w-14"
                          />
                          <span className="text-muted-foreground">→</span>
                          <NumInput
                            value={draft.gradientEnd}
                            onChange={(v) => set("gradientEnd", v)}
                            suffix="%"
                            className="w-14"
                          />
                          <NumInput
                            value={draft.gradientTime}
                            onChange={(v) => set("gradientTime", v)}
                            suffix="min"
                            className="w-14"
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <SyncBadge
                          modified={
                            numOrNull(draft.gradientStart) !==
                              baseMethod.gradientStart ||
                            numOrNull(draft.gradientEnd) !==
                              baseMethod.gradientEnd ||
                            numOrNull(draft.gradientTime) !==
                              baseMethod.gradientTime
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    <TableRow>
                      <TableCell className="font-medium">Organic %B</TableCell>
                      <TableCell className="text-muted-foreground">
                        {baseMethod.organicPercent
                          ? `${baseMethod.organicPercent}%`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <NumInput
                          value={draft.organicPercent}
                          onChange={(v) => set("organicPercent", v)}
                          suffix="%"
                          className="w-20"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <SyncBadge
                          modified={
                            numOrNull(draft.organicPercent) !==
                            baseMethod.organicPercent
                          }
                        />
                      </TableCell>
                    </TableRow>
                  )}

                  {/* Mobile phases */}
                  {(
                    [
                      ["Mobile phase A", "mobilePhaseA", "pctA"],
                      ["Mobile phase B", "mobilePhaseB", "pctB"],
                      ["Mobile phase C", "mobilePhaseC", "pctC"],
                      ["Mobile phase D", "mobilePhaseD", "pctD"],
                    ] as const
                  ).map(([label, nameKey, pctKey]) => {
                    const monoVal = baseMethod[nameKey] ?? "";
                    const monoPct = monoComposition[pctKey];
                    return (
                      <TableRow key={nameKey}>
                        <TableCell className="font-medium">{label}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {monoVal || "—"}
                          {monoPct && (
                            <span className="ml-1.5 font-mono text-xs">
                              · {monoPct}%
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Input
                              value={draft[nameKey]}
                              placeholder="Solvent"
                              onChange={(e) => set(nameKey, e.target.value)}
                              className="h-8 px-2 text-sm"
                            />
                            <NumInput
                              value={draft[pctKey]}
                              onChange={(v) => set(pctKey, v)}
                              suffix="%"
                              className="w-14"
                              placeholder="—"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <SyncBadge
                            modified={
                              draft[nameKey] !== monoVal ||
                              draft[pctKey] !== monoPct
                            }
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* Buffer / pH */}
                  <TableRow>
                    <TableCell className="font-medium">Buffer / pH</TableCell>
                    <TableCell className="text-muted-foreground">—</TableCell>
                    <TableCell>
                      <Input
                        value={draft.bufferText}
                        placeholder="e.g. 0.05 M phosphate, pH 3.0"
                        onChange={(e) => set("bufferText", e.target.value)}
                        className="h-8 px-2 text-sm"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <SyncBadge modified={draft.bufferText.trim() !== ""} />
                    </TableCell>
                  </TableRow>

                  {/* Flow / Temp / Run time */}
                  <TableRow>
                    <TableCell className="font-medium">
                      Flow / Temp / Run
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {baseMethod.flowRate} mL/min · {baseMethod.temperature} °C
                      · {baseMethod.runTime} min
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <NumInput
                          value={draft.flowRate}
                          onChange={(v) => set("flowRate", v)}
                          suffix="mL/min"
                          className="w-16"
                        />
                        <NumInput
                          value={draft.temperature}
                          onChange={(v) => set("temperature", v)}
                          suffix="°C"
                          className="w-14"
                        />
                        <NumInput
                          value={draft.runTime}
                          onChange={(v) => set("runTime", v)}
                          suffix="min"
                          className="w-14"
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <SyncBadge
                        modified={
                          numOrNull(draft.flowRate) !== baseMethod.flowRate ||
                          numOrNull(draft.temperature) !==
                            baseMethod.temperature ||
                          numOrNull(draft.runTime) !== baseMethod.runTime
                        }
                      />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* ---------------------------------------------------------------- */}
        {/*  Simulation engine + selectivity                                 */}
        {/* ---------------------------------------------------------------- */}
        <div className="space-y-6 ">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <SlidersHorizontal size={16} className="text-primary" />
                Method Simulation Engine
              </CardTitle>
              <p className="text-muted-foreground text-xs">
                Configure column &amp; dimensions, then predict retention.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-semibold">
                  Target Monograph Method
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["assay", "impurity"] as const).map((t) => (
                    <Button
                      key={t}
                      type="button"
                      size="sm"
                      variant={methodType === t ? "default" : "outline"}
                      onClick={() => setMethodType(t)}
                      className="capitalize"
                    >
                      {t} Method
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold">
                  Stationary Phase Column
                </p>
                <Select
                  value={columnId}
                  onValueChange={(val) => setColumnId(val ?? "")}
                  disabled={columnsQuery.isLoading}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={columnsQuery.isLoading ? "Loading columns…" : "Select column..."} />
                  </SelectTrigger>
                  <SelectContent>
                    {!columnsQuery.isLoading && !columns?.length && (
                      <SelectItem value="none" disabled>
                        No columns available
                      </SelectItem>
                    )}
                    {columns?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.phase})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-muted-foreground mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase">
                  <SlidersHorizontal size={12} /> Column Dimension Overrides
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["Length (mm)", "length"],
                      ["ID (mm)", "innerDiameter"],
                      ["Particle (µm)", "particleSize"],
                    ] as const
                  ).map(([label, key]) => (
                    <div key={key}>
                      <p className="text-muted-foreground mb-1 text-[10px]">
                        {label}
                      </p>
                      <Input
                        value={dims[key]}
                        inputMode="decimal"
                        onChange={(e) =>
                          setDims((d) => ({ ...d, [key]: e.target.value }))
                        }
                        className="h-9 px-2 text-center text-sm font-semibold"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Button
                type="button"
                className="w-full"
                disabled={!columnId || sim.isPending || compounds.length === 0}
                onClick={runSimulation}
              >
                {sim.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Simulating…
                  </>
                ) : (
                  <>
                    <Play size={16} /> Simulate Method &amp; Predict RT
                  </>
                )}
              </Button>

              {sim.isError && (
                <p className="text-destructive flex items-start gap-1.5 text-xs">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  {sim.error.message}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database size={16} className="text-primary" />
                Stationary Phase Selectivity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedColumn ? (
                <div>
                  <SelectivityRow
                    label="Hydrophobic Retention (k_PB)"
                    value={selectedColumn.kPB}
                  />
                  <SelectivityRow
                    label="Methylene Selectivity (α_CH2)"
                    value={selectedColumn.alphaCH2}
                  />
                  <SelectivityRow
                    label="Shape Selectivity (α_T/O)"
                    value={selectedColumn.alphaTO}
                  />
                  <SelectivityRow
                    label="Chelating Activity (α_C/P)"
                    value={selectedColumn.alphaCP}
                  />
                  <SelectivityRow
                    label="H-Bonding Capacity (α_B/P)"
                    value={selectedColumn.alphaBP}
                  />
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Select a column to view its Tanaka selectivity profile.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/*  Lab retention times — calibrate via predicRtFromComposition        */}
      {/* ------------------------------------------------------------------ */}
      {threadKey && result && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FlaskConical size={16} className="text-primary" />
                  Lab Retention Times &amp; Calibration
                </CardTitle>
                <p className="text-muted-foreground mt-1 text-xs">
                  Enter the retention times you measured in the lab and{" "}
                  <strong>Save</strong> them. They&apos;re kept as calibration
                  anchors and sent automatically when you change a composition
                  and click <strong>Evaluate</strong> below — the returned RTs
                  then update the graph, this table and the results.
                </p>
              </div>
              {hasUnsavedRts ? (
                <Badge
                  variant="outline"
                  className="border-amber-300 text-[11px] text-amber-700 dark:border-amber-500/40 dark:text-amber-400"
                >
                  Unsaved changes
                </Badge>
              ) : (
                observedRtList.length > 0 && (
                  <Badge
                    variant="outline"
                    className="border-emerald-300 text-[11px] text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-400"
                  >
                    {observedRtList.length} saved
                  </Badge>
                )
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Compound</TableHead>
                    <TableHead>Observed RT (lab)</TableHead>
                    <TableHead>Predicted RT (model)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...result.peaks]
                    .sort((a, b) => a.retentionTime - b.retentionTime)
                    .map((p) => {
                      const obs = numOrNull(observedRts[p.name] ?? "");
                      const delta = obs != null ? p.retentionTime - obs : null;
                      return (
                        <TableRow key={p.name}>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell>
                            <NumInput
                              value={observedRts[p.name] ?? ""}
                              onChange={(v) => setObservedRt(p.name, v)}
                              suffix="min"
                              placeholder={p.retentionTime.toFixed(2)}
                              className="w-24"
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm">
                                {p.retentionTime.toFixed(2)} min
                              </span>
                              {delta != null && (
                                <span
                                  className={cn(
                                    "rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                                    Math.abs(delta) <= 0.1
                                      ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-400"
                                      : "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-400",
                                  )}
                                >
                                  Δ {delta >= 0 ? "+" : ""}
                                  {delta.toFixed(2)}
                                </span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={saveObservedRts}
                disabled={typedRtCount === 0 || !hasUnsavedRts}
              >
                <CheckCircle2 size={16} /> Save Lab RTs
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={clearObservedRts}
                disabled={typedRtCount === 0 && observedRtList.length === 0}
              >
                <RotateCcw size={15} /> Clear
              </Button>
              {observedRtList.length > 0 && !hasUnsavedRts && (
                <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                  <CheckCircle2 size={13} className="text-emerald-600" />
                  {observedRtList.length} lab RT
                  {observedRtList.length > 1 ? "s" : ""} saved — used on the next
                  Evaluate.
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ------------------------------------------------------------------ */}
      {/*  Mobile-phase composition tuning (re-evaluate without re-simulating) */}
      {/* ------------------------------------------------------------------ */}
      {threadKey && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Droplets size={16} className="text-primary" />
                  Mobile Phase Composition Tuning
                </CardTitle>
                <p className="text-muted-foreground mt-1 text-xs">
                  Adjust the A/B/C/D solvent ratio (e.g. % acetonitrile), then
                  re-evaluate to update every retention time, the resolutions
                  and the chromatogram — no full re-simulation required.
                  {observedRtList.length > 0 && (
                    <>
                      {" "}
                      <span className="text-primary font-medium">
                        {observedRtList.length} saved lab RT
                        {observedRtList.length > 1 ? "s" : ""}
                      </span>{" "}
                      will be sent as calibration anchors.
                    </>
                  )}
                </p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "font-mono text-[11px]",
                  tuneSumOk
                    ? "border-emerald-300 text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-400"
                    : "border-destructive/40 text-destructive",
                )}
              >
                Σ {fmtPct(tuneSum)}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  ["A", "pctA", "mobilePhaseA"],
                  ["B", "pctB", "mobilePhaseB"],
                  ["C", "pctC", "mobilePhaseC"],
                  ["D", "pctD", "mobilePhaseD"],
                ] as const
              ).map(([label, pctKey, nameKey]) => (
                <div key={pctKey}>
                  <p className="text-muted-foreground mb-1 flex items-center gap-1 text-[11px] font-semibold">
                    <span className="text-primary">{label}</span>
                    <span className="truncate">{draft[nameKey] || "—"}</span>
                  </p>
                  <NumInput
                    value={tuneComp[pctKey]}
                    onChange={(v) => setTune(pctKey, v)}
                    suffix="%"
                    placeholder="0"
                  />
                </div>
              ))}
            </div>

            {!tuneSumOk && (
              <p className="text-destructive flex items-center gap-1.5 text-xs">
                <AlertTriangle size={14} className="shrink-0" />
                Compositions must sum to 100% (currently {fmtPct(tuneSum)}%).
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={runEvaluate}
                disabled={!tuneSumOk || tune.isPending}
              >
                {tune.isPending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Evaluating…
                  </>
                ) : (
                  <>
                    <Play size={16} /> Evaluate Composition
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTuneComp(seedComposition())}
                disabled={tune.isPending}
              >
                <RotateCcw size={15} /> Reset
              </Button>
            </div>

            {tune.isError && (
              <p className="text-destructive flex items-start gap-1.5 text-xs">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                {tune.error.message}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* ------------------------------------------------------------------ */}
      {/*  Simulated chromatogram + results                                  */}
      {/* ------------------------------------------------------------------ */}
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp size={16} className="text-primary" />
              Simulated HPLC Chromatogram
            </CardTitle>
            <p className="text-muted-foreground text-xs">
              Peak elution profile mapping based on partition kinetics and
              column selectivity.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <Chromatogram
              peaks={result.peaks}
              t0={result.t0}
              runTime={numOrNull(draft.runTime) ?? 0}
            />

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Compound Name</TableHead>
                    <TableHead>Retention Time (t_R)</TableHead>
                    <TableHead>Capacity Factor (k′)</TableHead>
                    <TableHead>Peak Width (w_b)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...result.peaks]
                    .sort((a, b) => a.retentionTime - b.retentionTime)
                    .map((p, i) => (
                      <TableRow key={`${p.name}-${i}`}>
                        <TableCell className="font-semibold">
                          {p.name}
                        </TableCell>
                        <TableCell className="font-mono">
                          {p.retentionTime.toFixed(2)} min
                        </TableCell>
                        <TableCell className="font-mono">
                          {p.capacityFactor.toFixed(2)}
                        </TableCell>
                        <TableCell className="font-mono">
                          {p.peakWidth.toFixed(2)} min
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>

            {result.resolutions.length > 0 && (
              <div className="bg-muted/30 rounded-lg border p-4">
                <p className="mb-3 text-sm font-semibold">
                  Critical Peak Resolution{" "}
                  <span className="text-muted-foreground font-normal">
                    (Pharmacopeial guideline &gt; 1.5)
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.resolutions.map((r, i) => {
                    const ok = r.resolution >= 1.5;
                    return (
                      <div
                        key={i}
                        className="bg-card flex items-center gap-2 rounded-md border px-3 py-2"
                      >
                        <span className="text-muted-foreground max-w-45 truncate text-xs">
                          {r.compounds.join(" / ")}
                        </span>
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 font-mono text-xs font-semibold",
                            ok
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-400"
                              : "border-destructive/40 bg-destructive/10 text-destructive",
                          )}
                        >
                          Rs: {r.resolution.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {result.warnings.length > 0 && (
              <div className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-800 dark:text-amber-300">
                  <AlertTriangle size={14} /> Method warnings
                </p>
                <ul className="list-disc space-y-0.5 pl-5 text-xs text-amber-800/90 dark:text-amber-300/90">
                  {result.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.reasoningLogs.length > 0 && (
              <details className="rounded-lg border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  Reasoning &amp; calculation log ({result.reasoningLogs.length}{" "}
                  steps)
                </summary>
                <ol className="text-muted-foreground mt-2 list-decimal space-y-1 pl-5 text-xs">
                  {result.reasoningLogs.map((log, i) => (
                    <li key={i} className="whitespace-pre-wrap">
                      {log}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </CardContent>
        </Card>
      )}

      {!result && !sim.isPending && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="bg-primary/10 flex h-12 w-12 items-center justify-center rounded-xl">
              <FlaskConical size={22} className="text-primary" />
            </div>
            <p className="text-sm font-semibold">No simulation yet</p>
            <p className="text-muted-foreground max-w-md text-xs">
              Pick a column, adjust dimensions &amp; method parameters above,
              then run the simulation to predict retention times and view the
              chromatogram.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MethodsTab;
