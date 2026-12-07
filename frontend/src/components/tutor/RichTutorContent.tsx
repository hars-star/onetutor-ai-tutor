import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

function renderInline(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-950 dark:text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-xs text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{tok}</span>;
  });
}

function CodeOrMathBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const isMath = lang === 'math' || lang === 'latex';

  return (
    <div
      className={`my-2 overflow-hidden rounded-xl border ${
        isMath
          ? 'border-purple-200 bg-gradient-to-r from-blue-50 to-purple-50 dark:border-purple-800/60 dark:from-blue-950/40 dark:to-purple-950/40'
          : 'border-slate-800 bg-slate-950 text-slate-100'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
          isMath
            ? 'border-purple-200/70 text-purple-700 dark:border-purple-800/60 dark:text-purple-300'
            : 'border-slate-800 text-slate-400'
        }`}
      >
        <span>{isMath ? 'Formula & Key Relation' : lang || 'Code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre
        className={`overflow-x-auto p-3 font-mono text-xs leading-relaxed ${
          isMath ? 'text-slate-900 dark:text-slate-100' : 'text-slate-100'
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function RichTutorContent({ content }: { content: string }) {
  // Split fenced code/math blocks first
  const blocks = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {blocks.map((block, bIdx) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          const lines = block.slice(3, -3).split('\n');
          const lang = lines[0]?.trim() || 'text';
          const code = lines.slice(1).join('\n').trim();
          return <CodeOrMathBlock key={bIdx} lang={lang} code={code} />;
        }

        return block.split('\n').map((line, lIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={`${bIdx}-${lIdx}`} className="h-1" />;

          if (trimmed.startsWith('### ')) {
            return (
              <h4
                key={`${bIdx}-${lIdx}`}
                className="pt-1 font-display text-sm font-bold text-blue-700 dark:text-blue-300"
              >
                {renderInline(trimmed.slice(4))}
              </h4>
            );
          }

          if (trimmed.startsWith('> ')) {
            return (
              <div
                key={`${bIdx}-${lIdx}`}
                className="rounded-xl border-l-4 border-purple-500 bg-purple-50/70 px-3.5 py-2 text-xs text-slate-800 dark:bg-purple-950/30 dark:text-slate-200"
              >
                {renderInline(trimmed.slice(2))}
              </div>
            );
          }

          if (trimmed.startsWith('- ') || /^\d+\.\s/.test(trimmed)) {
            return (
              <div key={`${bIdx}-${lIdx}`} className="flex gap-2 pl-1">
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {trimmed.startsWith('- ') ? '•' : trimmed.match(/^\d+\./)?.[0]}
                </span>
                <span>{renderInline(trimmed.replace(/^(-\s|\d+\.\s)/, ''))}</span>
              </div>
            );
          }

          return <p key={`${bIdx}-${lIdx}`}>{renderInline(trimmed)}</p>;
        });
      })}
    </div>
  );
}
