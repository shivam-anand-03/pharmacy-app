import { env } from "@/env";
import { Pinecone } from "@pinecone-database/pinecone";

let _pc: Pinecone | null = null;

function getPineconeClient(): Pinecone {
  if (!_pc) {
    _pc = new Pinecone({
      apiKey: env.PINECONE_API_KEY!,
    });
  }
  return _pc;
}

const INDEX_NAME = env.PINECONE_INDEX_NAME!;

const UPSERT_BATCH_SIZE = 100;
const RETRY_DELAY = 3000;
const MAX_RETRIES = 5;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getIndex = () => getPineconeClient().index(INDEX_NAME);

type Metadata = {
  docId: string;
  text?: string;
  page?: number;
  source?: string;
  section?: string;
  [key: string]: any;
};

export async function upsertEmbeddings(
  embeddings: number[][],
  metadata: Metadata[],
) {
  const index = getIndex();

  for (let i = 0; i < embeddings.length; i += UPSERT_BATCH_SIZE) {
    const batchEmbeddings = embeddings.slice(i, i + UPSERT_BATCH_SIZE);

    const batchMetadata = metadata.slice(i, i + UPSERT_BATCH_SIZE);

    const records = batchEmbeddings.map((embedding, index) => ({
      id: `${batchMetadata[index]?.docId}-${Date.now()}-${i + index}`,
      values: embedding,
      metadata: batchMetadata[index],
    }));

    let retries = MAX_RETRIES;

    while (retries > 0) {
      try {
        console.log(
          `⬆️ Uploading batch ${Math.floor(i / UPSERT_BATCH_SIZE) + 1}`,
        );

        await index.upsert({
          records,
        });

        break;
      } catch (error: any) {
        retries--;

        console.error(
          `❌ Pinecone upsert failed. Retries left: ${retries}`,
          error.message,
        );

        if (retries === 0) {
          throw error;
        }

        await sleep(RETRY_DELAY);
      }
    }

    // small delay to avoid rate limiting
    await sleep(500);
  }

  console.log("✅ Embeddings upsert completed");
}

export async function queryEmbeddings(embedding: number[], topK: number = 5) {
  try {
    const index = getIndex();

    const result = await index.query({
      topK,
      vector: embedding,
      includeValues: false,
      includeMetadata: true,
    });

    return result.matches ?? [];
  } catch (error) {
    console.error("❌ Pinecone query failed, returning empty matches:", error);
    return [];
  }
}
