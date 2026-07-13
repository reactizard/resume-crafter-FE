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
  "mt-3 mb-1 text-xs font-bold tracking-wider text-slate-700 uppercase border-b border-slate-300"

export function CompactTemplate({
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

  const metaParts = [location, email, phone]
  const showHeader = Boolean(name || metaParts.some(Boolean) || links.length > 0)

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
        "rounded-md border border-slate-200 bg-white p-6 font-sans text-xs leading-snug text-slate-900",
        className
      )}
    >
      {showHeader && (
        <header className="border-b border-slate-400 pb-1.5">
          {name && <h2 className="text-xl font-bold text-slate-900">{name}</h2>}
          <p className="mt-0.5 text-[11px] text-slate-600">
            {[location, email, phone].filter(Boolean).join("  ·  ")}
            {links.length > 0 &&
              links.map((link, index) => (
                <span key={`${link.url}-${index}`}>
                  <span className="text-slate-400">  ·  </span>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-700 underline"
                  >
                    {link.label}
                  </a>
                </span>
              ))}
          </p>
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
            <div className="space-y-0.5">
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
          <div className="space-y-1.5">
            {experience.map((entry, index) => {
              const role = entry.role?.trim()
              const company = entry.company?.trim()
              const entryLocation = entry.location?.trim()
              const dates = entry.dates?.trim()
              const headline = [role, company].filter(Boolean).join(", ")
              const highlights = Array.isArray(entry.highlights)
                ? entry.highlights.filter((h) => typeof h === "string" && h.trim())
                : []
              return (
                <div key={index}>
                  {(headline || dates) && (
                    <div className="flex items-baseline justify-between gap-3">
                      {headline && <div className="font-semibold text-slate-900">{headline}</div>}
                      {dates && <div className="shrink-0 text-[11px] text-slate-500">{dates}</div>}
                    </div>
                  )}
                  {entryLocation && (
                    <div className="text-[11px] text-slate-500">{entryLocation}</div>
                  )}
                  {highlights.length > 0 && (
                    <ul className="mt-0.5 list-disc space-y-0 pl-4 text-slate-800">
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
          <div className="space-y-1.5">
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
                        <div className="shrink-0 text-[11px] text-slate-500">{project.dates}</div>
                      )}
                    </div>
                  )}
                  {technologies.length > 0 && (
                    <p className="text-[11px] text-slate-600">{technologies.join(", ")}</p>
                  )}
                  {highlights.length > 0 && (
                    <ul className="mt-0.5 list-disc space-y-0 pl-4 text-slate-800">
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
          <div className="space-y-1">
            {education.map((entry, index) => {
              const headline = [entry.degree, entry.field].filter(Boolean).join(", ")
              const school = entry.school?.trim()
              const dates = entry.dates?.trim()
              return (
                <div key={index} className="flex items-baseline justify-between gap-3">
                  <div>
                    {headline && <span className="font-semibold text-slate-900">{headline}</span>}
                    {school && <span className="text-slate-600"> — {school}</span>}
                  </div>
                  {dates && <div className="shrink-0 text-[11px] text-slate-500">{dates}</div>}
                </div>
              )
            })}
          </div>
        </section>
      )}

      {extras.length > 0 && (
        <section>
          <h3 className={SECTION_HEADING}>Additional</h3>
          <dl className="space-y-0.5">
            {extras.map(([key, value]) => (
              <div key={key} className="flex gap-2">
                <dt className="min-w-28 font-semibold text-slate-700">{toTitle(key)}</dt>
                <dd className="text-slate-600">{renderExtraValue(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {isEmptyResume && <p className="text-xs text-slate-500 italic">No resume content yet.</p>}
    </div>
  )
}
