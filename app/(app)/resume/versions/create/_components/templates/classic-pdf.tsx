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

const INK = "#1a1a1a"

const styles = StyleSheet.create({
  page: {
    paddingVertical: 40,
    paddingHorizontal: 48,
    fontSize: 10.5,
    fontFamily: "Times-Roman",
    lineHeight: 1.4,
    color: INK,
  },
  name: {
    fontSize: 24,
    fontFamily: "Times-Bold",
    textAlign: "center",
    letterSpacing: 1,
  },
  contact: {
    fontSize: 9.5,
    textAlign: "center",
    color: "#333333",
    marginTop: 3,
  },
  linksLine: {
    fontSize: 9.5,
    textAlign: "center",
    marginTop: 2,
  },
  link: {
    color: INK,
    textDecoration: "underline",
  },
  sep: {
    color: "#888888",
  },
  headerRule: {
    borderBottomWidth: 1.5,
    borderBottomColor: INK,
    marginTop: 8,
  },
  sectionHeading: {
    fontSize: 11,
    fontFamily: "Times-Bold",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginTop: 14,
    marginBottom: 4,
    borderBottomWidth: 0.75,
    borderBottomColor: "#999999",
    paddingBottom: 2,
  },
  body: {
    color: "#222222",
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
  bold: {
    fontFamily: "Times-Bold",
  },
  italic: {
    fontFamily: "Times-Italic",
  },
  dates: {
    fontSize: 9.5,
    fontFamily: "Times-Italic",
    color: "#555555",
  },
  tech: {
    fontSize: 9.5,
    fontFamily: "Times-Italic",
    color: "#555555",
    marginTop: 1,
  },
  bulletRow: {
    flexDirection: "row",
    marginTop: 2,
  },
  bullet: {
    width: 12,
    color: "#555555",
  },
  bulletText: {
    flex: 1,
    color: "#222222",
  },
  skillRow: {
    marginBottom: 2,
  },
  extraRow: {
    flexDirection: "row",
    fontSize: 9.5,
    marginBottom: 2,
  },
  extraKey: {
    width: 110,
    fontFamily: "Times-Bold",
    color: "#333333",
  },
  extraValue: {
    flex: 1,
    color: "#444444",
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

export function ClassicPdfDocument({ data }: { data: Record<string, unknown> }) {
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
          <Text style={styles.italic}>No resume content yet.</Text>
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
            {contactParts.length > 0 && (
              <Text style={styles.contact}>
                {contactParts.map((part, index) => (
                  <Text key={index}>
                    {index > 0 && <Text style={styles.sep}>{"  •  "}</Text>}
                    {part}
                  </Text>
                ))}
              </Text>
            )}
            {links.length > 0 && (
              <Text style={styles.linksLine}>
                {links.map((entry, index) => (
                  <Text key={`${entry.url}-${index}`}>
                    {index > 0 && <Text style={styles.sep}>{"  •  "}</Text>}
                    <Link src={entry.url} style={styles.link}>
                      {entry.label}
                    </Link>
                  </Text>
                ))}
              </Text>
            )}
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
                      <Text style={[styles.rowLeft, styles.bold]}>{role}</Text>
                      {dates && <Text style={styles.dates}>{dates}</Text>}
                    </View>
                  )}
                  {(company || entryLocation) && (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.rowLeft, styles.italic]}>{company}</Text>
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
              const entryLocation = entry.location?.trim()
              const dates = entry.dates?.trim()
              return (
                <View key={index} style={styles.entry} wrap={false}>
                  {(headline || dates) && (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.rowLeft, styles.bold]}>{headline}</Text>
                      {dates && <Text style={styles.dates}>{dates}</Text>}
                    </View>
                  )}
                  {(school || entryLocation) && (
                    <View style={styles.rowBetween}>
                      <Text style={[styles.rowLeft, styles.italic]}>{school}</Text>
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
