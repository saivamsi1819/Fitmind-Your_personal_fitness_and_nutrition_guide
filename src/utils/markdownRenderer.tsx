import React from 'react';
import { HighlightedEquipmentText } from '../components/EquipmentText';

interface MarkdownRendererProps {
  content: string;
  onEquipmentClick?: (equipmentId: string) => void;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  onEquipmentClick,
}) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];

  let currentList: { type: 'ul' | 'ol'; items: string[]; start?: number } | null = null;
  let codeBlock: { lang: string; lines: string[] } | null = null;
  let tableBuffer: string[] | null = null;

  const renderInlineText = (text: string) => renderInline(text, onEquipmentClick);

  const flushList = (keyPrefix: string) => {
    if (!currentList) return null;
    const listComponent =
      currentList.type === 'ul' ? (
        <ul
          key={`${keyPrefix}-ul`}
          className="my-3 space-y-2 pl-5 list-disc text-[#19211c] marker:text-[#1f4d36]"
        >
          {currentList.items.map((item, idx) => (
            <li key={idx} className="leading-relaxed text-[13.5px]">
              {renderInlineText(item)}
            </li>
          ))}
        </ul>
      ) : (
        <ol
          key={`${keyPrefix}-ol`}
          start={currentList.start || 1}
          className="my-3 space-y-2 pl-5 list-decimal text-[#19211c] marker:text-[#ad5733] marker:font-mono marker:font-semibold"
        >
          {currentList.items.map((item, idx) => (
            <li key={idx} className="leading-relaxed text-[13.5px]">
              {renderInlineText(item)}
            </li>
          ))}
        </ol>
      );
    currentList = null;
    return listComponent;
  };

  const parseTableCells = (row: string): string[] => {
    return row
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());
  };

  const isTableSeparator = (row: string): boolean => {
    const cleaned = row.trim().replace(/^\|/, '').replace(/\|$/, '');
    const parts = cleaned.split('|').map((c) => c.trim());
    return parts.length >= 2 && parts.every((c) => /^:?-{2,}:?$/.test(c));
  };

  const flushTable = (keyPrefix: string) => {
    if (!tableBuffer || tableBuffer.length === 0) return null;
    const rows = tableBuffer;
    tableBuffer = null;

    if (rows.length >= 2 && isTableSeparator(rows[1])) {
      const headers = parseTableCells(rows[0]);
      const bodyRows = rows.slice(2).map(parseTableCells);

      return (
        <div
          key={`${keyPrefix}-tbl`}
          className="my-4 overflow-x-auto rounded-xl border border-[#e8e1d3] bg-[#ffffff]"
        >
          <table className="w-full text-left text-xs sm:text-[13px] border-collapse">
            <thead className="bg-[#fbf8f2] border-b border-[#e8e1d3] text-[#576159] font-mono text-[10px] uppercase tracking-wider">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                    {renderInlineText(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f4efe4] text-[#19211c]">
              {bodyRows.map((cells, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#fbf8f2]/70 transition-colors">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5 align-top leading-relaxed">
                      {renderInlineText(cells[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // Not a valid markdown table — render lines as normal paragraphs
    return rows.map((r, rIdx) => (
      <p key={`${keyPrefix}-p-${rIdx}`} className="my-2 leading-relaxed text-[#19211c] text-[13.5px]">
        {renderInlineText(r)}
      </p>
    ));
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Code block detection
    if (trimmed.startsWith('```')) {
      const flushedTbl = flushTable(`pre-code-${i}`);
      if (flushedTbl) elements.push(flushedTbl);

      if (codeBlock) {
        elements.push(
          <pre
            key={`code-${i}`}
            className="my-3.5 overflow-x-auto rounded-xl bg-[#fbf8f2] p-4 font-mono text-xs text-[#19211c] border border-[#e8e1d3]"
          >
            <code>{codeBlock.lines.join('\n')}</code>
          </pre>
        );
        codeBlock = null;
      } else {
        const flushed = flushList(`pre-code-${i}`);
        if (flushed) elements.push(flushed);
        codeBlock = { lang: trimmed.slice(3).trim(), lines: [] };
      }
      continue;
    }

    if (codeBlock) {
      codeBlock.lines.push(rawLine);
      continue;
    }

    // Markdown table row detection (starts and contains pipe separators)
    const looksLikeTableRow = /^\|.*\|$/.test(trimmed) || (trimmed.includes('|') && trimmed.split('|').length >= 3);
    if (looksLikeTableRow && !trimmed.startsWith('>') && !trimmed.startsWith('- ') && !trimmed.startsWith('* ')) {
      const flushedList = flushList(`pre-tbl-${i}`);
      if (flushedList) elements.push(flushedList);
      if (!tableBuffer) tableBuffer = [];
      tableBuffer.push(trimmed);
      continue;
    } else if (tableBuffer) {
      const flushedTbl = flushTable(`tbl-${i}`);
      if (flushedTbl) {
        if (Array.isArray(flushedTbl)) elements.push(...flushedTbl);
        else elements.push(flushedTbl);
      }
    }

    // Empty lines flush list
    if (!trimmed) {
      const flushed = flushList(`empty-${i}`);
      if (flushed) elements.push(flushed);
      continue;
    }

    // Horizontal Rule: --- or ***
    if (/^(\-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      const flushed = flushList(`hr-${i}`);
      if (flushed) elements.push(flushed);
      elements.push(<hr key={`hr-${i}`} className="my-4 border-t border-[#e8e1d3]" />);
      continue;
    }

    // Safety / Callout Blockquote: > or ⚠️ or Red-Flag Reminder
    if (
      trimmed.startsWith('> ') ||
      trimmed.startsWith('⚠️') ||
      trimmed.toLowerCase().startsWith('red-flag reminder:')
    ) {
      const flushed = flushList(`callout-${i}`);
      if (flushed) elements.push(flushed);

      const alertText = trimmed.startsWith('> ') ? trimmed.slice(2) : trimmed;
      elements.push(
        <div
          key={`alert-${i}`}
          className="my-3.5 rounded-xl border-l-4 border-[#ad5733] bg-[#fff8f5] px-4 py-3 text-xs sm:text-[13px] text-[#7c2d12] leading-relaxed shadow-sm"
        >
          {renderInlineText(alertText)}
        </div>
      );
      continue;
    }

    // All-Caps Kickers / Section Headers (must contain at least 2 uppercase letters)
    if (
      /^[A-Z0-9\s&—·:/\-–]{5,}$/.test(trimmed) &&
      /[A-Z]{2,}/.test(trimmed) &&
      !trimmed.includes('.') &&
      trimmed.length < 60
    ) {
      const flushed = flushList(`kicker-${i}`);
      if (flushed) elements.push(flushed);
      elements.push(
        <div
          key={`kicker-${i}`}
          className="mt-5 mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#ad5733] flex items-center space-x-2"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#ad5733] shrink-0" />
          <span>{trimmed}</span>
        </div>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('#### ')) {
      const flushed = flushList(`h4-${i}`);
      if (flushed) elements.push(flushed);
      elements.push(
        <h5
          key={`h4-${i}`}
          className="mt-3.5 mb-1 font-sans-ui text-xs font-bold uppercase tracking-wider text-[#1f4d36]"
        >
          {renderInlineText(trimmed.slice(5).trim())}
        </h5>
      );
      continue;
    }

    if (trimmed.startsWith('### ')) {
      const flushed = flushList(`h3-${i}`);
      if (flushed) elements.push(flushed);
      elements.push(
        <h4
          key={`h3-${i}`}
          className="mt-4 mb-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#ad5733]"
        >
          {renderInlineText(trimmed.slice(4).trim())}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith('## ')) {
      const flushed = flushList(`h2-${i}`);
      if (flushed) elements.push(flushed);
      elements.push(
        <h3
          key={`h2-${i}`}
          className="mt-5 mb-2 font-serif-editorial text-lg font-bold text-[#19211c]"
        >
          {renderInlineText(trimmed.slice(3).trim())}
        </h3>
      );
      continue;
    }

    if (trimmed.startsWith('# ')) {
      const flushed = flushList(`h1-${i}`);
      if (flushed) elements.push(flushed);
      elements.push(
        <h2
          key={`h1-${i}`}
          className="mt-5 mb-2.5 font-serif-editorial text-xl font-bold text-[#19211c]"
        >
          {renderInlineText(trimmed.slice(2).trim())}
        </h2>
      );
      continue;
    }

    // Unordered List Items: - , * , •
    const ulMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (ulMatch) {
      const cleanItem = ulMatch[1].trim();
      if (!currentList || currentList.type !== 'ul') {
        const flushed = flushList(`before-ul-${i}`);
        if (flushed) elements.push(flushed);
        currentList = { type: 'ul', items: [cleanItem] };
      } else {
        currentList.items.push(cleanItem);
      }
      continue;
    }

    // Ordered List Items: 1. 2. etc. (preserve exact starting number)
    const olMatch = trimmed.match(/^(\d+)[\.\)]\s+(.*)$/);
    if (olMatch) {
      const num = parseInt(olMatch[1], 10);
      const cleanItem = olMatch[2].trim();
      if (!currentList || currentList.type !== 'ol') {
        const flushed = flushList(`before-ol-${i}`);
        if (flushed) elements.push(flushed);
        currentList = { type: 'ol', items: [cleanItem], start: num };
      } else {
        currentList.items.push(cleanItem);
      }
      continue;
    }

    // Standard paragraph line
    const flushed = flushList(`p-${i}`);
    if (flushed) elements.push(flushed);

    elements.push(
      <p key={`p-${i}`} className="my-2 leading-relaxed text-[#19211c] text-[13.5px]">
        {renderInlineText(trimmed)}
      </p>
    );
  }

  const finalTbl = flushTable('final-tbl');
  if (finalTbl) {
    if (Array.isArray(finalTbl)) elements.push(...finalTbl);
    else elements.push(finalTbl);
  }

  const finalFlushed = flushList('final');
  if (finalFlushed) elements.push(finalFlushed);

  return <div className="space-y-1 text-[#19211c] font-sans-ui break-words">{elements}</div>;
};

// Helper to render bold, italic, citations, inline code, and highlighted clickable equipment terms
function renderInline(
  text: string,
  onEquipmentClick?: (equipmentId: string) => void
): React.ReactNode {
  const regex = /(\*\*.*?\*\*|\*[^*]+?\*|`.*?`|\[\d+\])/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const renderSegmentWithEquipment = (segmentText: string, keyPrefix: string) => {
    if (!onEquipmentClick) return segmentText;
    return (
      <HighlightedEquipmentText
        key={keyPrefix}
        text={segmentText}
        onEquipmentClick={onEquipmentClick}
      />
    );
  };

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        renderSegmentWithEquipment(text.substring(lastIndex, match.index), `plain-${lastIndex}`)
      );
    }

    const chunk = match[0];
    if (chunk.startsWith('`') && chunk.endsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="rounded-md bg-[#fbf8f2] px-1.5 py-0.5 font-mono text-xs text-[#1f4d36] font-semibold border border-[#e8e1d3]"
        >
          {chunk.slice(1, -1)}
        </code>
      );
    } else if (chunk.startsWith('**') && chunk.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-[#19211c]">
          {renderSegmentWithEquipment(chunk.slice(2, -2), `bold-${match.index}`)}
        </strong>
      );
    } else if (chunk.startsWith('*') && chunk.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic text-[#576159]">
          {renderSegmentWithEquipment(chunk.slice(1, -1), `em-${match.index}`)}
        </em>
      );
    } else if (/^\[\d+\]$/.test(chunk)) {
      parts.push(
        <span
          key={match.index}
          className="inline-flex items-center px-1.5 py-0.5 rounded-md font-mono text-[11px] font-bold text-[#1f4d36] bg-[#eef4f0] border border-[#d2e3d7] mx-0.5 shadow-sm"
          title={`Evidence citation ${chunk}`}
        >
          {chunk}
        </span>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(renderSegmentWithEquipment(text.substring(lastIndex), `tail-${lastIndex}`));
  }

  return parts.length > 0 ? parts : text;
}
