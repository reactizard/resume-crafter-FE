"use client"

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 11,
    fontFamily: "Helvetica",
    lineHeight: 1.5,
  },
  header: {
    marginBottom: 24,
  },
  name: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 2,
  },
  meta: {
    fontSize: 10,
    color: "#4b5563",
    marginBottom: 1,
  },
  date: {
    marginTop: 16,
    marginBottom: 24,
    fontSize: 10,
    color: "#6b7280",
  },
  body: {
    fontSize: 11,
    lineHeight: 1.6,
    color: "#111827",
  },
})

export interface CoverLetterData {
  name: string
  company: string
  jobTitle?: string
  date?: string
  body: string
}

export function CoverLetterDocument({ data }: { data: CoverLetterData }) {
  const date = data.date ?? new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.name}>{data.name}</Text>
          {data.jobTitle && <Text style={styles.meta}>{data.jobTitle}</Text>}
        </View>

        <Text style={styles.date}>{date}</Text>

        <View>
          <Text style={styles.meta}>Hiring Team, {data.company}</Text>
        </View>

        <View style={{ marginTop: 20, marginBottom: 16 }}>
          <Text style={styles.body}>{data.body}</Text>
        </View>

        <View style={{ marginTop: 24 }}>
          <Text style={styles.name}>Sincerely,</Text>
          <Text style={styles.name}>{data.name}</Text>
        </View>
      </Page>
    </Document>
  )
}
