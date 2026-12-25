"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ExternalLink, Github, Link2, Presentation, Save } from "lucide-react";
import { submitProjectAction } from "@/lib/actions/submissions";
import { IDLE_STATE } from "@/lib/actions/types";
import type { PresentationType, Submission } from "@/lib/types";
import { Alert } from "@/components/state-cards";

function SubmitButton({ editable }: { editable: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending || !editable}>
      {pending ? "Saving submission…" : <><Save className="h-4 w-4" /> Save submission</>}
    </button>
  );
}

export function SubmissionForm({
  existing,
  editable,
}: {
  existing: Submission | null;
  editable: boolean;
}) {
  const [state, formAction] = useActionState(submitProjectAction, IDLE_STATE);
  const [type, setType] = useState<PresentationType>(existing?.presentation_type ?? "canva");

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Alert title="Couldn't save your submission" hint={state.hint}>{state.error}</Alert>}
      {state.ok && state.message && <Alert tone="success">{state.message}</Alert>}

      <fieldset disabled={!editable} className="space-y-6 disabled:opacity-70">
        <div>
          <legend className="label">Presentation format</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { value: "canva", label: "Canva link", icon: Link2 },
              { value: "google_slides", label: "Google Slides link", icon: Link2 },
              { value: "powerpoint", label: "PowerPoint upload", icon: Presentation },
            ].map((option) => {
              const Icon = option.icon;
              const selected = type === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium transition-all duration-200 ${
                    selected
                      ? "border-crimson-600 bg-crimson-950/60 text-white shadow-[0_0_15px_rgba(220,38,38,0.2)]"
                      : "border-ink-700 bg-ink-950/60 text-ash-300 hover:border-ink-600 hover:bg-ink-800/60"
                  }`}
                >
                  <input
                    type="radio"
                    name="presentationType"
                    value={option.value}
                    checked={selected}
                    onChange={() => setType(option.value as PresentationType)}
                    className="accent-crimson-600"
                  />
                  <Icon className="h-4 w-4 text-crimson-400" />
                  {option.label}
                </label>
              );
            })}
          </div>
        </div>

        {type === "powerpoint" ? (
          <div>
            <label className="label" htmlFor="presentationFile">PowerPoint file (.ppt / .pptx, max 20 MB)</label>
            <input
              id="presentationFile"
              name="presentationFile"
              type="file"
              accept=".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              className="field file:mr-4 file:rounded-lg file:border-0 file:bg-crimson-900 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
            />
            {existing?.presentation_type === "powerpoint" && existing.presentation_file_name && (
              <p className="mt-2 text-xs text-ash-400">
                Current file: <span className="text-white mono">{existing.presentation_file_name}</span> (upload a new file to replace it)
              </p>
            )}
          </div>
        ) : (
          <div>
            <label className="label" htmlFor="presentationUrl">
              {type === "canva" ? "Canva presentation link" : "Google Slides presentation link"}
            </label>
            <input
              id="presentationUrl"
              name="presentationUrl"
              type="url"
              required
              className="field"
              placeholder={type === "canva" ? "https://www.canva.com/design/..." : "https://docs.google.com/presentation/d/..."}
              defaultValue={existing?.presentation_type === type ? existing.presentation_url ?? "" : ""}
            />
            {existing?.presentation_url && (
              <a
                href={existing.presentation_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs text-crimson-300 hover:text-crimson-400 transition-colors duration-200"
              >
                <ExternalLink className="h-3 w-3" /> Open current presentation
              </a>
            )}
          </div>
        )}

        <div>
          <label className="label" htmlFor="repositoryUrl">GitHub repository URL</label>
          <div className="relative">
            <Github className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ash-400" />
            <input
              id="repositoryUrl"
              name="repositoryUrl"
              type="url"
              required
              className="field pl-10"
              placeholder="https://github.com/your-team/your-project"
              defaultValue={existing?.repository_url ?? ""}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-ink-700/60 pt-5">
          <SubmitButton editable={editable} />
          {!editable && <span className="text-xs text-ash-400">Editing is closed.</span>}
        </div>
      </fieldset>
    </form>
  );
}
