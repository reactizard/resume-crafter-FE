"use client"

import { cn } from "@/lib/utils"
import {
  KNOWN_KEYS,
  getLinks,
  getLocation,
  getPhone,
  getSummaryText,
  isEmpty,
  renderExtraValue,
  toProjects,
  toSkillList,
  toTitle,
  type ResumeData,
} from "./utils"

const MAIN_HEADING =
  "mb-3 border-b-2 border-slate-800 pb-1 text-sm font-bold tracking-wider text-slate-800 uppercase"

export function ModernTemplate({
  data,
  className,
}: {
  data: Record<string, unknown>
  className?: string
}) {
  const r = data as ResumeData
  const name = r.name?.trim() ?? ""
  const email = r.email?.trim() ?? ""
  const phone = getPhone(data)
  const location = getLocation(data)
  const links = getLinks(data)
  const summary = getSummaryText(data)
  const skills = toSkillList(r.skills)
  const experience = Array.isArray(r.experience) ? r.experience : []
  const projects = toProjects(r.projects)
  const education = Array.isArray(r.education) ? r.education : []
  const extras = Object.entries(data).filter(
    ([key, value]) => !KNOWN_KEYS.has(key) && !isEmpty(value)
  )

  const hasSidebarContact = Boolean(name || email || phone || location || links.length > 0)
  const isCompletelyEmpty =
    !hasSidebarContact &&
    !summary &&
    skills.length === 0 &&
    experience.length === 0 &&
    projects.length === 0 &&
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
        {hasSidebarContact && (
          <div className="space-y-1">
            {name && <h2 className="text-xl font-bold tracking-tight text-white">{name}</h2>}
            {location && <p className="text-xs text-slate-300">{location}</p>}
            {email && <p className="text-xs break-all text-slate-300">{email}</p>}
            {phone && <p className="text-xs text-slate-300">{phone}</p>}
            {links.length > 0 && (
              <div className="space-y-0.5 pt-1">
                {links.map((link, index) => (
                  <a
                    key={`${link.url}-${index}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-xs break-all text-amber-300 hover:underline"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            )}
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
            <h3 className={MAIN_HEADING}>Summary</h3>
            <p className="whitespace-pre-line text-slate-700">{summary}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section>
            <h3 className={MAIN_HEADING}>Experience</h3>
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

        {projects.length > 0 && (
          <section>
            <h3 className={MAIN_HEADING}>Projects</h3>
            <div className="space-y-3">
              {projects.map((project, index) => {
                const technologies = project.technologies ?? []
                const highlights = project.highlights ?? []
                const titleNode = project.name ? (
                  project.link ? (
                    <a
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-slate-900 underline"
                    >
                      {project.name}
                    </a>
                  ) : (
                    <span className="font-semibold text-slate-900">{project.name}</span>
                  )
                ) : null
                return (
                  <div key={index}>
                    {(titleNode || project.dates) && (
                      <div className="flex items-baseline justify-between gap-3">
                        {titleNode ?? <span />}
                        {project.dates && (
                          <div className="shrink-0 text-xs text-slate-500">{project.dates}</div>
                        )}
                      </div>
                    )}
                    {technologies.length > 0 && (
                      <p className="mt-0.5 text-xs text-slate-600">{technologies.join(", ")}</p>
                    )}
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
            <h3 className={MAIN_HEADING}>Education</h3>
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
            <h3 className={MAIN_HEADING}>Additional</h3>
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
