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

export function ModernTemplate({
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

  const hasName = Boolean(r.name?.trim())
  const hasEmail = Boolean(r.email?.trim())
  const isCompletelyEmpty =
    !hasName &&
    !hasEmail &&
    !summary &&
    skills.length === 0 &&
    experience.length === 0 &&
    education.length === 0 &&
    extras.length === 0

  if (isCompletelyEmpty) {
    return (
      <div
        className={cn(
          "rounded-md bg-white p-8 font-sans text-sm leading-relaxed text-slate-900 shadow-sm",
          className
        )}
      >
        <p className="text-sm text-slate-500 italic">No resume content yet.</p>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "flex overflow-hidden rounded-md bg-white font-sans text-sm leading-relaxed shadow-sm",
        className
      )}
    >
      <aside className="w-1/3 space-y-6 bg-slate-800 p-6 text-slate-100">
        {(hasName || hasEmail) && (
          <div>
            {hasName && (
              <h2 className="text-xl font-bold tracking-tight text-white">{r.name}</h2>
            )}
            {hasEmail && <p className="mt-1 text-xs break-all text-slate-300">{r.email}</p>}
          </div>
        )}

        {skills.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-wider text-amber-300 uppercase">
              Skills
            </h3>
            <ul className="space-y-1">
              {skills.map((skill, index) => (
                <li key={`${skill}-${index}`} className="text-xs text-slate-100">
                  • {skill}
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>

      <main className="flex-1 space-y-5 p-6 text-slate-900">
        {summary && (
          <section>
            <h3 className="mb-3 border-b-2 border-slate-800 pb-1 text-sm font-bold tracking-wider text-slate-800 uppercase">
              Summary
            </h3>
            <p className="whitespace-pre-line text-slate-700">{summary}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section>
            <h3 className="mb-3 border-b-2 border-slate-800 pb-1 text-sm font-bold tracking-wider text-slate-800 uppercase">
              Experience
            </h3>
            <div className="space-y-3">
              {experience.map((entry, index) => {
                const headline = [entry.role, entry.company].filter(Boolean).join(" — ")
                const highlights = Array.isArray(entry.highlights)
                  ? entry.highlights.filter((h) => typeof h === "string" && h.trim())
                  : []
                return (
                  <div key={index}>
                    <div className="flex items-baseline justify-between gap-3">
                      {headline && <div className="font-semibold text-slate-900">{headline}</div>}
                      {entry.dates?.trim() && (
                        <div className="shrink-0 text-xs text-slate-500">{entry.dates}</div>
                      )}
                    </div>
                    {highlights.length > 0 && (
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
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
          <section>
            <h3 className="mb-3 border-b-2 border-slate-800 pb-1 text-sm font-bold tracking-wider text-slate-800 uppercase">
              Education
            </h3>
            <div className="space-y-2">
              {education.map((entry, index) => {
                const headline = [entry.degree, entry.field].filter(Boolean).join(", ")
                return (
                  <div key={index} className="flex items-baseline justify-between gap-3">
                    <div>
                      {headline && <div className="font-semibold text-slate-900">{headline}</div>}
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
            <h3 className="mb-3 border-b-2 border-slate-800 pb-1 text-sm font-bold tracking-wider text-slate-800 uppercase">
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
      </main>
    </div>
  )
}
