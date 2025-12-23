/**
 * Vector Search vs Reranking Comparison (Two-Stage Pipeline)
 *
 * This script demonstrates a realistic two-stage retrieval pipeline:
 * 1. Vector search retrieves top-K candidates (broad retrieval)
 * 2. Reranking re-scores only those candidates (precise ranking)
 *
 * This is the correct methodology: reranking operates on the same
 * candidate set that vector search produced, so any improvement
 * is attributable to the rerank stage, not a different retrieval.
 *
 * The rerank() function returns:
 * - ranking: Array of { originalIndex, score, document } sorted by relevance
 * - rerankedDocuments: Convenience array of documents sorted by relevance
 * - originalDocuments: Original documents array (unchanged)
 *
 * Prerequisites:
 *   ollama pull nomic-embed-text   # For vector search
 *   ollama pull embeddinggemma     # For reranking
 *
 * Run:
 *   pnpm compare
 */

import { embed, rerank, cosineSimilarity } from 'ai';
import { ollama } from 'ai-sdk-ollama';
import { supportArticles, testQueries } from './data/articles';


// =============================================================================
// Main
// =============================================================================

async function main() {
  console.log('Vector Search vs Reranking Comparison');
  console.log('=====================================\n');

  // Use different models to show realistic scenario:
  // - Vector search: fast, general-purpose embeddings
  // - Reranking: model optimized for score separation
  const vectorSearchModel = ollama.textEmbeddingModel('nomic-embed-text');
  const rerankingModel = ollama.embeddingReranking('embeddinggemma');

  // Configuration for two-stage pipeline
  const VECTOR_SEARCH_TOP_K = 10; // Retrieve top 10 candidates
  const RERANK_TOP_N = 3; // Return top 3 after reranking

  console.log('Vector Search Model: nomic-embed-text');
  console.log('Reranking Model: embeddinggemma');
  console.log(`Pipeline: Vector Search (top ${VECTOR_SEARCH_TOP_K}) → Rerank (top ${RERANK_TOP_N})`);
  console.log();

  // Track results for summary
  const results: {
    query: string;
    vectorTop: string;
    rerankTop: string;
    vectorCorrect: boolean;
    rerankCorrect: boolean;
    improvement: string;
  }[] = [];

  // Pre-embed all articles for vector search
  console.log('Embedding articles for vector search...\n');
  const articleEmbeddings = await Promise.all(
    supportArticles.map((article) =>
      embed({
        model: vectorSearchModel,
        value: `${article.title}: ${article.content}`,
      })
    )
  );

  // Process each test query
  for (const test of testQueries) {
    console.log(`Query: "${test.query}"`);
    console.log('='.repeat(60));
    console.log(`Note: ${test.note}`);
    console.log();

    // -------------------------------------------------------------------------
    // Vector Search (embedding similarity)
    // -------------------------------------------------------------------------

    console.log('VECTOR SEARCH (Embedding Similarity)');
    console.log('-'.repeat(40));

    const queryEmbedding = await embed({
      model: vectorSearchModel,
      value: test.query,
    });

    const vectorScores = supportArticles.map((article, index) => ({
      article,
      score: cosineSimilarity(
        queryEmbedding.embedding,
        articleEmbeddings[index].embedding
      ),
    }));

    const vectorResults = [...vectorScores].sort((a, b) => b.score - a.score);

    // Guard: Check if we have results
    if (vectorResults.length === 0) {
      console.log('No vector search results found, skipping...');
      continue;
    }

    // Get top-K candidates for the reranking stage
    const topKCandidates = vectorResults.slice(0, VECTOR_SEARCH_TOP_K);

    console.log(`Top ${RERANK_TOP_N} results (from ${topKCandidates.length} candidates):`);
    vectorResults.slice(0, RERANK_TOP_N).forEach((result, i) => {
      const isExpected = result.article.id === test.expectedBestArticle;
      const marker = isExpected ? ' <-- expected' : '';
      console.log(
        `  ${i + 1}. [${result.score.toFixed(4)}] ${result.article.title} (${result.article.id})${marker}`
      );
    });

    const vectorTop1Correct =
      vectorResults[0].article.id === test.expectedBestArticle;
    console.log(
      `\nExpected (${test.expectedBestArticle}) in top 1: ${vectorTop1Correct ? 'YES' : 'NO'}`
    );

    // -------------------------------------------------------------------------
    // Reranking (only the top-K candidates from vector search)
    // -------------------------------------------------------------------------

    console.log('\nAFTER RERANKING (same candidates, re-scored)');
    console.log('-'.repeat(40));

    // IMPORTANT: Only rerank the top-K candidates from vector search
    // This is the correct two-stage pipeline methodology
    const candidateDocs = topKCandidates.map((c) => ({
      id: c.article.id,
      title: c.article.title,
      content: c.article.content,
    }));

    const rerankResult = await rerank({
      model: rerankingModel,
      documents: candidateDocs,
      query: test.query,
      topN: RERANK_TOP_N,
    });

    // The rerank() function returns ranking, rerankedDocuments, and originalDocuments
    const { ranking, rerankedDocuments } = rerankResult;

    // Guard: Check if reranking returned results
    if (ranking.length === 0 || rerankedDocuments.length === 0) {
      console.log('Reranking returned no results, skipping...');
      continue;
    }

    console.log(`Top ${RERANK_TOP_N} results:`);
    // Each item in ranking has: originalIndex, score, document
    ranking.forEach((item, i) => {
      // Use rerankedDocuments for convenience (already sorted)
      const doc = rerankedDocuments[i];
      const isExpected = doc.id === test.expectedBestArticle;
      const marker = isExpected ? ' <-- expected' : '';
      console.log(
        `  ${i + 1}. [${item.score.toFixed(4)}] ${doc.title} (${doc.id})${marker}`
      );
      // Show originalIndex to demonstrate mapping back to candidate array
      console.log(`      originalIndex in candidates: ${item.originalIndex}`);
    });

    const rerankTop1Correct = rerankedDocuments[0].id === test.expectedBestArticle;
    console.log(
      `\nExpected (${test.expectedBestArticle}) in top 1: ${rerankTop1Correct ? 'YES' : 'NO'}`
    );

    // -------------------------------------------------------------------------
    // Comparison
    // -------------------------------------------------------------------------

    console.log('\nCOMPARISON');
    console.log('-'.repeat(40));

    // Find where the expected article ranks in vector search (within candidates)
    const vectorExpectedIndex = topKCandidates.findIndex(
      (r) => r.article.id === test.expectedBestArticle
    );
    const vectorExpectedRank = vectorExpectedIndex >= 0 ? vectorExpectedIndex + 1 : `Not in top ${VECTOR_SEARCH_TOP_K}`;
    const vectorExpectedScore = vectorExpectedIndex >= 0
      ? topKCandidates[vectorExpectedIndex].score.toFixed(4)
      : 'N/A';

    // Find where the expected article ranks after reranking
    const rerankExpectedIndex = rerankedDocuments.findIndex(
      (doc) => doc.id === test.expectedBestArticle
    );
    const rerankExpectedRank = rerankExpectedIndex >= 0 ? rerankExpectedIndex + 1 : `Not in top ${RERANK_TOP_N}`;
    const rerankExpectedScore = rerankExpectedIndex >= 0
      ? ranking[rerankExpectedIndex].score.toFixed(4)
      : 'N/A';

    console.log(`Vector Search #1: ${vectorResults[0].article.title} (score: ${vectorResults[0].score.toFixed(4)})`);
    console.log(`After Rerank #1:  ${rerankedDocuments[0].title} (score: ${ranking[0].score.toFixed(4)})`);
    console.log();
    console.log(`Expected article (${test.expectedBestArticle}):`);
    console.log(`  Vector Search rank: #${vectorExpectedRank} (score: ${vectorExpectedScore})`);
    console.log(`  After Rerank rank: #${rerankExpectedRank} (score: ${rerankExpectedScore})`);

    let improvement: string;
    if (!vectorTop1Correct && rerankTop1Correct) {
      improvement = 'IMPROVED - Reranking fixed the order';
    } else if (vectorTop1Correct && rerankTop1Correct) {
      improvement = 'Same - Both correct';
    } else if (!vectorTop1Correct && !rerankTop1Correct) {
      improvement = 'Same - Both wrong (expected not in candidates or rerank missed it)';
    } else {
      improvement = 'WORSE - Vector was correct, reranking wrong';
    }
    console.log(`Result: ${improvement}`);

    // Show rank improvement if reranking improved
    if (!vectorTop1Correct && rerankTop1Correct) {
      if (typeof vectorExpectedRank === 'number' && typeof rerankExpectedRank === 'number') {
        const rankImprovement = vectorExpectedRank - rerankExpectedRank;
        console.log(`Rank improvement: Moved from #${vectorExpectedRank} to #${rerankExpectedRank} (+${rankImprovement} positions)`);
      }
    }

    results.push({
      query: test.query,
      vectorTop: vectorResults[0].article.title,
      rerankTop: rerankedDocuments[0].title,
      vectorCorrect: vectorTop1Correct,
      rerankCorrect: rerankTop1Correct,
      improvement,
    });

    console.log('\n' + '='.repeat(60) + '\n');
  }

  // =========================================================================
  // Summary Table
  // =========================================================================

  console.log('SUMMARY');
  console.log('='.repeat(80));
  console.log();

  // Calculate stats
  const vectorCorrectCount = results.filter((r) => r.vectorCorrect).length;
  const rerankCorrectCount = results.filter((r) => r.rerankCorrect).length;
  const improvedCount = results.filter(
    (r) => !r.vectorCorrect && r.rerankCorrect
  ).length;

  console.log(`Total queries: ${results.length}`);
  console.log(`Vector Search correct: ${vectorCorrectCount}/${results.length}`);
  console.log(`After Reranking correct: ${rerankCorrectCount}/${results.length}`);
  console.log(`Queries improved by reranking: ${improvedCount}`);
  console.log();

  // Markdown table for blog post
  console.log('Markdown Table (for blog post):');
  console.log('-------------------------------');
  console.log();
  console.log('| Query | Vector Search #1 | After Rerank #1 | Result |');
  console.log('|-------|------------------|-----------------|--------|');
  for (const r of results) {
    const vectorMarker = r.vectorCorrect ? ' ✓' : '';
    const rerankMarker = r.rerankCorrect ? ' ✓' : '';
    console.log(
      `| "${r.query}" | ${r.vectorTop}${vectorMarker} | ${r.rerankTop}${rerankMarker} | ${r.improvement.split(' - ')[0]} |`
    );
  }
  console.log();

  console.log('Key Takeaways:');
  console.log('--------------');
  console.log(`
1. Vector search finds semantically similar documents but may miss
   the most relevant one when the query uses different vocabulary.

2. Reranking re-scores documents specifically for query relevance,
   often improving results for:
   - Synonym queries ("refund" vs "money back")
   - Intent-based queries ("stop my account" vs "cancel subscription")
   - Colloquial phrasing ("forgot login" vs "password reset")

3. Best practice: Use vector search for broad retrieval (top 20-50),
   then rerank to get the most relevant results (top 3-5).
`);
}

main().catch(console.error);
