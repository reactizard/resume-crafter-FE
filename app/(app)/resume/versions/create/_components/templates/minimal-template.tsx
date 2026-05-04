"use client"

import { cn } from "@/lib/utils"
import {
  KNOWN_KEYS,
  getSummaryText,
  isEmpty,
  renderExtraValue,
  toSkillList,
  toTitle,
  type ResumeData,
} from "./utils"

export function MinimalTemplate({
  data,
  className,
}: {
  data: Record<string, unknown>
  className?: string
}) {
  const r = data as ResumeData
  const summary = getSummaryText(data)
  const skills = toSkillList(r.skills)
  const experience = Array.isArray(r.experience) ? r.experience : []
  const education = Array.isArray(r.education) ? r.education : []
  const extras = Object.entries(data).filter(
    ([key, value]) => !KNOWN_KEYS.has(key) && !isEmpty(value)
  )

  const showHeader = Boolean(r.name?.trim() || r.email?.trim())

  return (
    <div
      className={cn(
        "rounded-md bg-white p-8 font-sans text-sm leading-relaxed text-slate-900 shadow-sm",
        className
      )}
    >
      {showHeader && (
        <header className="mb-5 border-b border-slate-300 pb-3">
          {r.name?.trim() && <h2 className="text-2xl font-bold tracking-tight">{r.name}</h2>}
          {r.email?.trim() && <p className="mt-1 text-xs text-slate-600">{r.email}</p>}
        </header>
      )}

      {summary && (
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Summary
          </h3>
          <p className="whitespace-pre-line text-slate-700">{summary}</p>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Skills
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {skills.map((skill, index) => (
              <span
                key={`${skill}-${index}`}
                className="rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Experience
          </h3>
          <div className="space-y-3">
            {experience.map((entry, index) => {
              const headline = [entry.role, entry.company].filter(Boolean).join(" @ ")
              const highlights = Array.isArray(entry.highlights)
                ? entry.highlights.filter((h) => typeof h === "string" && h.trim())
                : []
              return (
                <div key={index}>
                  <div className="flex items-baseline justify-between gap-3">
                    {headline && <div className="font-medium">{headline}</div>}
                    {entry.dates?.trim() && (
                      <div className="shrink-0 text-xs text-slate-500">{entry.dates}</div>
                    )}
                  </div>
                  {highlights.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                      {highlights.map((highlight, hIndex) => (
                        <li key={hIndex}>{highlight}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="mb-5">
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Education
          </h3>
          <div className="space-y-2">
            {education.map((entry, index) => {
              const headline = [entry.degree, entry.field].filter(Boolean).join(", ")
              return (
                <div key={index} className="flex items-baseline justify-between gap-3">
                  <div>
                    {headline && <div className="font-medium">{headline}</div>}
                    {entry.school?.trim() && (
                      <div className="text-xs text-slate-600">{entry.school}</div>
                    )}
                  </div>
                  {entry.dates?.trim() && (
                    <div className="shrink-0 text-xs text-slate-500">{entry.dates}</div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {extras.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold tracking-wider text-slate-700 uppercase">
            Additional
          </h3>
          <dl className="space-y-1">
            {extras.map(([key, value]) => (
              <div key={key} className="flex gap-2 text-xs">
                <dt className="min-w-32 font-medium text-slate-700">{toTitle(key)}</dt>
                <dd className="text-slate-600">{renderExtraValue(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {!showHeader &&
        !summary &&
        skills.length === 0 &&
        experience.length === 0 &&
        education.length === 0 &&
        extras.length === 0 && (
          <p className="text-sm text-slate-500 italic">No resume content yet.</p>
        )}
    </div>
  )
}
