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
  toSkillList,
  toTitle,
  type ResumeData,
} from "./utils"

const SIDEBAR = "#1e293b"
const SIDEBAR_WIDTH = "33%"
const ACCENT = "#fbbf24" // amber-400, matches the preview's sidebar headings

const styles = StyleSheet.create({
  page: {
    fontSize: 10,
    fontFamily: "Helvetica",
    lineHeight: 1.4,
    color: "#0f172a",
  },
  // Full-height sidebar background painted behind the columns so the color
  // spans every page (a flex column would only be as tall as its content).
  sidebarBg: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: SIDEBAR,
  },
  row: {
    flexDirection: "row",
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
    paddingVertical: 28,
    paddingHorizontal: 18,
  },
  main: {
    width: "67%",
    paddingVertical: 28,
    paddingHorizontal: 22,
  },
  name: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  sidebarContact: {
    fontSize: 8.5,
    color: "#cbd5e1",
    marginTop: 3,
  },
  sidebarLink: {
    fontSize: 8.5,
    color: "#cbd5e1",
    textDecoration: "none",
    marginTop: 2,
  },
  sidebarHeading: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: ACCENT,
    marginTop: 18,
    marginBottom: 5,
  },
  sidebarItem: {
    fontSize: 9,
    color: "#e2e8f0",
    marginBottom: 2,
  },
  mainHeading: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: SIDEBAR,
    borderBottomWidth: 1.5,
    borderBottomColor: SIDEBAR,
    paddingBottom: 2,
    marginBottom: 6,
  },
  section: {
    marginBottom: 12,
  },
  body: {
    color: "#334155",
  },
  entry: {
    marginBottom: 8,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  headline: {
    flex: 1,
    paddingRight: 8,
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
  link: {
    color: SIDEBAR,
    textDecoration: "underline",
  },
  bulletRow: {
    flexDirection: "row",
    marginTop: 2,
  },
  bullet: {
    width: 12,
    color: "#94a3b8",
  },
  bulletText: {
    flex: 1,
    color: "#334155",
  },
  extraRow: {
    flexDirection: "row",
    fontSize: 9,
    marginBottom: 2,
  },
  extraKey: {
    width: 100,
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

export function ModernPdfDocument({ data }: { data: Record<string, unknown> }) {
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

  const isEmptyResume =
    !name &&
    !email &&
    !phone &&
    !location &&
    links.length === 0 &&
    !summary &&
    skills.length === 0 &&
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
        <View fixed style={styles.sidebarBg} />
        <View style={styles.row}>
          <View style={styles.sidebar}>
            {name && <Text style={styles.name}>{name}</Text>}
            {location && <Text style={styles.sidebarContact}>{location}</Text>}
            {email && (
              <Link src={`mailto:${email}`} style={styles.sidebarLink}>
                {email}
              </Link>
            )}
            {phone && <Text style={styles.sidebarContact}>{phone}</Text>}
            {links.length > 0 && (
              <View style={{ marginTop: 4 }}>
                {links.map((entry, index) => (
                  <Link key={`${entry.url}-${index}`} src={entry.url} style={styles.sidebarLink}>
                    {entry.label}
                  </Link>
                ))}
              </View>
            )}

            {skills.length > 0 && (
              <View>
                <Text style={styles.sidebarHeading}>Skills</Text>
                {skills.map((skill, index) => (
                  <Text key={`${skill}-${index}`} style={styles.sidebarItem}>
                    • {skill}
                  </Text>
                ))}
              </View>
            )}
          </View>

          <View style={styles.main}>
            {summary && (
              <View style={styles.section}>
                <Text style={styles.mainHeading}>Summary</Text>
                <Text style={styles.body}>{summary}</Text>
              </View>
            )}

            {experience.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.mainHeading}>Experience</Text>
                {experience.map((entry, index) => {
                  const headline = [entry.role?.trim(), entry.company?.trim()]
                    .filter(Boolean)
                    .join(" — ")
                  const dates = entry.dates?.trim()
                  const highlights = Array.isArray(entry.highlights)
                    ? entry.highlights.filter((h) => typeof h === "string" && h.trim())
                    : []
                  return (
                    <View key={index} style={styles.entry} wrap={false}>
                      {(headline || dates) && (
                        <View style={styles.rowBetween}>
                          <Text style={styles.headline}>{headline}</Text>
                          {dates && <Text style={styles.dates}>{dates}</Text>}
                        </View>
                      )}
                      {highlights.length > 0 && <Bullets items={highlights} />}
                    </View>
                  )
                })}
              </View>
            )}

            {projects.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.mainHeading}>Projects</Text>
                {projects.map((project, index) => (
                  <View key={index} style={styles.entry} wrap={false}>
                    {(project.name || project.dates) && (
                      <View style={styles.rowBetween}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          {project.name &&
                            (project.link ? (
                              <Link src={project.link} style={[styles.headline, styles.link]}>
                                {project.name}
                              </Link>
                            ) : (
                              <Text style={styles.headline}>{project.name}</Text>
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
              <View style={styles.section}>
                <Text style={styles.mainHeading}>Education</Text>
                {education.map((entry, index) => {
                  const headline = [entry.degree, entry.field].filter(Boolean).join(", ")
                  const school = entry.school?.trim()
                  const dates = entry.dates?.trim()
                  return (
                    <View key={index} style={styles.entry} wrap={false}>
                      {(headline || dates) && (
                        <View style={styles.rowBetween}>
                          <Text style={styles.headline}>{headline}</Text>
                          {dates && <Text style={styles.dates}>{dates}</Text>}
                        </View>
                      )}
                      {school && <Text style={styles.body}>{school}</Text>}
                    </View>
                  )
                })}
              </View>
            )}

            {extras.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.mainHeading}>Additional</Text>
                {extras.map(([key, value]) => (
                  <View key={key} style={styles.extraRow}>
                    <Text style={styles.extraKey}>{toTitle(key)}</Text>
                    <Text style={styles.extraValue}>{renderExtraValue(value)}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </Page>
    </Document>
  )
}
