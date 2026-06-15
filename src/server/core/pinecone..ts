import { env } from "@/env";
import type { VectorDBMetadata } from "@/types/app.types";
import { Pinecone } from "@pinecone-database/pinecone";

let _pc: Pinecone | null = null;

const PINECONE_INDEX_NAME = env.PINECONE_INDEX_NAME;

const getPineconeClient = (): Pinecone => {
  if (!_pc) {
    _pc = new Pinecone({
      apiKey: env.PINECONE_API_KEY || "",
    });
  }
  return _pc;
};

const UPSERT_BATCH_SIZE = 100;
const RETRY_DELAY = 3000;
const MAX_RETRIES = 5;

// Helper function to sleep for a given number of milliseconds
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper function to perform an operation with retries
const getIndex = () => getPineconeClient().index(PINECONE_INDEX_NAME);

// Function to upsert vectors with retry logic

export const upsertEmbeddings = (
  embeddings: number[][],
  metadata: VectorDBMetadata[],
) => {
  const index = getIndex();

  for (let i = 0; i < embeddings.length; i += UPSERT_BATCH_SIZE) {
    // Create batches of embeddings and metadata
    const batchEmbeddings = embeddings.slice(i, i + UPSERT_BATCH_SIZE);
    // Create corresponding batch of metadata
    const batchMetadata = metadata.slice(i, i + UPSERT_BATCH_SIZE);
  }
};
