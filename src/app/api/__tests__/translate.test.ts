/**
 * Unit tests for /api/translate endpoint
 * Tests: Lingo SDK integration, error handling, fallback translations
 */

import { POST } from '../translate/route';
import { NextRequest } from 'next/server';

// Mock the Lingo SDK (TODO: Replace with actual SDK when available)
jest.mock('lingo.dev/sdk', () => ({
  LingoDotDevEngine: jest.fn(() => ({
    translate: jest.fn(async ({ text, sourceLocale, targetLocale }) => ({
      translatedText: `[${targetLocale}] ${text}`,
      quality: 0.92,
    })),
  })),
}));

describe('/api/translate', () => {
  const mockRequest = (body: any) =>
    new NextRequest('http://localhost:3000/api/translate', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
      },
    });

  describe('POST', () => {
    it('should translate text successfully', async () => {
      const request = mockRequest({
        text: 'Hello',
        sourceLang: 'en',
        targetLang: 'es',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('original');
      expect(data).toHaveProperty('translated');
      expect(data).toHaveProperty('sourceLang');
      expect(data).toHaveProperty('targetLang');
      expect(data).toHaveProperty('provider');
    });

    it('should return 400 for missing fields', async () => {
      const request = mockRequest({
        text: 'Hello',
        // Missing sourceLang and targetLang
      });

      const response = await POST(request);
      expect(response.status).toBe(400);
    });

    it('should handle empty text', async () => {
      const request = mockRequest({
        text: '',
        sourceLang: 'en',
        targetLang: 'es',
      });

      const response = await POST(request);
      expect(response.status).toBeGreaterThanOrEqual(400);
    });

    it('should include quality metadata', async () => {
      const request = mockRequest({
        text: 'Hello world',
        sourceLang: 'en',
        targetLang: 'fr',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data).toHaveProperty('quality');
      expect(typeof data.quality).toBe('number');
      expect(data.quality).toBeGreaterThanOrEqual(0);
      expect(data.quality).toBeLessThanOrEqual(1);
    });

    it('should return consistent provider name', async () => {
      const request = mockRequest({
        text: 'Test',
        sourceLang: 'en',
        targetLang: 'de',
      });

      const response = await POST(request);
      const data = await response.json();

      expect(data.provider).toBe('lingo.dev');
    });
  });
});
