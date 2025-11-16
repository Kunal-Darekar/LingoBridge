/**
 * Export and Download Utilities
 * Export chat history in multiple formats
 */

import { Message, ExportOptions } from '@/types';
import { getLanguageName } from './lingo-service';

export class ChatExporter {
  /**
   * Export messages as JSON
   */
  static toJSON(messages: Message[], options: ExportOptions = { format: 'json', includeOriginal: true, includeTranslations: true }): string {
    const data = messages.map(msg => ({
      id: msg.id,
      author: msg.author,
      timestamp: msg.timestamp,
      originalText: options.includeOriginal ? msg.originalText : undefined,
      translations: options.includeTranslations ? msg.translations : undefined,
      reactions: msg.reactions,
      sourceLang: msg.sourceLang,
    }));

    return JSON.stringify(data, null, 2);
  }

  /**
   * Export messages as plain text
   */
  static toText(messages: Message[], options: ExportOptions): string {
    let text = '='.repeat(60) + '\n';
    text += 'CHAT EXPORT\n';
    text += `Generated: ${new Date().toLocaleString()}\n`;
    text += `Total Messages: ${messages.length}\n`;
    text += '='.repeat(60) + '\n\n';

    messages.forEach(msg => {
      text += `[${new Date(msg.timestamp).toLocaleString()}] ${msg.author}:\n`;
      
      if (options.includeOriginal) {
        text += `  Original (${getLanguageName(msg.sourceLang)}): ${msg.originalText}\n`;
      }

      if (options.includeTranslations && msg.translations && options.languages) {
        options.languages.forEach(lang => {
          if (msg.translations![lang]) {
            text += `  ${getLanguageName(lang)}: ${msg.translations![lang].text}\n`;
          }
        });
      }

      if (msg.reactions && msg.reactions.length > 0) {
        text += `  Reactions: ${msg.reactions.map(r => `${r.emoji} (${r.count})`).join(' ')}\n`;
      }

      text += '\n';
    });

    return text;
  }

  /**
   * Export messages as CSV
   */
  static toCSV(messages: Message[], options: ExportOptions): string {
    const headers = ['Timestamp', 'Author', 'Original Text', 'Source Language'];
    
    if (options.languages) {
      options.languages.forEach(lang => {
        headers.push(`Translation (${getLanguageName(lang)})`);
      });
    }
    
    headers.push('Reactions');

    let csv = headers.join(',') + '\n';

    messages.forEach(msg => {
      const row: string[] = [
        `"${new Date(msg.timestamp).toLocaleString()}"`,
        `"${msg.author}"`,
        `"${msg.originalText.replace(/"/g, '""')}"`,
        `"${getLanguageName(msg.sourceLang)}"`,
      ];

      if (options.languages) {
        options.languages.forEach(lang => {
          const translation = msg.translations?.[lang]?.text || '';
          row.push(`"${translation.replace(/"/g, '""')}"`);
        });
      }

      const reactions = msg.reactions?.map(r => `${r.emoji}:${r.count}`).join(' ') || '';
      row.push(`"${reactions}"`);

      csv += row.join(',') + '\n';
    });

    return csv;
  }

