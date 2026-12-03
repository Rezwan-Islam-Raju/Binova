
import { useSearchParams } from '@/config/useSearchParams';
import { useParams } from '@/config/useParams';
import { Link } from '@inertiajs/react';
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { AppShell, StatusPill } from "@/components/app-shell";
import { AiMatchCard, CandidateProfilePanel } from "@/components/candidate-profile-panel";
import { CandidateEmailDialog, prepareCandidateEmail, type CandidateEmailDraft } from "@/components/candidate-email-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { InterviewsPanel } from "@/components/interviews-panel";
import { ApiError } from "@/lib/api-client";
import { toastError, toastSuccess } from "@/lib/toast";
import { formatDateTime, statusLabel } from "@/lib/format";
import { ApplicationDetailSkeleton } from "@/components/skeleton";
import type { ApplicationItem, ApplicationMailLog, ApplicationStatusAction } from '../types';
import {
  addApplicationNote,
  getApplication,
  hireApplication,
  listApplicationMailLogs,
  rejectApplication,
  restoreApplication,
  selectApplication,
  shortlistApplication,
} from '../api';
import { templateTypeLabel } from '../../settings/mail-templates/api';
import { SubmitButton, inlineLinkClass, textareaClass } from "@/components/ui";

const FIT_LABELS = {
  strong: ["Strong fit", "border-hj-success-border bg-hj-success-bg text-hj-success"],
  partial: ["Partial fit", "border-hj-brand-border bg-hj-brand-bg text-hj-text"],
  weak: ["Weak fit", "border-hj-danger-border bg-hj-danger-bg text-hj-danger-soft"],
} as const;

