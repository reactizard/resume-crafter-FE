import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer"
import type { ReactElement } from "react"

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

const ACCENT = "#075985"

const styles = StyleSheet.create({
  page: {
    paddingVertical: 36,
    paddingHorizontal: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    lineHeight: 1.45,
    color: "#0f172a",
  },
  name: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    color: ACCENT,
    marginBottom: 5,
  },
  contact: {
    fontSize: 9,
    textAlign: "center",
    color: "#334155",
    marginTop: 2,
  },
  linksLine: {
    fontSize: 9,
    textAlign: "center",
    marginTop: 3,
  },
  link: {
    color: ACCENT,
    textDecoration: "underline",
  },
  sep: {
    color: "#94a3b8",
  },
  hr: {
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    marginTop: 8,
  },
  sectionHeading: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: ACCENT,
    marginTop: 14,
    marginBottom: 5,
  },
  body: {
    color: "#1e293b",
  },
  entry: {
    marginBottom: 8,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  rowLeft: {
    flex: 1,
    paddingRight: 8,
  },
  accent: {
    color: ACCENT,
  },
  bold: {
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  dates: {
    fontSize: 9,
    color: "#64748b",
  },
  tech: {
    fontSize: 9,
    color: "#475569",
    marginTop: 1,
  },
  bulletRow: {
    flexDirection: "row",
    marginTop: 2,
  },
  bullet: {
    width: 12,
    color: "#64748b",
  },
  bulletText: {
    flex: 1,
    color: "#1e293b",
  },
  skillGroup: {
    marginBottom: 3,
  },
  skillCategory: {
    fontSize: 9,
    color: ACCENT,
  },
  extraRow: {
    flexDirection: "row",
    fontSize: 9,
    marginBottom: 2,
  },
  extraKey: {
    width: 110,
    color: "#334155",
    fontFamily: "Helvetica-Bold",
  },
  extraValue: {
    flex: 1,
    color: "#475569",
  },
})

function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ marginTop: 2 }}>
      {items.map((item, index) => (
        <View key={index} style={styles.bulletRow} wrap={false}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  )
}

export function MinimalPdfDocument({ data }: { data: Record<string, unknown> }) {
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

  const contactParts = [
    location ? <Text key="loc">{location}</Text> : null,
    email ? (
      <Link key="email" src={`mailto:${email}`} style={styles.link}>
        {email}
      </Link>
    ) : null,
    phone ? <Text key="phone">{phone}</Text> : null,
  ].filter((part): part is ReactElement => part !== null)

  const showHeader = Boolean(name || contactParts.length > 0 || links.length > 0)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {showHeader && (
          <View>
            {name && <Text style={styles.name}>{name}</Text>}
            {contactParts.length > 0 && (
              <Text style={styles.contact}>
                {contactParts.map((part, index) => (
                  <Text key={index}>
                    {index > 0 && <Text style={styles.sep}> | </Text>}
                    {part}
                  </Text>
                ))}
              </Text>
            )}
            {links.length > 0 && (
              <Text style={styles.linksLine}>
                {links.map((entry, index) => (
                  <Text key={`${entry.url}-${index}`}>
                    {index > 0 && <Text style={styles.sep}> | </Text>}
                    <Link src={entry.url} style={styles.link}>
                      {entry.label}
                    </Link>
                  </Text>
                ))}
              </Text>
            )}
            <View style={styles.hr} />
          </View>
        )}

        {summary && (
          <View>
            <Text style={styles.sectionHeading}>Summary</Text>
            <Text style={styles.body}>{summary}</Text>
          </View>
        )}

        {skillGroups.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Skills and Tools</Text>
            {skillGroups.length === 1 && skillGroups[0].category === "" ? (
              <Text style={styles.body}>{skillGroups[0].items.join(", ")}</Text>
            ) : (
              skillGroups.map((group, index) => (
                <View key={`${group.category}-${index}`} style={styles.skillGroup}>
                  {group.category && <Text style={styles.skillCategory}>{group.category}</Text>}
                  <Text style={styles.body}>{group.items.join(", ")}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {experience.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Experience</Text>
            {experience.map((entry, index) => {
              const role = entry.role?.trim()
              const company = entry.company?.trim()
              const entryLocation = entry.location?.trim()
              const dates = entry.dates?.trim()
              const highlights = Array.isArray(entry.highlights)
                ? entry.highlights.filter((h) => typeof h === "string" && h.trim())
                : []
              return (
                <View key={index} style={styles.entry} wrap={false}>
                  {(role || dates) && (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.rowLeft, styles.accent]}>{role}</Text>
                      {dates && <Text style={styles.dates}>{dates}</Text>}
                    </View>
                  )}
                  {(company || entryLocation) && (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.rowLeft, styles.bold]}>{company}</Text>
                      {entryLocation && <Text style={styles.dates}>{entryLocation}</Text>}
                    </View>
                  )}
                  {highlights.length > 0 && <Bullets items={highlights} />}
                </View>
              )
            })}
          </View>
        )}

        {projects.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Personal Project</Text>
            {projects.map((project, index) => (
              <View key={index} style={styles.entry} wrap={false}>
                {(project.name || project.dates) && (
                  <View style={styles.rowBetween}>
                    <View style={styles.rowLeft}>
                      {project.name &&
                        (project.link ? (
                          <Link src={project.link} style={[styles.accent, styles.bold, styles.link]}>
                            {project.name}
                          </Link>
                        ) : (
                          <Text style={[styles.accent, styles.bold]}>{project.name}</Text>
                        ))}
                    </View>
                    {project.dates && <Text style={styles.dates}>{project.dates}</Text>}
                  </View>
                )}
                {project.technologies && project.technologies.length > 0 && (
                  <Text style={styles.tech}>{project.technologies.join(", ")}</Text>
                )}
                {project.highlights && project.highlights.length > 0 && (
                  <Bullets items={project.highlights} />
                )}
              </View>
            ))}
          </View>
        )}

        {education.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Education</Text>
            {education.map((entry, index) => {
              const headline = [entry.degree, entry.field].filter(Boolean).join(", ")
              const school = entry.school?.trim()
              const entryLocation = entry.location?.trim()
              const dates = entry.dates?.trim()
              return (
                <View key={index} style={styles.entry} wrap={false}>
                  {(headline || dates) && (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.rowLeft, styles.accent]}>{headline}</Text>
                      {dates && <Text style={styles.dates}>{dates}</Text>}
                    </View>
                  )}
                  {(school || entryLocation) && (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.rowLeft, styles.bold]}>{school}</Text>
                      {entryLocation && <Text style={styles.dates}>{entryLocation}</Text>}
                    </View>
                  )}
                </View>
              )
            })}
          </View>
        )}

        {extras.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Additional</Text>
            {extras.map(([key, value]) => (
              <View key={key} style={styles.extraRow}>
                <Text style={styles.extraKey}>{toTitle(key)}</Text>
                <Text style={styles.extraValue}>{renderExtraValue(value)}</Text>
              </View>
            ))}
          </View>
        )}
      </Page>
    </Document>
  )
}
