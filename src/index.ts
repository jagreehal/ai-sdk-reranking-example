/**
 * AI SDK Reranking Example with Ollama
 *
 * This example demonstrates real-world use cases for reranking:
 * 1. Customer Support Knowledge Base Search
 * 2. Email Inbox Search
 * 3. RAG Documentation Search
 * 4. Security Alert Search
 *
 * Reranking improves search relevance by reordering documents based on their
 * relevance to a query. The rerank() function returns:
 * - ranking: Array of { originalIndex, score, document } sorted by relevance
 * - rerankedDocuments: Convenience array of documents sorted by relevance
 * - originalDocuments: Original documents array (unchanged)
 *
 * Prerequisites:
 *   ollama pull embeddinggemma
 *
 * Run:
 *   pnpm start
 */

import { rerank } from 'ai';
import { ollama } from 'ai-sdk-ollama';
import { supportArticles, emailInbox, productDocs } from './data/articles.js';

async function main() {
  console.log('AI SDK Reranking Example with Ollama');
  console.log('=====================================\n');

  const embeddingModel = 'embeddinggemma';
  console.log(`Using embedding model: ${embeddingModel}`);
  console.log('Method: embedding-based reranking (cosine similarity)');
  console.log('Note: Ollama uses embedding-based reranking. True reranking');
  console.log('      models (like Cohere rerank-v3.5) are specifically trained');
  console.log('      for query-document relevance scoring.\n');

  // =========================================================================
  // Example 1: Customer Support - Finding Relevant Help Articles
  // =========================================================================

  console.log('Example 1: Customer Support Knowledge Base Search');
  console.log('='.repeat(55));
  console.log('Query: "How do I get a refund?"');
  console.log(`Searching ${supportArticles.length} knowledge base articles...\n`);

  try {
    const supportQuery = 'How do I get a refund?';

    const result1 = await rerank({
      model: ollama.embeddingReranking(embeddingModel),
      documents: supportArticles.map((a) => `${a.title}: ${a.content}`),
      query: supportQuery,
      topN: 3,
    });

    // Guard: Check if ranking is non-empty
    if (result1.ranking.length === 0) {
      console.log('No results returned from reranking.');
    } else {
      console.log('Top 3 relevant articles:');
      // The ranking array contains { originalIndex, score, document }
      // sorted by relevance (highest score first)
      result1.ranking.forEach((item, i) => {
        // Use originalIndex to access the original article
        const article = supportArticles[item.originalIndex];
        console.log(`  ${i + 1}. [score: ${item.score.toFixed(4)}] ${article.title}`);
        console.log(`     ID: ${article.id}`);
        console.log(`     Preview: ${article.content.slice(0, 70)}...`);
        console.log(`     originalIndex: ${item.originalIndex}`);
        console.log();
      });

      // Access top result using originalIndex
      const topArticle = supportArticles[result1.ranking[0].originalIndex];
      const hasRefundInfo = topArticle.content.toLowerCase().includes('refund');
      console.log(`Top result contains "refund": ${hasRefundInfo ? 'YES' : 'NO'}`);
    }
    console.log();
  } catch (error) {
    console.error('Error:', (error as Error).message);
    console.log();
  }

  // =========================================================================
  // Example 2: Email Search - Finding Specific Emails
  // =========================================================================

  console.log('Example 2: Email Inbox Search');
  console.log('='.repeat(55));
  console.log('Query: "Find the pricing quote from Datadog"');
  console.log(`Searching ${emailInbox.length} emails...\n`);

  try {
    const emailQuery = 'Find the pricing quote from Datadog';

    const result2 = await rerank({
      model: ollama.embeddingReranking(embeddingModel),
      documents: emailInbox, // Object documents are auto-converted to JSON
      query: emailQuery,
      topN: 3,
    });

    // Guard: Check if results are non-empty
    if (result2.ranking.length === 0) {
      console.log('No results returned from reranking.');
    } else {
      console.log('Most relevant emails:');
      // Example: Using rerankedDocuments (convenience property)
      // This is equivalent to: emailInbox[item.originalIndex] for each item in ranking
      result2.ranking.forEach((item, i) => {
        const email = result2.rerankedDocuments[i];
        console.log(`  ${i + 1}. [score: ${item.score.toFixed(4)}] ${email.from}`);
        console.log(`     Subject: ${email.subject}`);
        console.log(`     Date: ${email.date}`);
        console.log(`     originalIndex: ${item.originalIndex}`);
        console.log();
      });

      // Access top result using rerankedDocuments (sorted by relevance)
      const topEmail = result2.rerankedDocuments[0];
      const isDatadogEmail = topEmail.from.includes('datadog');
      console.log(`Datadog email ranked #1: ${isDatadogEmail ? 'YES' : 'NO'}`);
    }
    console.log();
  } catch (error) {
    console.error('Error:', (error as Error).message);
    console.log();
  }

  // =========================================================================
  // Example 3: RAG Pipeline - Documentation Search
  // =========================================================================

  console.log('Example 3: RAG Documentation Search');
  console.log('='.repeat(55));
  console.log('Query: "How do I handle API errors?"');
  console.log('Simulating RAG: select best docs to include in LLM context\n');

  try {
    const ragQuery = 'How do I handle API errors?';

    const result3 = await rerank({
      model: ollama.embeddingReranking(embeddingModel),
      documents: productDocs,
      query: ragQuery,
      topN: 2, // Limit to top 2 for RAG context window
    });

    // Guard: Check if results are non-empty
    if (result3.ranking.length === 0) {
      console.log('No results returned from reranking.');
    } else {
      console.log('Top 2 docs for LLM context:');
      // Example: Using both ranking and rerankedDocuments
      result3.ranking.forEach((item, i) => {
        const doc = result3.rerankedDocuments[i];
        console.log(`  ${i + 1}. [score: ${item.score.toFixed(4)}]`);
        console.log(`     ${doc.slice(0, 100)}...`);
        console.log(`     originalIndex: ${item.originalIndex}`);
        console.log();
      });

      // Use rerankedDocuments for RAG pipeline (already sorted by relevance)
      const topDoc = result3.rerankedDocuments[0];
      const isErrorDoc = topDoc.toLowerCase().includes('error');
      console.log(`Error handling doc ranked #1: ${isErrorDoc ? 'YES' : 'NO'}`);
      console.log('These docs would be passed to the LLM for answer generation');
    }
    console.log();
  } catch (error) {
    console.error('Error:', (error as Error).message);
    console.log();
  }

  // =========================================================================
  // Example 4: Security Alert Search
  // =========================================================================

  console.log('Example 4: Security-Related Email Search');
  console.log('='.repeat(55));
  console.log('Query: "Show me any security alerts"');
  console.log(`Searching ${emailInbox.length} emails...\n`);

  try {
    const securityQuery = 'Show me any security alerts or login notifications';

    const result4 = await rerank({
      model: ollama.embeddingReranking(embeddingModel),
      documents: emailInbox,
      query: securityQuery,
      topN: 2,
    });

    // Guard: Check if results are non-empty
    if (result4.ranking.length === 0) {
      console.log('No results returned from reranking.');
    } else {
      console.log('Security-related emails:');
      result4.ranking.forEach((item, i) => {
        const email = result4.rerankedDocuments[i];
        console.log(`  ${i + 1}. [score: ${item.score.toFixed(4)}] ${email.subject}`);
        console.log(`     From: ${email.from}`);
        console.log(`     originalIndex: ${item.originalIndex}`);
        console.log();
      });

      const topEmail = result4.rerankedDocuments[0];
      const isSecurityEmail =
        topEmail.subject.toLowerCase().includes('security') ||
        topEmail.subject.toLowerCase().includes('sign-in');
      console.log(`Security email ranked #1: ${isSecurityEmail ? 'YES' : 'NO'}`);
    }
    console.log();
  } catch (error) {
    console.error('Error:', (error as Error).message);
    console.log();
  }

  // =========================================================================
  // Summary
  // =========================================================================

  console.log('='.repeat(55));
  console.log('Summary');
  console.log('='.repeat(55));
  console.log(`
Reranking improves search relevance by reordering documents based on their
relevance to a query. Key use cases demonstrated:

  1. Customer Support: Surface relevant help articles
  2. Email Search: Find specific emails in a crowded inbox
  3. RAG Pipelines: Select best context documents for LLM generation
  4. Security Monitoring: Quickly find security-related notifications

Understanding the rerank() return value:
  - ranking: Array of { originalIndex, score, document } sorted by relevance
  - rerankedDocuments: Convenience array of documents sorted by relevance
  - originalDocuments: Original documents array (unchanged)

Tips:
  - Use originalIndex to map back to original data structures
  - Use rerankedDocuments for convenience when order is all you need
  - Use topN to limit results (important for RAG context windows)
  - Object documents are automatically converted to JSON for embedding
  - For production, consider true reranking models (Cohere, Bedrock) for
    better accuracy than embedding-based reranking
`);
}

main().catch(console.error);
