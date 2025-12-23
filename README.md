# Reranking with Ollama

Local, private reranking using the AI SDK and Ollama. No API keys, no cloud dependencies, real examples with actual output.

## Why Reranking?

Vector search finds *similar* documents. Reranking finds *relevant* ones.

When a user asks "How do I get a refund?", vector search might return "Billing and Payment Methods" (similar vocabulary) instead of "Account Plan Changes" (which actually mentions refunds).

Reranking fixes this by re-scoring documents specifically for query relevance.

> See [Reranking: Improving Search Relevance with the AI SDK](https://arrangeactassert.com/posts/reranking-ai-sdk/) for a deep dive into why reranking matters.

## Quick Start

### Prerequisites

```bash
# Install Ollama
# macOS/Linux: https://ollama.ai

# Pull the embedding model (recommended for reranking)
ollama pull embeddinggemma

# For comparison demo, also pull:
ollama pull nomic-embed-text
```

### Installation

```bash
git clone https://github.com/jagreehal/ai-sdk-reranking-example
cd ai-sdk-reranking-example
pnpm install
```

### Run Examples

```bash
# Main example: knowledge base, email, and RAG search
pnpm start

# Two-stage pipeline demo: vector search → reranking
pnpm compare
```

## Basic Usage

```typescript
import { rerank } from 'ai';
import { ollama } from 'ai-sdk-ollama';

const documents = [
  'How to Reset Your Password - Click "Forgot Password"...',
  'Billing and Payment Methods - We accept Visa...',
  'Account Plan Changes - Refunds are available within 14 days...',
];

const { rerankedDocuments, ranking } = await rerank({
  model: ollama.embeddingReranking('embeddinggemma'),
  documents,
  query: 'How do I get a refund?',
  topN: 3,
});

console.log(rerankedDocuments[0]);
// → 'Account Plan Changes - Refunds are available within 14 days...'
```

## Real-World Examples

### Customer Support Search

```typescript
const supportArticles = [
  { id: 'KB001', title: 'Password Reset', content: '...' },
  { id: 'KB002', title: 'Billing Methods', content: '...' },
  { id: 'KB003', title: 'Cancel Subscription', content: '...Refunds available...' },
];

const { rerankedDocuments } = await rerank({
  model: ollama.embeddingReranking('embeddinggemma'),
  documents: supportArticles.map(a => `${a.title}: ${a.content}`),
  query: 'How do I get a refund?',
  topN: 1,
});

// Returns the Cancel Subscription article (KB003)
```

### Email Inbox Search

```typescript
const emails = [
  { from: 'aws@amazon.com', subject: 'Invoice...', preview: '...' },
  { from: 'sales@datadog.com', subject: 'Pricing Quote...', preview: '...' },
  { from: 'hr@company.com', subject: 'Holiday Schedule...', preview: '...' },
];

const { rerankedDocuments } = await rerank({
  model: ollama.embeddingReranking('embeddinggemma'),
  documents: emails,  // Objects are auto-converted to JSON
  query: 'Find the pricing quote from Datadog',
  topN: 1,
});

console.log(rerankedDocuments[0].from);
// → 'sales@datadog.com'
```

### RAG Pipeline

```typescript
// Stage 1: Broad vector search
const candidates = await vectorStore.search(query, { topK: 50 });

// Stage 2: Precise reranking
const { rerankedDocuments } = await rerank({
  model: ollama.embeddingReranking('embeddinggemma'),
  documents: candidates,
  query,
  topN: 3,  // Only pass top 3 to LLM
});

// Stage 3: Generate answer with relevant context
const answer = await generateText({
  model: ollama('llama3.2'),
  system: 'Answer based on the provided context.',
  prompt: `Context: ${rerankedDocuments.join('\n\n')}\n\nQuestion: ${query}`,
});
```

## How It Works

Since Ollama doesn't have native reranking yet, `ai-sdk-ollama` uses **embedding-based reranking**:

1. Embed the query using the embedding model
2. Embed each document
3. Calculate cosine similarity between query and each document
4. Sort by similarity score (highest = most relevant)

This approach:

- Works with any Ollama embedding model
- Runs entirely locally
- Provides accurate relevance scoring for most use cases

## Recommended Models

| Model | Best For | Notes |
|-------|----------|-------|
| `embeddinggemma` | Reranking | Best score separation |
| `bge-m3` | Multi-lingual | Good for international content |
| `nomic-embed-text` | General purpose | Fast, good quality |
| `mxbai-embed-large` | High accuracy | Larger model, slower |

## Sample Output

Running `pnpm compare` demonstrates a two-stage retrieval pipeline:

```
Vector Search Model: nomic-embed-text
Reranking Model: embeddinggemma
Pipeline: Vector Search (top 10) → Rerank (top 3)

Query: "How do I get a refund?"
============================================================

VECTOR SEARCH (Embedding Similarity)
----------------------------------------
Top 3 results (from 6 candidates):
  1. [0.6073] Billing and Payment Methods (KB002)
  2. [0.5862] Account Plan Changes (KB003) <-- expected
  3. [0.5797] Exporting Your Data (KB005)

Expected (KB003) in top 1: NO

AFTER RERANKING (same candidates, re-scored)
----------------------------------------
Top 3 results:
  1. [0.5376] Account Plan Changes (KB003) <-- expected
  2. [0.2920] How to Reset Your Password (KB001)
  3. [0.2815] Billing and Payment Methods (KB002)

Expected (KB003) in top 1: YES

Result: IMPROVED - Reranking fixed the order
Rank improvement: Moved from #2 to #1 (+1 positions)
```

## Configuration Options

### Batch Size

For large document sets, control embedding batch size:

```typescript
const model = ollama.embeddingReranking('embeddinggemma', {
  maxBatchSize: 32,  // Default: 16
});
```

### Top-N Results

Limit the number of results returned:

```typescript
const { ranking } = await rerank({
  model: ollama.embeddingReranking('embeddinggemma'),
  documents,
  query,
  topN: 5,  // Only return top 5
});
```

## Project Structure

```
ai-sdk-reranking-example/
├── src/
│   ├── index.ts          # Main example with real data
│   ├── comparison.ts     # Two-stage pipeline demo
│   └── data/
│       └── articles.ts   # Test data (KB articles, emails, docs)
├── blog/
│   └── why-reranking.md  # Deep dive article
└── README.md             # This file
```

## Related

- [ai-sdk-ollama](https://github.com/jagreehal/ai-sdk-ollama) - Ollama provider for AI SDK
- [AI SDK Documentation](https://sdk.vercel.ai/docs) - Official AI SDK docs
- [Ollama](https://ollama.ai) - Run LLMs locally

## License

MIT
