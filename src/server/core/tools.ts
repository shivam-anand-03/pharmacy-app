import { tool } from "@langchain/core/tools";

const checkIsOrganicSolvent = tool(
  (solvent: string) => {
    const organicSolvents = ["acetonitrile", "methanol", "ethanol"];
    return organicSolvents.includes(solvent.toLowerCase());
  },
  {
    name: "checkIsOrganicSolvent",
    description: "Check if a solvent is organic",
    schema: {
      type: "object",
      properties: {
        solvent: {
          type: "string",
          description: "The solvent to check",
        },
      },
      required: ["solvent"],
    },
  },
);
