import { Link } from '@inertiajs/react';
import { AvatarBubble } from "@/components/app-shell";
import type { ReactNode } from "react";
import type {
  ApplicationInsights,
  CandidateAtsScores,
  CandidateProfile,
} from "@/pages/applications/types";

const sectionClass = "rounded-none border border-hj-border bg-hj-card p-4 sm:p-6";

function linkedinHref(value?: string | null) {
  if (!value?.trim()) return null;
  const raw = value.trim();
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (/linkedin\.com/i.test(raw)) return `https://${raw.replace(/^\/+/, "")}`;
  return `https://www.linkedin.com/in/${raw.replace(/^\/?in\//, "")}`;
}

function formatProfileRange(start?: string | null, end?: string | null) {
  if (start && end) return `${start} – ${end}`;
  return start || end || null;
}

function ScoreBar({
  label,
  value,
}: {
  label: string;
  value?: number | null;
}) {
  if (value == null) return null;
  const pct = Math.max(0, Math.min(100, value));
  const color =
    pct >= 80 ? "bg-hj-success" : pct >= 60 ? "bg-hj-text-soft" : "bg-hj-danger";
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">
          {label}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-hj-text">
          {pct}%
        </span>
      </div>
      <div className="h-1 overflow-hidden bg-hj-border">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const MATCH_BANDS = [
  [85, "Excellent"],
  [70, "Good"],
  [50, "Fair"],
  [0, "Low"],
] as const;

function Keywords({ title, items, matched }: { title: string; items: string[]; matched?: boolean }) {
  if (!items.length) return null;
  return (
    <div className="mt-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">{title}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li
            key={item}
            className={`border px-2 py-0.5 text-[13px] ${
              matched ? "border-hj-success-border bg-hj-success-bg text-hj-success" : "border-hj-border text-hj-muted"
            }`}
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AiMatchCard({
  scores,
  insights,
  status,
  onRefresh,
}: {
  scores?: CandidateAtsScores | null;
  insights?: ApplicationInsights | null;
  status?: string;
  onRefresh: () => void;
}) {
  const score = scores?.overall_score ?? null;
  const pending = score == null && (status === "pending" || status === "pending_analysis");
  const verdict = score == null ? null : MATCH_BANDS.find(([min]) => score >= min)?.[1];

  return (
    <section className={sectionClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">AI match</h3>
          <p className="mt-1 text-[13px] text-hj-muted">Based on the CV and screening answers. Use it as a guide, not the decision.</p>
        </div>
        {score != null && (
          <p className="text-right">
            <span className="block font-display text-[32px] font-semibold leading-none tabular-nums text-hj-text">{score}</span>
            <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">{verdict} match</span>
          </p>
        )}
      </div>

      {pending ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 border border-hj-border bg-hj-elevated px-4 py-3">
          <p className="text-[14px] text-hj-text-soft">The AI is still reading this CV. It usually takes under a minute.</p>
          <button type="button" onClick={onRefresh} className="h-11 font-mono text-[12px] uppercase tracking-[0.06em] text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4">
            Refresh
          </button>
        </div>
      ) : score == null ? (
        <p className="mt-4 border border-hj-border bg-hj-elevated px-4 py-3 text-[14px] text-hj-text-soft">
          We couldn&apos;t analyse this application automatically, for example when the CV is a scanned image. Review the CV and answers yourself.
        </p>
      ) : (
        <>
          {insights?.summary && <p className="mt-4 text-[15px] leading-relaxed text-hj-text-soft">{insights.summary}</p>}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ScoreBar label="Skills match" value={scores?.skills_match} />
            <ScoreBar label="Experience match" value={scores?.experience_match} />
            <ScoreBar label="Requirements match" value={scores?.requirements_match} />
            <ScoreBar label="Screening answers" value={scores?.screening_fit} />
          </div>
          <Keywords title="Matches the job" items={insights?.matched_keywords ?? []} matched />
          <Keywords title="Missing or unclear in the CV" items={insights?.missing_keywords ?? []} />
        </>
      )}
    </section>
  );
}

type CandidateProfilePanelProps = {
  profile: CandidateProfile;
  appliedLabel?: string | null;
  jobTitle?: string | null;
  jobHref?: string | null;
  children?: ReactNode;
};

export function CandidateProfilePanel({
  profile,
  appliedLabel,
  jobTitle,
  jobHref,
  children,
}: CandidateProfilePanelProps) {
  const contact = profile.contact;
  const linkedin = linkedinHref(contact?.linkedin);
  const skills = profile.skills || [];
  const experience = profile.experience || [];
  const education = profile.education || [];
  const certifications = profile.certifications || [];
  const projects = profile.projects || [];

  return (
    <div className="space-y-4">
      <section className={sectionClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <AvatarBubble
              name={profile.name}
              className="h-14 w-14 text-[16px]"
            />
            <div>
              <h2 className="font-display text-[22px] font-semibold tracking-tight text-hj-text">
                {profile.name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-hj-muted">
                {contact?.email && (
                  <a
                    href={`mailto:${contact.email}`}
                    className="text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4"
                  >
                    {contact.email}
                  </a>
                )}
                {contact?.phone && (
                  <a
                    href={`tel:${contact.phone}`}
                    className="text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4"
                  >
                    {contact.phone}
                  </a>
                )}
                {linkedin && (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[11px] uppercase tracking-[0.06em] text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4"
                  >
                    LinkedIn
                  </a>
                )}
                {contact?.location && <span>{contact.location}</span>}
              </div>
            </div>
          </div>
          <div className="text-[13px] text-hj-muted">
            {appliedLabel && (
              <p>
                <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
                  Applied
                </span>{" "}
                <span className="font-mono text-[12px] normal-case text-hj-text">
                  {appliedLabel}
                </span>
              </p>
            )}
            {jobTitle && (
              <p className="mt-1">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
                  Job
                </span>{" "}
                {jobHref ? (
                  <Link
                    href={jobHref}
                    className="text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4"
                  >
                    {jobTitle}
                  </Link>
                ) : (
                  <span className="text-hj-text">{jobTitle}</span>
                )}
              </p>
            )}
          </div>
        </div>

        {profile.summary && (
          <div className="mt-5 border-t border-hj-border pt-5">
            <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
              Summary
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-hj-text-soft">
              {profile.summary}
            </p>
          </div>
        )}
      </section>

      {children}

      {skills.length > 0 && (
        <section className={sectionClass}>
          <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
            Skills
          </h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="border border-hj-border bg-hj-elevated px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-hj-text-soft"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <section className={sectionClass}>
          <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
            Experience
          </h3>
          <ul className="mt-4 space-y-5">
            {experience.map((item, index) => {
              const range = formatProfileRange(item.start_date, item.end_date);
              return (
                <li
                  key={`${item.company}-${item.job_title}-${index}`}
                  className="border-t border-hj-border-soft pt-5 first:border-t-0 first:pt-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[14px] font-medium text-hj-text">
                        {item.job_title}
                      </p>
                      <p className="mt-0.5 text-[13px] text-hj-text-soft">
                        {item.company}
                      </p>
                    </div>
                    {range && (
                      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">
                        {range}
                      </p>
                    )}
                  </div>
                  {(item.description || []).length > 0 && (
                    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-hj-text-soft">
                      {item.description!.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {education.length > 0 && (
        <section className={sectionClass}>
          <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
            Education
          </h3>
          <ul className="mt-4 space-y-4">
            {education.map((item, index) => {
              const range = formatProfileRange(item.start_date, item.end_date);
              return (
                <li
                  key={`${item.institution}-${item.degree}-${index}`}
                  className="flex flex-wrap items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-[14px] font-medium text-hj-text">
                      {item.degree}
                    </p>
                    <p className="mt-0.5 text-[13px] text-hj-muted">
                      {item.institution}
                    </p>
                  </div>
                  {range && (
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-hj-muted">
                      {range}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {projects.length > 0 && (
        <section className={sectionClass}>
          <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
            Projects
          </h3>
          <ul className="mt-4 space-y-4">
            {projects.map((item) => {
              const isUrl =
                Boolean(item.url) &&
                (item.url!.startsWith("http://") ||
                  item.url!.startsWith("https://"));
              return (
                <li
                  key={item.name}
                  className="border border-hj-border bg-hj-elevated px-4 py-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-[14px] font-medium text-hj-text">
                      {item.name}
                    </p>
                    {item.url &&
                      (isUrl ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-[11px] uppercase tracking-[0.06em] text-hj-text underline decoration-hj-brand decoration-2 underline-offset-4"
                        >
                          View
                        </a>
                      ) : (
                        <span className="text-[12px] text-hj-muted-2">
                          {item.url}
                        </span>
                      ))}
                  </div>
                  {item.description && (
                    <p className="mt-1.5 text-[13px] leading-relaxed text-hj-muted">
                      {item.description}
                    </p>
                  )}
                  {(item.technologies || []).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.technologies!.map((tech) => (
                        <span
                          key={tech}
                          className="border border-hj-border bg-hj-card px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-hj-text-soft"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {certifications.length > 0 && (
        <section className={sectionClass}>
          <h3 className="font-display text-lg font-semibold tracking-tight text-hj-text">
            Certifications
          </h3>
          <ul className="mt-4 space-y-3">
            {certifications.map((item) => (
              <li key={item.name} className="text-[13px]">
                <p className="font-medium text-hj-text">{item.name}</p>
                <p className="mt-0.5 text-hj-muted-2">
                  {[item.issuer, item.date].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
