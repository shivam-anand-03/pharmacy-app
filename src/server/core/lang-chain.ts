import { env } from "@/env";
import { ChatAnthropic } from "@langchain/anthropic";
import { OpenAIEmbeddings } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { JsonOutputParser } from "@langchain/core/output_parsers";
import { queryEmbeddings } from "./vector-db";
import { getAIGenerationPrompt } from "../utils/prompts";

type RetrievedContext = {
  context: string;
  matches: {
    id: string;
    score?: number;
    text: string;
    source?: string;
  }[];
};

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
  apiKey: env.OPENAI_API_KEY,
  openAIApiKey: env.OPENAI_API_KEY,
});


export const llm = new ChatAnthropic({
  model: "claude-sonnet-4-6",
  temperature: 0.7,
  apiKey: env.ANTHROPIC_API_KEY!,
});

const parser = new JsonOutputParser();

const retrieveContextFromQuery = async (
  query: string,
  topK = 10,
): Promise<RetrievedContext> => {
  const queryEmbedding = await embeddings.embedQuery(query);

  const results = await queryEmbeddings(queryEmbedding, topK);

  const matches = results.map((match) => ({
    id: match.id,
    score: match.score,
    text: String(match.metadata?.text ?? ""),
    source: String(match.metadata?.source ?? ""),
  }));

  const context = matches
    .map((item, index) => `[Document ${index + 1}]${item.text}`)
    .join("\n\n");

  return {
    context,
    matches,
  };
};

export async function askRag(userQuery: string, systemPrompt: string) {
  const { context, matches } = await retrieveContextFromQuery(userQuery, 10);

  const isGeneration = !context || context.trim().length === 0;

  const finalSystemPrompt = isGeneration
    ? getAIGenerationPrompt(userQuery) + systemPrompt
    : systemPrompt;

  const userContent = isGeneration
    ? `Generate the complete HPLC assay + impurity method and full procedure for the compound: "${userQuery}". Return ONLY the JSON object per the schema, with isAIGenerated set to true.`
    : `CONTEXT:\n\n${context}`;

  const response = await llm.invoke([
    new SystemMessage(finalSystemPrompt),

    new HumanMessage(`
User content:
${userContent}
Use ONLY the retrieved context above to extract the required information.
Return ONLY valid JSON.
    `),
  ]);

  const parsed = await parser.parse(
    typeof response.content === "string"
      ? response.content
      : JSON.stringify(response.content),
  );

  return {
    data: parsed,
    sources: matches,
  };
}