  /**
   * Export messages as HTML (for PDF generation)
   */
  static toHTML(messages: Message[], options: ExportOptions, roomName: string = 'Chat Room'): string {
    let html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${roomName} - Chat Export</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      max-width: 900px;
      margin: 40px auto;
      padding: 20px;
      background: linear-gradient(to bottom right, #f8fafc, #e0e7ff);
    }
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding: 30px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }
    .header h1 {
      color: #4f46e5;
      margin: 0;
      font-size: 32px;
    }
    .header p {
      color: #64748b;
      margin: 10px 0 0;
      font-size: 14px;
    }
    .message {
      background: white;
      margin: 16px 0;
      padding: 20px;
      border-radius: 12px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    }
    .message-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid #e2e8f0;
    }
    .author {
      font-weight: 600;
      color: #1e293b;
      font-size: 15px;
    }
    .timestamp {
      color: #94a3b8;
      font-size: 13px;
    }
    .original {
      margin-bottom: 12px;
      padding: 12px;
      background: #f1f5f9;
      border-radius: 8px;
      border-left: 4px solid #4f46e5;
    }
    .original-label {
      font-size: 11px;
      text-transform: uppercase;
      color: #64748b;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .original-text {
      color: #1e293b;
      line-height: 1.6;
    }
    .translation {
      margin: 8px 0;
      padding: 10px 12px;
      background: #f8fafc;
      border-radius: 6px;
      border-left: 3px solid #8b5cf6;
    }
    .translation-label {
      font-size: 11px;
      color: #7c3aed;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .translation-text {
      color: #475569;
      line-height: 1.5;
      font-size: 14px;
    }
    .reactions {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
    }
    .reaction-badge {
      display: inline-block;
      padding: 4px 10px;
      background: #fef3c7;
      border-radius: 12px;
      margin-right: 8px;
      font-size: 13px;
    }
    .footer {
      text-align: center;
      margin-top: 40px;
      padding: 20px;
      color: #94a3b8;
      font-size: 13px;
    }
    @media print {
      body { margin: 0; padding: 20px; background: white; }
      .message { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>🌍 ${roomName}</h1>
    <p>Chat Export • ${new Date().toLocaleDateString()} • ${messages.length} messages</p>
  </div>
`;

    messages.forEach(msg => {
      html += `
  <div class="message">
    <div class="message-header">
      <span class="author">${msg.author}</span>
      <span class="timestamp">${new Date(msg.timestamp).toLocaleString()}</span>
    </div>
`;

      if (options.includeOriginal) {
        html += `
    <div class="original">
      <div class="original-label">${getLanguageName(msg.sourceLang)} (Original)</div>
      <div class="original-text">${msg.originalText}</div>
    </div>
`;
      }

      if (options.includeTranslations && msg.translations && options.languages) {
        options.languages.forEach(lang => {
          if (msg.translations![lang]) {
            html += `
    <div class="translation">
      <div class="translation-label">${getLanguageName(lang)}</div>
      <div class="translation-text">${msg.translations![lang].text}</div>
    </div>
`;
          }
        });
      }

      if (msg.reactions && msg.reactions.length > 0) {
        html += `
    <div class="reactions">
`;
        msg.reactions.forEach(reaction => {
          html += `      <span class="reaction-badge">${reaction.emoji} ${reaction.count}</span>\n`;
        });
        html += `    </div>\n`;
      }

      html += `  </div>\n`;
    });

    html += `
  <div class="footer">
    <p>Exported from LingoBridge • Powered by Lingo.dev</p>
    <p>Real-time multilingual communication platform</p>
  </div>
</body>
</html>
`;

    return html;
  }

  /**
   * Download file to user's computer
   */
  static download(content: string, filename: string, mimeType: string = 'text/plain'): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Export and download in specified format
   */
  static exportChat(messages: Message[], format: 'json' | 'txt' | 'csv' | 'html', roomName: string, options?: ExportOptions): void {
    const timestamp = new Date().toISOString().slice(0, 10);
    const safeRoomName = roomName.replace(/[^a-z0-9]/gi, '_');
    
    const defaultOptions: ExportOptions = {
      format,
      includeOriginal: true,
      includeTranslations: true,
      languages: ['es', 'fr', 'de', 'hi', 'ja'],
    };

    const exportOptions = { ...defaultOptions, ...options };

    let content: string;
    let filename: string;
    let mimeType: string;

    switch (format) {
      case 'json':
        content = this.toJSON(messages, exportOptions);
        filename = `${safeRoomName}_${timestamp}.json`;
        mimeType = 'application/json';
        break;
      case 'txt':
        content = this.toText(messages, exportOptions);
        filename = `${safeRoomName}_${timestamp}.txt`;
        mimeType = 'text/plain';
        break;
      case 'csv':
        content = this.toCSV(messages, exportOptions);
        filename = `${safeRoomName}_${timestamp}.csv`;
        mimeType = 'text/csv';
        break;
      case 'html':
        content = this.toHTML(messages, exportOptions, roomName);
        filename = `${safeRoomName}_${timestamp}.html`;
        mimeType = 'text/html';
        break;
      default:
        throw new Error(`Unsupported format: ${format}`);
    }

    this.download(content, filename, mimeType);
    
    console.log(`✅ Exported ${messages.length} messages as ${format.toUpperCase()}`);
  }
}
