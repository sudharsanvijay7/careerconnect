import { useRef, useState, type KeyboardEvent } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { cn, formatBytes } from '../../utils/format';

export function TagInput({
  label,
  value,
  onChange,
  placeholder = 'Type and press Enter',
  max = 40,
  error,
}: {
  label?: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  max?: number;
  error?: string;
}) {
  const [text, setText] = useState('');

  const add = () => {
    const parts = text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase()) && next.length < max) next.push(p);
    onChange(next);
    setText('');
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div>
      {label && <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
      <div
        className={cn(
          'flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border bg-white p-1.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20',
          error ? 'border-red-400' : 'border-slate-300',
        )}
      >
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700">
            {t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          onBlur={add}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 border-0 bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-slate-400"
        />
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function FileUpload({
  label,
  accept,
  file,
  existingName,
  onChange,
  hint,
  error,
}: {
  label?: string;
  accept: string;
  file: File | null;
  existingName?: string;
  onChange: (f: File | null) => void;
  hint?: string;
  error?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-medium text-slate-700">{label}</p>}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          onChange(e.dataTransfer.files?.[0] ?? null);
        }}
        className={cn(
          'flex items-center gap-3 rounded-lg border border-dashed p-4 transition-colors',
          drag ? 'border-brand-500 bg-brand-50' : error ? 'border-red-400 bg-red-50/40' : 'border-slate-300 bg-slate-50',
        )}
      >
        <div className="rounded-lg bg-white p-2.5 text-brand-600 shadow-sm">{file || existingName ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}</div>
        <div className="min-w-0 flex-1 text-sm">
          {file ? (
            <>
              <p className="truncate font-medium text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
            </>
          ) : existingName ? (
            <>
              <p className="truncate font-medium text-slate-800">{existingName}</p>
              <p className="text-xs text-slate-500">Currently saved</p>
            </>
          ) : (
            <p className="text-slate-500">Drag &amp; drop a file here, or browse</p>
          )}
        </div>
        {file && (
          <button type="button" onClick={() => onChange(null)} aria-label="Remove selected file" className="text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          {file || existingName ? 'Replace' : 'Browse'}
        </button>
        <input
          ref={ref}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => {
            onChange(e.target.files?.[0] ?? null);
            e.target.value = '';
          }}
        />
      </div>
      {error ? <p className="mt-1.5 text-xs text-red-600">{error}</p> : hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
