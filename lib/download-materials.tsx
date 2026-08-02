import type { CoverLetter } from "@/services/cover-letter.service"
import type { JobApplication } from "@/services/job-application.service"

function sanitizeFileName(value: string) {
  return (value || "file").replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "file"
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

// True when the application (with its cover letters) has anything to download.
// Note: a list-row JobApplication won't have `resumeVersion` populated, so
// callers that only know `resumeVersionId` should fetch the full record first.
export function hasDownloadableMaterials(
  app: JobApplication,
  coverLetters: CoverLetter[]
) {
  const hasResume = Boolean(app.resumeVersionId && app.resumeVersion?.resumeData)
  const hasCover = coverLetters.some((c) => c.content?.trim())
  return hasResume || hasCover
}

// Generates PDFs for the application's materials (attached resume version +
// cover letter) and downloads them — a single PDF when only one exists, else a
// ZIP bundle. Everything heavy (@react-pdf, the template, jszip) is imported
// lazily. Returns true if something was downloaded, false if there was nothing.
export async function downloadApplicationMaterials(
  app: JobApplication,
  coverLetters: CoverLetter[]
): Promise<boolean> {
  const resumeData = app.resumeVersion?.resumeData
  const coverLetter = coverLetters[0]
  const hasResume = Boolean(app.resumeVersionId && resumeData)
  const hasCover = Boolean(coverLetter?.content?.trim())
  if (!hasResume && !hasCover) return false

  const { pdf } = await import("@react-pdf/renderer")
  const files: { name: string; blob: Blob }[] = []

  if (hasResume && resumeData) {
    // Use the default resume template's PDF document (registry-driven).
    const { RESUME_TEMPLATES, DEFAULT_TEMPLATE_ID } = await import(
      "@/app/(app)/resume/versions/create/_components/templates"
    )
    const entry =
      RESUME_TEMPLATES.find((t) => t.id === DEFAULT_TEMPLATE_ID) ?? RESUME_TEMPLATES[0]
    const ResumeDoc = await entry.loadPdf()
    const blob = await pdf(<ResumeDoc data={resumeData} />).toBlob()
    files.push({ name: "Resume.pdf", blob })
  }

  if (hasCover && coverLetter) {
    const { CoverLetterDocument } = await import(
      "@/app/(app)/cover-letter/_components/pdf-layout"
    )
    const applicantName =
      typeof resumeData?.name === "string" ? (resumeData.name as string) : ""
    const blob = await pdf(
      <CoverLetterDocument
        data={{
          name: applicantName,
          company: app.companyName,
          jobTitle: app.jobTitle,
          body: coverLetter.content,
        }}
      />
    ).toBlob()
    files.push({ name: "Cover_Letter.pdf", blob })
  }

  const base = `${sanitizeFileName(app.companyName)}_${sanitizeFileName(app.jobTitle)}`
  if (files.length === 1) {
    triggerBlobDownload(files[0].blob, `${base}_${files[0].name}`)
  } else {
    const JSZip = (await import("jszip")).default
    const zip = new JSZip()
    files.forEach((f) => zip.file(f.name, f.blob))
    const zipBlob = await zip.generateAsync({ type: "blob" })
    triggerBlobDownload(zipBlob, `${base}_materials.zip`)
  }
  return true
}