const sameText = (a?: string | null, b?: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

const PIPELINE = [
  "received",
  "shortlisted",
  "interview",
  "selected",
  "hired",
] as const;

function actionButtonClass(action: ApplicationStatusAction) {
  if (action === "reject") {
    return "border border-hj-danger-border text-hj-danger hover:bg-hj-danger-bg";
  }
  if (action === "hire" || action === "select" || action === "shortlist") {
    return "bg-hj-brand text-hj-paper-ink hover:bg-hj-brand-hover";
  }
  return "border border-hj-text/20 text-hj-text hover:border-hj-text/40";
}

function formatAnswer(answer: unknown) {
  if (answer == null) return "—";
  if (typeof answer === "boolean") return answer ? "Yes" : "No";
  if (Array.isArray(answer)) return answer.join(", ");
  return String(answer);
}

function fallbackCandidateProfile(app: ApplicationItem) {
  return {
    name: app.name,
    contact: {
      email: app.email,
      phone: app.phone,
      linkedin: null,
      location: null,
    },
    summary: null,
    skills: [],
    experience: [],
    education: [],
    certifications: [],
    projects: [],
    ats_scores: {
      overall_score: app.ats_score ?? null,
      experience_year: app.experience_years ?? null,
    },
  };
}

function PipelineSteps({ status }: { status: string }) {
  const currentIndex = PIPELINE.indexOf(
    status as (typeof PIPELINE)[number],
  );

  return (
    <div className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
          Pipeline
        </h3>
        <StatusPill status={status} />
      </div>
      <div className="flex flex-wrap gap-2">
        {PIPELINE.map((step, index) => {
          const done = currentIndex > index;
          const active = currentIndex === index;
          return (
            <span
              key={step}
              className={`border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] ${
                active
                  ? "border-hj-brand text-hj-text"
                  : done
                    ? "border-hj-success-border bg-hj-success-bg text-hj-success"
                    : "border-hj-border text-hj-muted"
              }`}
            >
              {statusLabel(step)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function ApplicationDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const applicationId = Number(params.id);
  const [autoSchedule, setAutoSchedule] = useState(() => searchParams.get("schedule") === "1");
  const [app, setApp] = useState<ApplicationItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [noteOpen, setNoteOpen] = useState(false);
  const [noteAction, setNoteAction] = useState<ApplicationStatusAction | null>(
    null,
  );
  const [noteText, setNoteText] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [shortlistConfirmOpen, setShortlistConfirmOpen] = useState(false);
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [mailLogs, setMailLogs] = useState<ApplicationMailLog[]>([]);
  const [emailDraft, setEmailDraft] = useState<CandidateEmailDraft | null>(null);

  const load = useCallback(async () => {
    if (!Number.isFinite(applicationId)) {
      setError("Invalid application id.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [data, logs] = await Promise.all([
        getApplication(applicationId),
        listApplicationMailLogs(applicationId),
      ]);
      setApp(data);
      setMailLogs(logs);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not load this application.",
      );
      setMailLogs([]);
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (app) setAutoSchedule(false);
  }, [app]);

  async function runStatusAction(
    action: ApplicationStatusAction,
    note?: string,
  ) {
    if (!app) return;
    const previous = app.status;
    setBusy(true);
    try {
      let updated = app;
      if (action === "shortlist")
        updated = await shortlistApplication(app.id, note);
      if (action === "select") updated = await selectApplication(app.id, note);
      if (action === "hire") updated = await hireApplication(app.id, note);
      if (action === "reject") updated = await rejectApplication(app.id, note);
      if (action === "restore") updated = await restoreApplication(app.id, note);
      setShortlistConfirmOpen(false);
      setRejectConfirmOpen(false);
      const fresh = await getApplication(updated.id);
      setApp(fresh);
      const emailed = "email_sent" in updated && updated.email_sent;
      toastSuccess(
        emailed
          ? `${fresh.name} moved to ${statusLabel(fresh.status)}. We emailed them.`
          : `${fresh.name} moved to ${statusLabel(fresh.status)}.`,
      );
      if (!emailed) void prepareCandidateEmail(fresh, { action, from: previous }).then(setEmailDraft);
    } catch (err) {
      if (!(err instanceof ApiError)) toastError("Could not update application status.");
    } finally {
      setBusy(false);
    }
  }

  function requestAction(action: ApplicationStatusAction) {
    if (action === "shortlist") {
      setShortlistConfirmOpen(true);
      return;
    }
    if (action === "reject") {
      setRejectConfirmOpen(true);
      return;
    }
    if (action === "restore") {
      void runStatusAction(action);
      return;
    }

    setNoteAction(action);
    setNoteText("");
    setNoteOpen(true);
  }

  async function confirmNoteAction(e: FormEvent) {
    e.preventDefault();
    if (!noteAction) return;
    await runStatusAction(noteAction, noteText.trim() || undefined);
    setNoteOpen(false);
    setNoteAction(null);
  }

  async function onAddInternalNote(e: FormEvent) {
    e.preventDefault();
    if (!app || !internalNote.trim()) return;
    setSavingNote(true);
    try {
      await addApplicationNote(app.id, internalNote.trim());
      setInternalNote("");
      toastSuccess("Note added.");
      const fresh = await getApplication(app.id);
      setApp(fresh);
    } catch (err) {
      if (!(err instanceof ApiError)) toastError("Could not add note.");
    } finally {
      setSavingNote(false);
    }
  }

  const actions = app?.available_actions.map((item) => item.action) ?? [];
  const actionLabel = (action: string) =>
    app?.available_actions.find((item) => item.action === action)?.label ?? action;
  const candidateEmail = app
    ? app.profile?.contact?.email || app.email
    : "";
  const matchCard = app ? (
    <AiMatchCard
      scores={(app.profile ?? fallbackCandidateProfile(app)).ats_scores}
      insights={app.insights}
      status={app.analysis_status}
      onRefresh={() => {
        getApplication(app.id).then(setApp).catch(() => undefined);
      }}
    />
  ) : null;

  return (
    <AppShell
      title={app?.name || "Application"}
      subtitle={
        app?.job?.title
          ? `Applied for ${app.job.title}`
          : "Candidate application details"
      }
      actions={
        app ? (
          <>
            {app.resume_url && (
              <a
                href={app.resume_url}
                target="_blank"
                rel="noreferrer"
                className="flex h-10 items-center rounded-none border border-hj-text/20 px-4 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text transition hover:border-hj-text/40"
              >
                Resume
              </a>
            )}
            {actions.map((action) => (
              <button
                key={action}
                type="button"
                disabled={busy}
                onClick={() => requestAction(action)}
                className={`h-10 rounded-none px-4 font-mono text-[12px] uppercase tracking-[0.06em] transition disabled:opacity-60 ${actionButtonClass(action)}`}
              >
                {actionLabel(action)}
              </button>
            ))}
          </>
        ) : null
      }
    >
      <Link href={route("applications.index")} className={`${inlineLinkClass} mb-2 inline-flex h-11 items-center`}>
        ← All applications
      </Link>

      {loading && <ApplicationDetailSkeleton />}

      {error && (
        <div className="mb-4 rounded-none border border-hj-danger-border bg-hj-danger-bg px-4 py-3 text-[13px] text-hj-danger-soft">
          {error}
        </div>
      )}


      {!loading && app && (
        <div className="grid grid-cols-1 gap-4 [overflow-wrap:anywhere] xl:grid-cols-[minmax(0,1fr)_clamp(20rem,28vw,28rem)] xl:gap-6">
          <div className="min-w-0 space-y-4 [&_li]:max-w-prose [&_p]:max-w-prose">
            <CandidateProfilePanel
              profile={app.profile ?? fallbackCandidateProfile(app)}
              appliedLabel={formatDateTime(app.applied_at || app.created_at)}
              jobTitle={app.job?.title}
              jobHref={app.job?.id ? route("jobs.show", app.job.id) : null}
            >
              {matchCard}
            </CandidateProfilePanel>
          </div>

          <aside className="min-w-0 space-y-4">
            <PipelineSteps status={app.status} />

            <div className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
              <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
                Quick actions
              </h3>
              <div className="mt-3 flex flex-col gap-2">
                {actions.length === 0 && (
                  <p className="text-[13px] text-hj-muted-2">
                    No pipeline actions available for this status.
                  </p>
                )}
                {actions.map((action) => (
                  <button
                    key={action}
                    type="button"
                    disabled={busy}
                    onClick={() => requestAction(action)}
                    className={`h-10 rounded-none px-4 font-mono text-[12px] uppercase tracking-[0.06em] transition disabled:opacity-60 ${actionButtonClass(action)}`}
                  >
                    {actionLabel(action)}
                  </button>
                ))}
                {app.can_schedule_interview && (
                  <p className="mt-1 text-[12px] leading-relaxed text-hj-muted-2">
                    Use <span className="text-hj-text">Schedule interview</span>{" "}
                    in Interviews to move this candidate into the interview
                    stage.
                  </p>
                )}
              </div>
            </div>

            {app.other_applications?.length ? (
              <section className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
                <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
                  Other applications
                </h3>
                <p className="mt-1 text-[12px] text-hj-muted-2">
                  {app.name} also applied to these jobs at your company.
                </p>
                <ul className="mt-3 space-y-2">
                  {app.other_applications.map((other) => (
                    <li key={other.id}>
                      <Link
                        href={route("applications.show", other.id)}
                        className="flex items-center justify-between gap-3 border border-hj-border bg-hj-elevated px-3.5 py-3 transition hover:border-hj-text/40"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] text-hj-text">
                            {other.job?.title || "Unknown job"}
                          </span>
                          <span className="block text-[12px] text-hj-muted-2">
                            Applied {formatDateTime(other.applied_at)}
                            {other.ats_score != null ? ` · ${other.ats_score}% match` : ""}
                          </span>
                        </span>
                        <StatusPill status={other.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <div className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
              <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
                Send Email
              </h3>
              <p className="mt-1 text-[12px] text-hj-muted-2">
                Compose a message to {candidateEmail || "this candidate"}
              </p>
              <button
                type="button"
                onClick={() => app && void prepareCandidateEmail(app).then(setEmailDraft)}
                className="mt-3 h-10 w-full rounded-none bg-hj-brand px-4 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover"
              >
                Send Email
              </button>
            </div>

            <section className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
              <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
                Emails sent
              </h3>
              {mailLogs.length === 0 ? (
                <p className="mt-3 text-[13px] text-hj-muted-2">
                  No emails sent yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {mailLogs.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-none border border-hj-border bg-hj-elevated px-3.5 py-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] font-medium text-hj-text">
                          {item.subject}
                        </p>
                        <span className="text-[11px] text-hj-muted-3">
                          {item.template_type
                            ? templateTypeLabel(item.template_type)
                            : "Email"}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-hj-muted-2">
                        To {item.to}
                        {item.sent_at ? ` · ${formatDateTime(item.sent_at)}` : ""}
                        {item.sent_by?.name ? ` · ${item.sent_by.name}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
              <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
                Screening answers
              </h3>
              {(app.answers || []).length === 0 ? (
                <p className="mt-3 text-[13px] text-hj-muted-2">
                  No answers submitted.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {(app.answers || []).map((item) => {
                    const evaluation = app.insights?.screening.find((entry) => sameText(entry.question, item.question?.question));
                    const fit = evaluation && evaluation.fit !== "unknown" ? FIT_LABELS[evaluation.fit] : null;
                    return (
                      <li
                        key={item.id}
                        className="rounded-none border border-hj-border bg-hj-elevated px-3.5 py-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13px] text-hj-muted-2">
                            {item.question?.question || "Question"}
                          </p>
                          {fit && (
                            <span className={`shrink-0 border px-1.5 py-0.5 text-[11px] ${fit[1]}`}>{fit[0]}</span>
                          )}
                        </div>
                        <p className="mt-1 text-[14px] text-hj-text">
                          {formatAnswer(item.answer)}
                        </p>
                        {evaluation?.notes && (
                          <p className="mt-1.5 text-[13px] text-hj-muted">AI: {evaluation.notes}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <InterviewsPanel
              applicationId={app.id}
              candidate={app.name}
              canSchedule={app.can_schedule_interview}
              autoOpenSchedule={autoSchedule}
              onApplicationChanged={() => {
                void load();
              }}
            />

            <section className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
              <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
                Internal notes
              </h3>
              <p className="mt-1 text-[12px] text-hj-muted-2">
                Visible only to your company team — not sent to the candidate.
              </p>

              <form onSubmit={onAddInternalNote} className="mt-3 space-y-3">
                <textarea
                  rows={3}
                  aria-label="Internal note"
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  className={textareaClass}
                  placeholder="Add a private note…"
                />
                <div className="flex justify-end">
                  <SubmitButton
                    processing={savingNote}
                    processingLabel="Saving…"
                    disabled={!internalNote.trim()}
                    className="h-9 rounded-none bg-hj-brand px-3.5 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover disabled:opacity-60"
                  >
                    Add note
                  </SubmitButton>
                </div>
              </form>

              {(app.notes || []).length === 0 ? (
                <p className="mt-3 text-[13px] text-hj-muted-2">
                  No internal notes yet.
                </p>
              ) : (
                <ul className="mt-4 space-y-3 border-t border-hj-border-soft pt-4">
                  {(app.notes || []).map((item) => (
                    <li
                      key={item.id}
                      className="rounded-none border border-hj-border bg-hj-elevated px-3.5 py-3"
                    >
                      <p className="whitespace-pre-wrap text-[13px] text-hj-text">
                        {item.note}
                      </p>
                      <p className="mt-2 text-[11px] text-hj-muted-3">
                        {item.user?.name || "Team member"}
                        {" · "}
                        {formatDateTime(item.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-none border border-hj-border bg-hj-card p-4 sm:p-5">
              <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
                Status history
              </h3>
              {(app.status_histories || []).length === 0 ? (
                <p className="mt-3 text-[13px] text-hj-muted-2">
                  No status changes yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {(app.status_histories || []).map((item) => (
                    <li
                      key={item.id}
                      className="border-t border-hj-border-soft pt-3 first:border-t-0 first:pt-0"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <StatusPill status={item.status} />
                        <p className="text-[11px] text-hj-muted-2">
                          {formatDateTime(item.created_at)}
                        </p>
                      </div>
                      {item.note && (
                        <p className="mt-2 text-[12px] text-hj-muted">
                          {item.note}
                        </p>
                      )}
                      {item.changed_by?.name && (
                        <p className="mt-1 text-[11px] text-hj-muted-3">
                          by {item.changed_by.name}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      )}

      {noteOpen && noteAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-hj-overlay px-4">
          <form
            onSubmit={confirmNoteAction}
            className="w-full max-w-md rounded-none border border-hj-border bg-hj-card p-6"
          >
            <h3 className="font-display text-xl font-semibold tracking-tight text-hj-text">
              {actionLabel(noteAction)} {app?.name}?
            </h3>
            <p className="mt-2 text-[13px] text-hj-muted">
              Optional note for your team / email templates.
            </p>
            <textarea
              rows={4}
              aria-label="Note"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              className={`mt-4 ${textareaClass}`}
              placeholder="Optional note…"
            />
            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setNoteOpen(false)}
                className="h-10 rounded-none border border-hj-text/20 px-4 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text transition hover:border-hj-text/40"
              >
                Cancel
              </button>
              <SubmitButton
                processing={busy}
                processingLabel="Updating…"
                className="h-10 rounded-none bg-hj-brand px-4 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-paper-ink transition hover:bg-hj-brand-hover"
              >
                Confirm {actionLabel(noteAction).toLowerCase()}
              </SubmitButton>
            </div>
          </form>
        </div>
      )}

      {emailDraft && (
        <CandidateEmailDialog
          draft={emailDraft}
          onClose={() => setEmailDraft(null)}
          onSent={() => app && void listApplicationMailLogs(app.id).then(setMailLogs)}
        />
      )}

      <ConfirmDialog
        open={shortlistConfirmOpen && Boolean(app)}
        title="Move to Short List?"
        description={
          app
            ? `Add “${app.name}” to the Short List for ${app.job?.title || "this job"}?`
            : ""
        }
        confirmLabel="Short List"
        busy={busy}
        onConfirm={() => void runStatusAction("shortlist")}
        onCancel={() => {
          if (!busy) setShortlistConfirmOpen(false);
        }}
      />

      <ConfirmDialog
        open={rejectConfirmOpen && Boolean(app)}
        title="Reject applicant?"
        description={
          app
            ? `Reject “${app.name}” for ${app.job?.title || "this job"}? This moves them out of the active pipeline.`
            : ""
        }
        confirmLabel="Reject"
        danger
        busy={busy}
        onConfirm={() => void runStatusAction("reject")}
        onCancel={() => {
          if (!busy) setRejectConfirmOpen(false);
        }}
      />
    </AppShell>
  );
}

export default function ApplicationDetailPage() {
  return (
    <Suspense fallback={<ApplicationDetailSkeleton />}>
      <ApplicationDetailContent />
    </Suspense>
  );
}
