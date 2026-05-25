"use client";

type ApplicationViewProps = {
  content: string;
  isGenerating: boolean;
  onChange: (value: string) => void;
  onGenerate: () => void;
  onRegenerate: () => void;
  onCopy: () => void;
  onClear: () => void;
  onSaveDraft: () => void;
  hasJobAndProfile: boolean;
};

export function ApplicationView({
  content,
  isGenerating,
  onChange,
  onGenerate,
  onRegenerate,
  onCopy,
  onClear,
  onSaveDraft,
  hasJobAndProfile,
}: ApplicationViewProps) {
  return (
    <section className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="h-3">Generated Application</h2>
        {isGenerating && <span className="muted">Streaming response...</span>}
      </div>

      <div className="mt-4">
        <textarea
          className="textarea"
          style={{ minHeight: 360, width: "100%" }}
          placeholder="Your AI-generated application will appear here"
          value={content}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-accent" disabled={isGenerating || !hasJobAndProfile} onClick={onGenerate}>{isGenerating ? 'Generating...' : 'Generate'}</button>
        <button type="button" className="btn btn-primary" disabled={isGenerating || !hasJobAndProfile} onClick={onRegenerate}>Regenerate</button>
        <button type="button" className="btn btn-outline" disabled={!content.trim()} onClick={onCopy}>Copy</button>
        <button type="button" className="btn btn-outline" disabled={!content.trim()} onClick={onSaveDraft}>Save draft</button>
        <button type="button" className="btn btn-ghost" disabled={!content.trim()} onClick={onClear}>Clear</button>
      </div>
    </section>
  );
}
