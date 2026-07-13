import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer"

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

const NAVY = "#1f2a44"

const styles = StyleSheet.create({
  page: {
    fontSize: 10,
    fontFamily: "Helvetica",
    lineHeight: 1.45,
    color: "#0f172a",
  },
  band: {
    backgroundColor: NAVY,
    paddingVertical: 22,
    paddingHorizontal: 40,
  },
  name: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  bandContact: {
    fontSize: 9,
    color: "#cbd5e1",
    marginTop: 4,
  },
  bandLinks: {
    fontSize: 9,
    marginTop: 2,
  },
  bandLink: {
    color: "#7dd3fc",
    textDecoration: "underline",
  },
  bandSep: {
    color: "#64748b",
  },
  content: {
    paddingVertical: 20,
    paddingHorizontal: 40,
  },
  sectionHeading: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: NAVY,
    marginTop: 14,
    marginBottom: 5,
    borderBottomWidth: 0.75,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 2,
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
  role: {
    fontFamily: "Helvetica-Bold",
    color: NAVY,
  },
  company: {
    color: "#334155",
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
  link: {
    color: NAVY,
    textDecoration: "underline",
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
    fontFamily: "Helvetica-Bold",
    color: NAVY,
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
  empty: {
    padding: 40,
    fontSize: 11,
    color: "#64748b",
    fontStyle: "italic",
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

export function ProfessionalPdfDocument({ data }: { data: Record<string, unknown> }) {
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

  const contactLine = [location, email, phone].filter(Boolean).join("   ·   ")
  const showHeader = Boolean(name || contactLine || links.length > 0)

  const isEmptyResume =
    !showHeader &&
    !summary &&
    skillGroups.length === 0 &&
    experience.length === 0 &&
    projects.length === 0 &&
    education.length === 0 &&
    extras.length === 0

  if (isEmptyResume) {
    return (
      <Document>
        <Page size="A4" style={styles.page}>
          <Text style={styles.empty}>No resume content yet.</Text>
        </Page>
      </Document>
    )
  }

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {showHeader && (
          <View style={styles.band}>
            {name && <Text style={styles.name}>{name}</Text>}
            {contactLine && <Text style={styles.bandContact}>{contactLine}</Text>}
            {links.length > 0 && (
              <Text style={styles.bandLinks}>
                {links.map((entry, index) => (
                  <Text key={`${entry.url}-${index}`}>
                    {index > 0 && <Text style={styles.bandSep}>{"   ·   "}</Text>}
                    <Link src={entry.url} style={styles.bandLink}>
                      {entry.label}
                    </Link>
                  </Text>
                ))}
              </Text>
            )}
          </View>
        )}

        <View style={styles.content}>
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
                        <Text style={[styles.rowLeft, styles.role]}>{role}</Text>
                        {dates && <Text style={styles.dates}>{dates}</Text>}
                      </View>
                    )}
                    {(company || entryLocation) && (
                      <View style={styles.rowBetween}>
                        <Text style={[styles.rowLeft, styles.company]}>{company}</Text>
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
              <Text style={styles.sectionHeading}>Projects</Text>
              {projects.map((project, index) => (
                <View key={index} style={styles.entry} wrap={false}>
                  {(project.name || project.dates) && (
                    <View style={styles.rowBetween}>
                      <View style={styles.rowLeft}>
                        {project.name &&
                          (project.link ? (
                            <Link src={project.link} style={[styles.role, styles.link]}>
                              {project.name}
                            </Link>
                          ) : (
                            <Text style={styles.role}>{project.name}</Text>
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
                        <Text style={[styles.rowLeft, styles.role]}>{headline}</Text>
                        {dates && <Text style={styles.dates}>{dates}</Text>}
                      </View>
                    )}
                    {(school || entryLocation) && (
                      <View style={styles.rowBetween}>
                        <Text style={[styles.rowLeft, styles.company]}>{school}</Text>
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
        </View>
      </Page>
    </Document>
  )
}
