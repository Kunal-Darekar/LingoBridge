import { Message } from '@/types';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/**
 * Export chat translations in multiple formats
 */
export class TranslationExporter {
  /**
   * Export all messages with translations as ZIP
   */
  static async exportAsZip(messages: Message[], roomId: string): Promise<void> {
    const zip = new JSZip();
    
    // Create folder for each language
    const languages = ['en', 'es', 'fr', 'de', 'hi', 'ja', 'pt', 'ru', 'zh', 'ar'];
    const languageNames: Record<string, string> = {
      en: 'English',
      es: 'Spanish',
      fr: 'French',
      de: 'German',
      hi: 'Hindi',
      ja: 'Japanese',
      pt: 'Portuguese',
      ru: 'Russian',
      zh: 'Chinese',
      ar: 'Arabic',
    };

    // Export as JSON for each language
    languages.forEach(lang => {
      const translations = messages.map(msg => ({
        id: msg.id,
        author: msg.author,
        timestamp: msg.timestamp,
        original: msg.originalText,
        sourceLang: msg.sourceLang,
        translation: msg.translations?.[lang]?.text || msg.originalText,
        provider: msg.translations?.[lang]?.provider || 'none',
      }));

      const folder = zip.folder(languageNames[lang]);
      if (folder) {
        folder.file('messages.json', JSON.stringify(translations, null, 2));
        
        // Also create a readable text file
        const textContent = translations
          .map(t => `[${new Date(t.timestamp).toLocaleString()}] ${t.author}: ${t.translation}`)
          .join('\n\n');
        folder.file('chat.txt', textContent);

        // CSV export
        const csvContent = [
          'ID,Author,Timestamp,Original,Translation,Provider',
          ...translations.map(t =>
            `${t.id},"${t.author}","${new Date(t.timestamp).toISOString()}","${t.original.replace(/"/g, '""')}","${t.translation.replace(/"/g, '""')}","${t.provider}"`
          ),
        ].join('\n');
        folder.file('messages.csv', csvContent);
      }
    });

    // Export full conversation with all translations
    const fullExport = messages.map(msg => ({
      id: msg.id,
      author: msg.author,
      timestamp: msg.timestamp,
      originalText: msg.originalText,
      sourceLang: msg.sourceLang,
      translations: msg.translations,
    }));
    zip.file('full_conversation.json', JSON.stringify(fullExport, null, 2));

    // Generate and download
    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, `lingobridge_export_${roomId}_${Date.now()}.zip`);
  }

  /**
   * Export single language as text file
   */
  static exportLanguageAsText(messages: Message[], language: string): void {
    const content = messages
      .map(msg => {
        const translation = msg.translations?.[language]?.text || msg.originalText;
        return `[${new Date(msg.timestamp).toLocaleString()}] ${msg.author}: ${translation}`;
      })
      .join('\n\n');

    const blob = new Blob([content], { type: 'text/plain' });
    saveAs(blob, `chat_${language}_${Date.now()}.txt`);
  }

  /**
   * Export as CSV
   */
  static exportAsCSV(messages: Message[], language: string): void {
    const translations = messages.map(msg => ({
      id: msg.id,
      author: msg.author,
      timestamp: new Date(msg.timestamp).toISOString(),
      original: msg.originalText,
      translation: msg.translations?.[language]?.text || msg.originalText,
      provider: msg.translations?.[language]?.provider || 'none',
    }));

    const csvContent = [
      'ID,Author,Timestamp,Original,Translation,Provider',
      ...translations.map(t =>
        `${t.id},"${t.author}","${t.timestamp}","${t.original.replace(/"/g, '""')}","${t.translation.replace(/"/g, '""')}","${t.provider}"`
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    saveAs(blob, `chat_${language}_${Date.now()}.csv`);
  }

  /**
   * Export translation quality report
   */
  static exportQualityReport(messages: Message[]): void {
    const report = {
      generated: new Date().toISOString(),
      totalMessages: messages.length,
      languageStats: {} as Record<string, { count: number; avgQuality?: number }>,
      messages: messages.map(msg => ({
        id: msg.id,
        timestamp: msg.timestamp,
        author: msg.author,
        originalLength: msg.originalText.length,
        translations: msg.translations
          ? Object.entries(msg.translations).map(([lang, t]) => ({
              language: lang,
              length: t.text.length,
              provider: t.provider,
              quality: t.quality || 'N/A',
            }))
          : [],
      })),
    };

    // Calculate language stats
    messages.forEach(msg => {
      if (msg.translations) {
        Object.entries(msg.translations).forEach(([lang, t]) => {
          if (!report.languageStats[lang]) {
            report.languageStats[lang] = { count: 0 };
          }
          report.languageStats[lang].count++;
        });
      }
    });

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    saveAs(blob, `quality_report_${Date.now()}.json`);
  }
}
