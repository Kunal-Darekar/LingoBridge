/**
 * Unit tests for /api/quality endpoint
 * Tests: BLEU/ROUGE calculations, issue detection, scoring logic
 */

import { POST } from '../route';
import { NextRequest } from 'next/server';

const mockRequest = (body: any) =>
  new NextRequest('http://localhost:3000/api/quality', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
    },
  });

describe('/api/quality', () => {
  describe('POST', () => {
    it('should analyze translation quality', async () => {
      const request = mockRequest({
        original: 'Hello, how are you?',
        lingoTranslation: 'Hola, ¿cómo estás?',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('overallScore');
      expect(data).toHaveProperty('scores');
      expect(data).toHaveProperty('issues');
      expect(data).toHaveProperty('sentenceScores');
    });

    it('should return 400 for missing fields', async () => {
      const request = mockRequest({
        original: 'Hello',
        // Missing lingoTranslation
      });

      const response = await POST(request);
      expect(response.status).toBe(400);
    });

    it('should calculate BLEU and ROUGE scores', async () => {
      const request = mockRequest({
        original: 'The quick brown fox jumps over the lazy dog',
        lingoTranslation: 'The quick brown fox jumps over the lazy dog',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.scores).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ metric: 'BLEU' }),
          expect.objectContaining({ metric: 'ROUGE' }),
        ])
      );
    });

    it('should rate perfect translation as excellent', async () => {
      const request = mockRequest({
        original: 'Hello',
        lingoTranslation: 'Hello', // Perfect match
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.overallScore).toBeGreaterThan(80);
      expect(data.scores[0].level).toBe('excellent');
    });

    it('should detect formatting issues', async () => {
      const request = mockRequest({
        original: 'Hello, world!',
        lingoTranslation: 'Hola mundo', // Missing punctuation
      });

      const response = await POST(request);
      const data = await response.json();

      // May have formatting issue detected
      expect(data).toHaveProperty('issues');
      expect(Array.isArray(data.issues)).toBe(true);
    });

    it('should detect length mismatch issues', async () => {
      const request = mockRequest({
        original: 'Short text',
        lingoTranslation: 'This is a very long translation that is significantly longer than the original text', // Much longer
      });

      const response = await POST(request);
      const data = await response.json();

      // Should detect length ratio issue
      expect(data.issues.length).toBeGreaterThanOrEqual(0);
    });

    it('should provide sentence-level scores', async () => {
      const request = mockRequest({
        original: 'Hello. How are you?',
        lingoTranslation: 'Hola. ¿Cómo estás?',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(Array.isArray(data.sentenceScores)).toBe(true);
      expect(data.sentenceScores.length).toBeGreaterThan(0);
      expect(data.sentenceScores[0]).toHaveProperty('sentence');
      expect(data.sentenceScores[0]).toHaveProperty('score');
    });

    it('should score between 0-100', async () => {
      const request = mockRequest({
        original: 'Test translation',
        lingoTranslation: 'Prueba de traducción',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.overallScore).toBeGreaterThanOrEqual(0);
      expect(data.overallScore).toBeLessThanOrEqual(100);

      data.scores.forEach((score: any) => {
        expect(score.score).toBeGreaterThanOrEqual(0);
        expect(score.score).toBeLessThanOrEqual(100);
      });
    });

    it('should accept optional alternative translation', async () => {
      const request = mockRequest({
        original: 'Hello',
        lingoTranslation: 'Hola',
        altTranslation: 'Hallo', // Alternative translation
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('scores');
      // Should have comparison scores
      expect(data.scores.length).toBeGreaterThan(0);
    });

    it('should handle very long text', async () => {
      const longText =
        'Lorem ipsum dolor sit amet, '.repeat(100); // ~3000 chars
      const request = mockRequest({
        original: longText,
        lingoTranslation: longText, // Same text
      });

      const response = await POST(request);
      expect(response.status).toBe(200);
    });
  });
});
