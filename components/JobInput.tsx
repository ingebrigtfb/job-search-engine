"use client";

import { JobDetails } from "@/lib/types";

type JobInputProps = {
  jobUrl: string;
  rawDescription: string;
  parsedJob: JobDetails | null;
  isFetching: boolean;
  onJobUrlChange: (value: string) => void;
  onRawDescriptionChange: (value: string) => void;
  onFetchFromUrl: () => void;
  onParseRawText: () => void;
};

export function JobInput({
  jobUrl,
  rawDescription,
  parsedJob,
  isFetching,
  onJobUrlChange,
  onRawDescriptionChange,
  onFetchFromUrl,
  onParseRawText,
}: JobInputProps) {
  return (
    <div className="stack">
      <section className="card card-pad">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="h-3">Job Input</h2>
            <p className="muted mt-1">Paste a URL or raw description. We&apos;ll extract the useful parts.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline" onClick={() => onJobUrlChange("")}>Clear URL</button>
            <button type="button" className="btn btn-outline" onClick={() => onRawDescriptionChange("")}>Clear text</button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 md:flex-row">
          <input className="input" placeholder="Paste job listing URL" value={jobUrl} onChange={(e) => onJobUrlChange(e.target.value)} />
          <button type="button" className="btn btn-primary" onClick={onFetchFromUrl} disabled={isFetching || !jobUrl.trim()}>{isFetching ? 'Fetching...' : 'Fetch URL'}</button>
        </div>

        <div className="mt-4">
          <textarea className="textarea" placeholder="Or paste raw job description here" value={rawDescription} onChange={(e) => onRawDescriptionChange(e.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-accent" onClick={onParseRawText} disabled={!rawDescription.trim()}>Parse details</button>
            <button type="button" className="btn btn-outline" onClick={onFetchFromUrl} disabled={!jobUrl.trim() || isFetching}>Use typed URL</button>
          </div>
        </div>
      </section>

      {parsedJob && (
        <section className="card card-pad">
          <div className="flex items-center justify-between gap-3">
            <h3 className="h-3">Parsed Job Details</h3>
            <div className="chip chip-accent">Ready for generation</div>
          </div>
          <div className="mt-3 space-y-2 text-sm ink-2">
            <p><strong>Title:</strong> {parsedJob.title}</p>
            <p><strong>Company:</strong> {parsedJob.company}</p>
            <p><strong>Required skills:</strong> {parsedJob.requiredSkills.join(', ') || 'Not detected'}</p>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <h4 className="h-3">Responsibilities</h4>
              <ul className="mt-2 list-inside list-disc text-sm ink-2">
                {parsedJob.responsibilities.length ? parsedJob.responsibilities.map((item) => <li key={item}>{item}</li>) : <li>Not detected</li>}
              </ul>
            </div>
            <div>
              <h4 className="h-3">Qualifications</h4>
              <ul className="mt-2 list-inside list-disc text-sm ink-2">
                {parsedJob.qualifications.length ? parsedJob.qualifications.map((item) => <li key={item}>{item}</li>) : <li>Not detected</li>}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
