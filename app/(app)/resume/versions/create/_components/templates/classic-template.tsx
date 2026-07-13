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
  toSkillGroups,
  toTitle,
  type ResumeData,
} from "./utils"

const SECTION_HEADING =
  "mt-5 mb-2 border-b border-slate-400 pb-1 text-sm font-bold tracking-[0.15em] text-slate-900 uppercase"

export function ClassicTemplate({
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
  const skillGroups = toSkillGroups(r.skills)
  const experience = Array.isArray(r.experience) ? r.experience : []
  const projects = toProjects(r.projects)
  const education = Array.isArray(r.education) ? r.education : []
  const extras = Object.entries(data).filter(
    ([key, value]) => !KNOWN_KEYS.has(key) && !isEmpty(value)
  )

  const meta = [location, email, phone].filter(Boolean).join("  •  ")
  const showHeader = Boolean(name || meta || links.length > 0)

  const isEmptyResume =
    !showHeader &&
    !summary &&
    skillGroups.length === 0 &&
    experience.length === 0 &&
    projects.length === 0 &&
    education.length === 0 &&
    extras.length === 0

  return (
    <div
      className={cn(
        "rounded-md border border-slate-200 bg-white p-10 font-serif text-sm leading-relaxed text-slate-900",
        className
      )}
    >
      {showHeader && (
        <header className="border-b-2 border-slate-800 pb-3 text-center">
          {name && <h2 className="text-3xl font-bold tracking-wide">{name}</h2>}
          {meta && <p className="mt-1 text-xs text-slate-700">{meta}</p>}
          {links.length > 0 && (
            <p className="mt-1 text-xs">
              {links.map((link, index) => (
                <span key={`${link.url}-${index}`}>
                  {index > 0 && <span className="text-slate-400">  •  </span>}
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {link.label}
                  </a>
                </span>
              ))}
            </p>
          )}
        </header>
      )}

      {summary && (
        <section>
          <h3 className={SECTION_HEADING}>Summary</h3>
          <p className="whitespace-pre-line text-slate-800">{summary}</p>
        </section>
      )}

      {skillGroups.length > 0 && (
        <section>
          <h3 className={SECTION_HEADING}>Skills and Tools</h3>
          {skillGroups.length === 1 && skillGroups[0].category === "" ? (
            <p className="text-slate-800">{skillGroups[0].items.join(", ")}</p>
          ) : (
            <div className="space-y-1">
              {skillGroups.map((group, index) => (
                <p key={`${group.category}-${index}`} className="text-slate-800">
                  {group.category && <span className="font-semibold">{group.category}: </span>}
                  {group.items.join(", ")}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      {experience.length > 0 && (
        <section>
          <h3 className={SECTION_HEADING}>Experience</h3>
          <div className="space-y-3">
            {experience.map((entry, index) => {
              const role = entry.role?.trim()
              const company = entry.company?.trim()
              const entryLocation = entry.location?.trim()
              const dates = entry.dates?.trim()
              const highlights = Array.isArray(entry.highlights)
                ? entry.highlights.filter((h) => typeof h === "string" && h.trim())
                : []
              return (
                <div key={index}>
                  {(role || dates) && (
                    <div className="flex items-baseline justify-between gap-3">
                      {role && <div className="font-semibold text-slate-900">{role}</div>}
                      {dates && <div className="shrink-0 text-xs text-slate-600 italic">{dates}</div>}
                    </div>
                  )}
                  {(company || entryLocation) && (
                    <div className="flex items-baseline justify-between gap-3">
                      {company ? <div className="text-slate-800 italic">{company}</div> : <span />}
                      {entryLocation && (
                        <div className="shrink-0 text-xs text-slate-600 italic">{entryLocation}</div>
                      )}
                    </div>
                  )}
                  {highlights.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-800">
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
          <h3 className={SECTION_HEADING}>Projects</h3>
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
                    className="font-semibold underline"
                  >
                    {project.name}
                  </a>
                ) : (
                  <span className="font-semibold">{project.name}</span>
                )
              ) : null
              return (
                <div key={index}>
                  {(titleNode || project.dates) && (
                    <div className="flex items-baseline justify-between gap-3">
                      {titleNode ?? <span />}
                      {project.dates && (
                        <div className="shrink-0 text-xs text-slate-600 italic">{project.dates}</div>
                      )}
                    </div>
                  )}
                  {technologies.length > 0 && (
                    <p className="mt-0.5 text-xs text-slate-600 italic">{technologies.join(", ")}</p>
                  )}
                  {highlights.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-800">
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
          <h3 className={SECTION_HEADING}>Education</h3>
          <div className="space-y-2">
            {education.map((entry, index) => {
              const headline = [entry.degree, entry.field].filter(Boolean).join(", ")
              const school = entry.school?.trim()
              const entryLocation = entry.location?.trim()
              const dates = entry.dates?.trim()
              return (
                <div key={index}>
                  {(headline || dates) && (
                    <div className="flex items-baseline justify-between gap-3">
                      {headline && <div className="font-semibold text-slate-900">{headline}</div>}
                      {dates && <div className="shrink-0 text-xs text-slate-600 italic">{dates}</div>}
                    </div>
                  )}
                  {(school || entryLocation) && (
                    <div className="flex items-baseline justify-between gap-3">
                      {school ? <div className="text-slate-800 italic">{school}</div> : <span />}
                      {entryLocation && (
                        <div className="shrink-0 text-xs text-slate-600 italic">{entryLocation}</div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {extras.length > 0 && (
        <section>
          <h3 className={SECTION_HEADING}>Additional</h3>
          <dl className="space-y-1">
            {extras.map(([key, value]) => (
              <div key={key} className="flex gap-2 text-xs">
                <dt className="min-w-32 font-semibold text-slate-700">{toTitle(key)}</dt>
                <dd className="text-slate-600">{renderExtraValue(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {isEmptyResume && <p className="text-sm text-slate-500 italic">No resume content yet.</p>}
    </div>
  )
}
