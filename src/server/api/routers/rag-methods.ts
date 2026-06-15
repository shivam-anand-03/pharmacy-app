import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { askRag } from "@/server/core/lang-chain";
import { systemPrompt } from "@/server/utils/prompts";

export const ragMethodRouter = createTRPCRouter({
  searchAndExtract: publicProcedure
    .input(
      z.object({
        query: z.string().min(2).max(100),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      console.log(input)
      const { query } = input;

      if (!query || query.trim().length < 2) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Query must be at least 2 characters long",
        });
      }

      try {
        const response = await askRag(query, systemPrompt);

        return {
          success: true,
          query,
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
});
