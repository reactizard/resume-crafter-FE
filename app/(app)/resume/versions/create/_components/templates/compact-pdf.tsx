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

const INK = "#1e293b"

const styles = StyleSheet.create({
  page: {
    paddingVertical: 28,
    paddingHorizontal: 34,
    fontSize: 9,
    fontFamily: "Helvetica",
    lineHeight: 1.3,
    color: INK,
  },
  name: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  contact: {
    fontSize: 8.5,
    color: "#475569",
    marginTop: 1,
  },
  link: {
    color: "#0369a1",
    textDecoration: "underline",
  },
  sep: {
    color: "#94a3b8",
  },
  headerRule: {
    borderBottomWidth: 1,
    borderBottomColor: "#94a3b8",
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: "#334155",
    marginTop: 9,
    marginBottom: 2,
    borderBottomWidth: 0.5,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 1,
  },
  body: {
    color: "#1e293b",
  },
  entry: {
    marginBottom: 5,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  rowLeft: {
    flex: 1,
    paddingRight: 8,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  dates: {
    fontSize: 8.5,
    color: "#64748b",
  },
  subLine: {
    fontSize: 8.5,
    color: "#64748b",
  },
  tech: {
    fontSize: 8.5,
    color: "#475569",
  },
  bulletRow: {
    flexDirection: "row",
    marginTop: 1,
  },
  bullet: {
    width: 10,
    color: "#64748b",
  },
  bulletText: {
    flex: 1,
    color: "#1e293b",
  },
  skillRow: {
    marginBottom: 1,
  },
  bold: {
    fontFamily: "Helvetica-Bold",
  },
  eduRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 1,
  },
  extraRow: {
    flexDirection: "row",
    fontSize: 8.5,
    marginBottom: 1,
  },
  extraKey: {
    width: 96,
    color: "#334155",
    fontFamily: "Helvetica-Bold",
  },
  extraValue: {
    flex: 1,
    color: "#475569",
  },
  empty: {
    fontSize: 10,
    color: "#64748b",
    fontStyle: "italic",
  },
})

function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ marginTop: 1 }}>
      {items.map((item, index) => (
        <View key={index} style={styles.bulletRow} wrap={false}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  )
}

export function CompactPdfDocument({ data }: { data: Record<string, unknown> }) {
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

  const contactLine = [location, email, phone].filter(Boolean).join("  ·  ")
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
          <View>
            {name && <Text style={styles.name}>{name}</Text>}
            <Text style={styles.contact}>
              {contactLine}
              {links.map((entry, index) => (
                <Text key={`${entry.url}-${index}`}>
                  <Text style={styles.sep}>{"  ·  "}</Text>
                  <Link src={entry.url} style={styles.link}>
                    {entry.label}
                  </Link>
                </Text>
              ))}
            </Text>
            <View style={styles.headerRule} />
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
                <Text key={`${group.category}-${index}`} style={[styles.body, styles.skillRow]}>
                  {group.category && <Text style={styles.bold}>{group.category}: </Text>}
                  {group.items.join(", ")}
                </Text>
              ))
            )}
          </View>
        )}

        {experience.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Experience</Text>
            {experience.map((entry, index) => {
              const headline = [entry.role?.trim(), entry.company?.trim()]
                .filter(Boolean)
                .join(", ")
              const entryLocation = entry.location?.trim()
              const dates = entry.dates?.trim()
              const highlights = Array.isArray(entry.highlights)
                ? entry.highlights.filter((h) => typeof h === "string" && h.trim())
                : []
              return (
                <View key={index} style={styles.entry} wrap={false}>
                  {(headline || dates) && (
                    <View style={styles.rowBetween}>
                      <Text style={styles.rowLeft}>{headline}</Text>
                      {dates && <Text style={styles.dates}>{dates}</Text>}
                    </View>
                  )}
                  {entryLocation && <Text style={styles.subLine}>{entryLocation}</Text>}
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
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      {project.name &&
                        (project.link ? (
                          <Link src={project.link} style={[styles.bold, styles.link]}>
                            {project.name}
                          </Link>
                        ) : (
                          <Text style={styles.bold}>{project.name}</Text>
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
              const dates = entry.dates?.trim()
              return (
                <View key={index} style={styles.eduRow} wrap={false}>
                  <Text style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.bold}>{headline}</Text>
                    {school ? ` — ${school}` : ""}
                  </Text>
                  {dates && <Text style={styles.dates}>{dates}</Text>}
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
