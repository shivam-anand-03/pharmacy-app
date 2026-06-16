import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../trpc";

/** Validation for creating a column — mirrors the Prisma `Column` model. */
export const columnCreateInput = z.object({
  // Basic Information
  name: z.string().trim().min(1, "Name is required").max(200),
  manufacturer: z.string().trim().min(1, "Manufacturer is required").max(200),

  // Physical Dimensions
  particleSize: z.number().positive(),
  length: z.number().positive(),
  innerDiameter: z.number().positive(),

  // Packing Material
  poreSize: z.number().positive().nullish(),
  carbonLoad: z.number().nonnegative().nullish(),
  endcapped: z.boolean().nullish(),

  // Tanaka Parameters
  kPB: z.number(),
  alphaCH2: z.number(),
  alphaTO: z.number(),
  alphaCP: z.number(),
  alphaBP: z.number(),
  alphaBP27: z.number().nullish(),

  // Ion Exchange Properties
  ionCapacity: z.number(),
  ionCapacity27: z.number().nullish(),
  ionCapacity76: z.number().nullish(),

  // Extended Characterization
  surfaceCoverage: z.number().nullish(),
  specificSurface: z.number().nullish(),

  // Stability
  pHMin: z.number().nullish(),
  pHMax: z.number().nullish(),
  maxTemperature: z.number().nullish(),

  // Classification
  usp: z.string().trim().max(50).nullish(),
  phase: z.string().trim().min(1).max(50).default("C18"),
});

export type ColumnCreateInput = z.infer<typeof columnCreateInput>;

export const columnRouter = createTRPCRouter({
  /** Return every active column, alphabetised. Filtering happens client-side. */
  list: publicProcedure.query(({ ctx }) => {
    return ctx.db.column.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
  }),

  /** Create a new column. Names are unique. */
  create: publicProcedure
    .input(columnCreateInput)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.column.findUnique({
        where: { name: input.name },
      });
      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `A column named "${input.name}" already exists.`,
        });
      }
      return ctx.db.column.create({ data: input });
    }),

  /** Soft-delete a column by marking it inactive. */
  remove: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ ctx, input }) => {
      return ctx.db.column.update({
        where: { id: input.id },
        data: { isActive: false },
      });
    }),
});
