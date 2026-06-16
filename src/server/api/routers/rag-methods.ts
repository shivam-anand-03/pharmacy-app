import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { askRag, llm } from "@/server/core/lang-chain";
import { systemPrompt } from "@/server/utils/prompts";
import {
  safeNumber,
  safeNumberNullable,
  safeNumberRequired,
  safePositiveNumber,
} from "@/server/utils/safe-number";
import { getCache, setCache } from "@/server/core/redis";
import {
  calculateMethodChromatogram,
  predictChromatogramForComposition,
} from "@/server/utils/calculate-method";
import { generateCalculationKey } from "@/server/utils/extract-time";

export const ragMethodRouter = createTRPCRouter({
  // SEARCH AND EXTRACT DATA FROM RAG
  searchAndExtract: publicProcedure
    .input(
      z.object({
        query: z.string().min(2).max(100),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      console.log(input);
      const { query } = input;

      if (!query || query.trim().length < 2) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Query must be at least 2 characters long",
        });
      }

      try {
        const cachedResult = await getCache(`rag:${query}`);
        if (cachedResult) {
          return {
            success: true,
            productName: query,
            response: cachedResult,
            cached: true,
          };
        }

        const product = await ctx.db.product.findFirst({
          where: {
            productName: query,
          },
        });

        if (product) {
          return {
            success: true,
            productName: query,
            response: product.props,
            cached: true,
          };
        }
        const response = await askRag(query, systemPrompt);

        await ctx.db.product.create({
          data: {
            productName: query,
            props: JSON.stringify(response),
          },
        });

        await setCache(`rag:${query}`, response);

        return {
          success: true,
          productName: query,
          response,
        };
      } catch (error) {
        console.error("Error in searchAndExtract:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to search and extract data",
        });
      }
    }),

  predictRts: publicProcedure
    .input(
      z.object({
        columnId: z.string(),
        customDimensions: z
          .object({
            length: safePositiveNumber,
            innerDiameter: safePositiveNumber,
            particleSize: safePositiveNumber,
          })
          .optional(),
        compounds: z
          .array(
            z
              .object({
                name: z.string(),
                logP: safeNumberRequired,
                tpsa: safeNumberRequired,
                hBondDonors: safeNumberRequired,
                hBondAcceptors: safeNumberRequired,
                aromaticRings: safeNumberRequired,
                ringCount: safeNumberRequired,
                molecularWeight: safeNumber,
                observedRT: safeNumber,
              })
              .passthrough(),
          )
          .min(1),
        method: z.object({
          elutionMode: z.enum(["isocratic", "gradient"]),
          organicPercent: safeNumberNullable,
          gradientStart: safeNumberNullable,
          gradientEnd: safeNumberNullable,
          gradientTime: safeNumberNullable,
          flowRate: safeNumberNullable,
          temperature: safeNumberNullable,
          runTime: safeNumberNullable,
          mobilePhaseA: z.string().nullable().optional(),
          mobilePhaseB: z.string().nullable().optional(),
          mobilePhaseC: z.string().nullable().optional(),
          mobilePhaseD: z.string().nullable().optional(),
          mobilePhasePercents: z
            .object({
              A: safeNumberNullable,
              B: safeNumberNullable,
              C: safeNumberNullable,
              D: safeNumberNullable,
            })
            .nullable()
            .optional(),
          bufferText: z.string().nullable().optional(),
        }),
        optimizationNotes: z.array(z.string()).optional(),
        disableAutoOptimize: z.boolean().optional(),
        forceRegenerate: z.boolean().optional(),
        disableDriftCorrection: z.boolean().optional(),
        globalCalibrationMode: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const col = await ctx.db.column.findUnique({
        where: { id: input.columnId },
      });

      if (!col) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Selected column was not found in the column database.",
        });
      }

      // Apply user overrides to column parameters
      const columnParams = {
        ...col,
        length: input.customDimensions?.length ?? col.length,
        innerDiameter:
          input.customDimensions?.innerDiameter ?? col.innerDiameter,
        particleSize: input.customDimensions?.particleSize ?? col.particleSize,
      };

      const isValidNumber = (
        value: number | null | undefined,
      ): value is number => {
        return value !== null && value !== undefined && !Number.isNaN(value);
      };

      const getNumber = (
        value: number | null | undefined,
        defaultValue: number,
      ): number => {
        return isValidNumber(value) ? value : defaultValue;
      };

      const getPositiveNumber = (
        value: number | null | undefined,
        defaultValue: number,
      ): number => {
        return isValidNumber(value) && value > 0 ? value : defaultValue;
      };
      const isGradient = input.method.elutionMode === "gradient";

      // Override method parameters with user input or defaults
      const resolvedMethod = {
        elutionMode: input.method.elutionMode,

        organicPercent: isGradient
          ? null
          : getNumber(input.method.organicPercent, 50),

        gradientStart: isGradient
          ? getNumber(input.method.gradientStart, 10)
          : null,

        gradientEnd: isGradient
          ? getNumber(input.method.gradientEnd, 80)
          : null,

        gradientTime: isGradient
          ? getNumber(input.method.gradientTime, 15)
          : null,

        flowRate: getPositiveNumber(input.method.flowRate, 1.0),
        temperature: getPositiveNumber(input.method.temperature, 30.0),
        runTime: getPositiveNumber(input.method.runTime, 20.0),

        mobilePhaseA: input.method.mobilePhaseA ?? "Water",
        mobilePhaseB: input.method.mobilePhaseB ?? "Acetonitrile",
        mobilePhaseC: input.method.mobilePhaseC ?? "",
        mobilePhaseD: input.method.mobilePhaseD ?? "",

        mobilePhasePercents: input.method.mobilePhasePercents ?? null,
        bufferText: input.method.bufferText ?? null,
      };

      const compoundsForSimulation = input.compounds;

      const originalResult = await calculateMethodChromatogram(
        columnParams,
        compoundsForSimulation,
        resolvedMethod,
      );

      const calculationKey = generateCalculationKey(
        columnParams,
        compoundsForSimulation,
        resolvedMethod,
      );

      // cache format for redis
      const cacheFormat = {
        column: columnParams,
        compounds: compoundsForSimulation,
        method: resolvedMethod,
        result: originalResult,
      };

      await setCache(`chromatogram:${calculationKey}`, cacheFormat);

      await ctx.db.chromatogram.upsert({
        where: {
          threadKey: calculationKey,
        },
        create: {
          threadKey: calculationKey,
          columnId: col.id,
          methodJson: JSON.stringify(resolvedMethod),
          compoundsJson: JSON.stringify(compoundsForSimulation),
          resultJson: JSON.stringify(originalResult),
          columnJson: JSON.stringify(columnParams),
        },
        update: {},
      });

      // `threadKey` is the anchor the UI passes back to `predicRtFromComposition`
      // so the user can tweak the A/B/C/D ratio without re-running the full sim.
      return { ...originalResult, threadKey: calculationKey };
    }),

  predicRtFromComposition: publicProcedure
    .input(
      z
        .object({
          threadId: z.string().min(1),

          compositionA: z.number().min(0).max(100),
          compositionB: z.number().min(0).max(100),
          compositionC: z.number().min(0).max(100),
          compositionD: z.number().min(0).max(100),

          observedRetentionTimes: z
            .array(
              z.object({
                compoundName: z.string().min(1),
                retentionTime: z.number().positive(),
              }),
            )
            .optional(),
        })
        .superRefine((data, ctx) => {
          const total =
            data.compositionA +
            data.compositionB +
            data.compositionC +
            data.compositionD;

          if (Math.abs(total - 100) > 0.5) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["compositionA"],
              message: `Mobile phase compositions must sum to 100% (current total: ${total.toFixed(2)}%)`,
            });
          }
        }),
    )
    .mutation(async ({ ctx, input }) => {
      const {
        threadId,
        compositionA,
        compositionB,
        compositionC,
        compositionD,
        observedRetentionTimes,
      } = input;
      const cacheKey = `chromatogram:${threadId}`;

      // The original simulation context: the column, the analytes, the resolved
      // method, and the baseline chromatogram. Prefer the Redis cache (stored as
      // parsed objects); fall back to the persisted row (stored as JSON strings).
      let columnParams: unknown;
      let compoundsForSimulation: unknown;
      let resolvedMethod: unknown;
      let priorResult: unknown;

      const cached = await getCache<{
        column: unknown;
        compounds: unknown;
        method: unknown;
        result: unknown;
      }>(cacheKey);

      if (cached) {
        columnParams = cached.column;
        compoundsForSimulation = cached.compounds;
        resolvedMethod = cached.method;
        priorResult = cached.result;
      } else {
        const dbEntry = await ctx.db.chromatogram.findUnique({
          where: { threadKey: threadId },
          select: {
            columnJson: true,
            compoundsJson: true,
            methodJson: true,
            resultJson: true,
          },
        });

        if (!dbEntry) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "No chromatogram data found for the provided thread ID.",
          });
        }

        const parseJson = (value: unknown): unknown =>
          typeof value === "string" ? JSON.parse(value) : value;

        columnParams = parseJson(dbEntry.columnJson);
        compoundsForSimulation = parseJson(dbEntry.compoundsJson);
        resolvedMethod = parseJson(dbEntry.methodJson);
        priorResult = parseJson(dbEntry.resultJson);
      }

      const response = await predictChromatogramForComposition(
        columnParams,
        compoundsForSimulation,
        resolvedMethod,
        priorResult,
        {
          A: compositionA,
          B: compositionB,
          C: compositionC,
          D: compositionD,
        },
        observedRetentionTimes
      );

      console.log("Predicted chromatogram response:", response);

      return {
        ...response,
        reasoningLogs: response.reasoningLogs ?? [],
        threadKey: threadId,
      };
    }),
});
