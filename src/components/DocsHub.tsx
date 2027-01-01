import { useEffect, useState } from 'react';
import { Download, FileCode2, FileText } from 'lucide-react';
import { apiRequest } from '@/lib/api';

interface DocManifestItem {
  name: string;
  type: 'svg' | 'markdown';
  exists: boolean;
  sizeKb: number;
}

interface ManifestResponse {
  files: DocManifestItem[];
  pdf: { exists: boolean; sizeKb: number; url: string };
}

export function DocsHub() {
  const [manifest, setManifest] = useState<ManifestResponse | null>(null);
  const [selected, setSelected] = useState<string>('01-executive-blueprint.md');
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<ManifestResponse>('/api/docs/manifest')
      .then((res) => setManifest(res))
      .catch(() => setManifest(null));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    apiRequest<{ name: string; content: string }>(`/api/docs/file?name=${encodeURIComponent(selected)}`)
      .then((res) => setContent(res.content))
      .catch(() => setContent('Unable to load documentation source file.'))
      .finally(() => setLoading(false));
  }, [selected]);

  const isSvg = selected.endsWith('.svg');

  return (
    <div className="rk-container py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-sky-700 dark:text-sky-400 mb-2">
            /code/documentation/
          </p>
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Product Blueprint &amp; Architecture Documentation
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Editable Markdown specifications, SVG system diagrams, and the generated vector PDF deliverable.
          </p>
        </div>

        <a
          href="/api/docs/pdf"
          className="rk-btn-primary w-fit"
        >
          <Download className="w-4 h-4" />
          Download PDF Blueprint {manifest?.pdf.sizeKb ? `(${manifest.pdf.sizeKb} KB)` : ''}
        </a>
      </div>

      <div className="grid lg:grid-cols-[290px_1fr] gap-6 items-start">
        <div className="rk-surface rounded-2xl p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-semibold text-slate-500 border-b border-slate-200 dark:border-slate-800 mb-2">
            Editable Source Files
          </div>
          {(manifest?.files || []).map((f) => {
            const active = selected === f.name;
            return (
              <button
                key={f.name}
                type="button"
                onClick={() => setSelected(f.name)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium text-left transition-colors ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {f.type === 'svg' ? (
                    <FileCode2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">{f.name}</span>
                </span>
                <span className="text-[10px] opacity-75 shrink-0 rk-tabular">{f.sizeKb} KB</span>
              </button>
            );
          })}
        </div>

        <div className="rk-surface rounded-2xl p-6 min-h-[420px]">
          <div className="text-xs font-mono text-slate-500 pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
            code/documentation/{selected}
          </div>
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading document...</div>
          ) : isSvg ? (
            <div className="space-y-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white">
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(content)}`}
                  alt={selected}
                  className="w-full h-auto"
                />
              </div>
              <details className="text-xs">
                <summary className="cursor-pointer font-semibold text-sky-600">View editable SVG source</summary>
                <pre className="mt-3 p-4 rounded-xl bg-slate-950 text-slate-200 overflow-x-auto text-[11px] leading-relaxed">
                  {content}
                </pre>
              </details>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {content}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
