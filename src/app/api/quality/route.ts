import { NextRequest, NextResponse } from 'next/server';
import { QualityAnalysisRequest, QualityAnalysisResponse, QualityScore } from '@/types';

/**
 * Translation Quality Analysis API
 * 
 * Computes BLEU/ROUGE-like similarity scores and identifies translation issues
 * Demonstrates how Lingo.dev can be used for quality metrics and analysis
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as QualityAnalysisRequest;
    const { original, lingoTranslation, altTranslation } = body;

    if (!original || !lingoTranslation) {
      return NextResponse.json(
        { error: 'Missing required fields: original, lingoTranslation' },
        { status: 400 }
      );
    }

    // Compute quality metrics
    const bleuScore = calculateBLEUScore(original, lingoTranslation);
    const rougeScore = calculateROUGEScore(original, lingoTranslation);
    const lengthRatio = calculateLengthRatio(original, lingoTranslation);

    const scores: QualityScore[] = [
      {
        metric: 'BLEU',
        score: Math.round(bleuScore * 100),
        level: getScoreLevel(bleuScore),
      },
      {
        metric: 'ROUGE',
        score: Math.round(rougeScore * 100),
        level: getScoreLevel(rougeScore),
      },
      {
        metric: 'Length Ratio',
        score: Math.round(lengthRatio * 100),
        level: lengthRatio > 0.7 && lengthRatio < 1.3 ? 'good' : 'fair',
      },
    ];

    // If alternative translation provided, compare
    if (altTranslation) {
      const altBLEU = calculateBLEUScore(original, altTranslation);
      scores.push({
        metric: 'Alt Translation BLEU',
        score: Math.round(altBLEU * 100),
        level: getScoreLevel(altBLEU),
      });
    }

    const overallScore = Math.round(
      (scores.reduce((sum, s) => sum + s.score, 0) / scores.length)
    );

    // Detect potential issues
    const issues = detectTranslationIssues(original, lingoTranslation);

    // Sentence-level analysis
    const sentenceScores = analyzeSentences(original, lingoTranslation);

    const response: QualityAnalysisResponse = {
      overallScore,
      scores,
      issues,
      sentenceScores,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Quality analysis error:', error);
    return NextResponse.json(
      { error: 'Analysis failed', details: String(error) },
      { status: 500 }
    );
  }
}

/**
 * Calculate simplified BLEU score (0-1)
 * Measures n-gram overlap between reference and translation
 */
function calculateBLEUScore(reference: string, translation: string): number {
  const refTokens = reference.toLowerCase().split(/\s+/);
  const transTokens = translation.toLowerCase().split(/\s+/);

  if (refTokens.length === 0 || transTokens.length === 0) {
    return 0;
  }

  let matches = 0;
  for (const token of transTokens) {
    if (refTokens.includes(token)) {
      matches++;
    }
  }

  return matches / Math.max(refTokens.length, transTokens.length);
}

/**
 * Calculate simplified ROUGE score (0-1)
 * Measures longest common subsequence similarity
 */
function calculateROUGEScore(reference: string, translation: string): number {
  const ref = reference.toLowerCase();
  const trans = translation.toLowerCase();

  const lcs = findLCS(ref, trans);
  const maxLen = Math.max(ref.length, trans.length);

  return maxLen === 0 ? 0 : lcs / maxLen;
}

/**
 * Find Longest Common Subsequence length
 */
function findLCS(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  return dp[m][n];
}

/**
 * Calculate length ratio (target / source)
 */
function calculateLengthRatio(original: string, translation: string): number {
  return translation.length / Math.max(original.length, 1);
}

/**
 * Determine quality level from score (0-1)
 */
function getScoreLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
  if (score >= 0.85) return 'excellent';
  if (score >= 0.7) return 'good';
  if (score >= 0.5) return 'fair';
  return 'poor';
}

/**
 * Detect common translation issues
 */
function detectTranslationIssues(
  original: string,
  translation: string
): QualityAnalysisResponse['issues'] {
  const issues: QualityAnalysisResponse['issues'] = [];

  // Check for untranslated content
  const originalWords = original.toLowerCase().split(/\s+/);
  const translationWords = translation.toLowerCase().split(/\s+/);

  if (translationWords.some(w => originalWords.includes(w))) {
    issues.push({
      segment: 'Some words appear untranslated',
      type: 'meaning',
      severity: 'warning',
      suggestion: 'Verify that all content has been translated',
    });
  }

  // Check for extremely different lengths (potential meaning loss)
  const ratio = translation.length / original.length;
  if (ratio < 0.5 || ratio > 2) {
    issues.push({
      segment: `Translation length ratio: ${ratio.toFixed(2)}x`,
      type: 'formatting',
      severity: 'warning',
      suggestion: 'Translation length differs significantly from original',
    });
  }

  // Check for special character preservation
  const origSpecial = (original.match(/[!?.,:;]/g) || []).length;
  const transSpecial = (translation.match(/[!?.,:;]/g) || []).length;
  if (origSpecial !== transSpecial) {
    issues.push({
      segment: 'Punctuation mismatch',
      type: 'formatting',
      severity: 'info',
      suggestion: 'Original and translation have different punctuation counts',
    });
  }

  return issues;
}

/**
 * Analyze quality at sentence level
 */
function analyzeSentences(
  original: string,
  translation: string
): QualityAnalysisResponse['sentenceScores'] {
  const origSentences = original.match(/[^.!?]+[.!?]+/g) || [original];
  const transSentences = translation.match(/[^.!?]+[.!?]+/g) || [translation];

  return origSentences.map((sentence, i) => {
    const transSentence = transSentences[i] || '';
    const score = Math.round(calculateBLEUScore(sentence, transSentence) * 100);
    return {
      sentence: sentence.trim(),
      score,
    };
  });
}
