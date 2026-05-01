"use client"

import { Download } from "lucide-react"
import Link from "next/link"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/services/api"
import { TemplatePicker } from "./_components/template-picker"
import {
  DEFAULT_TEMPLATE_ID,
  RESUME_TEMPLATES,
  type ResumeTemplateId,
} from "./_components/templates"

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
type JsonObject = { [key: string]: JsonValue }

type StructureResponse = {
  status: string
  data: JsonObject
  message?: string
  errors?: string[]
}

function toTitleCase(value: string) {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function isJsonObject(value: JsonValue): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isPrimitiveArray(value: JsonValue[]): value is JsonPrimitive[] {
  return value.every((item) => typeof item !== "object" || item === null)
}

function setValueAtPath(
  root: JsonObject,
  path: (string | number)[],
  nextValue: JsonValue
): JsonObject {
  if (path.length === 0) return root

  const [head, ...tail] = path
  const clonedRoot: JsonObject = structuredClone(root)

  let cursor: JsonValue = clonedRoot

  for (let index = 0; index < tail.length; index += 1) {
    const segment = path[index]
    const nextSegment = tail[index]

    if (typeof segment === "number") {
      if (!Array.isArray(cursor)) return clonedRoot
      const current = cursor[segment]
      if (current === undefined) {
        cursor[segment] = typeof nextSegment === "number" ? [] : {}
      }
      cursor = cursor[segment]
      continue
    }

    if (!isJsonObject(cursor)) return clonedRoot
    const current = cursor[segment]
    if (current === undefined) {
      cursor[segment] = typeof nextSegment === "number" ? [] : {}
    }
    cursor = cursor[segment]
  }

  const last = path[path.length - 1]

  if (typeof last === "number") {
    if (!Array.isArray(cursor)) return clonedRoot
    cursor[last] = nextValue
  } else if (isJsonObject(cursor)) {
    cursor[last] = nextValue
  }

  return clonedRoot
}

async function extractPdfText(file: File) {
  const arrayBuffer = await file.arrayBuffer()
  const pdfjs = await import("pdfjs-dist")

  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString()

  const loadingTask = pdfjs.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise
  const pages: string[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()

    const pageText = content.items
      .map((item) => {
        if (!("str" in item)) return ""
        const segment = item.str?.trim() ?? ""
        if (!segment) return ""
        return item.hasEOL ? `${segment}\n` : `${segment} `
      })
      .join("")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{2,}/g, "\n")
      .trim()

    pages.push(pageText)
  }

  return pages.join("\n")
}

export default function CreateResumeVersionPage() {
  const [isUploadingResume, setIsUploadingResume] = useState(false)
  const [versionName, setVersionName] = useState("")
  const [structuredResume, setStructuredResume] = useState<JsonObject | null>(null)
  const [pdfDownloading, setPdfDownloading] = useState(false)
  const [isPreviewMode, setIsPreviewMode] = useState(false)
  const [templateId, setTemplateId] = useState<ResumeTemplateId>(DEFAULT_TEMPLATE_ID)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const templateRef = useRef<HTMLDivElement>(null)

  const SelectedTemplate =
    RESUME_TEMPLATES.find((entry) => entry.id === templateId)?.Component ??
    RESUME_TEMPLATES[0].Component

  const handleDownloadPdf = async () => {
    if (!templateRef.current || !structuredResume) return
    setPdfDownloading(true)
    try {
      const html2pdf = (await import("html2pdf.js")).default
      const filename = `${(versionName || "resume").replace(/\s+/g, "_")}.pdf`
      await html2pdf()
        .from(templateRef.current)
        .set({
          margin: [10, 10, 10, 10],
          filename,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        })
        .save()
      toast.success("PDF downloaded")
    } catch (error) {
      console.error(error)
      toast.error("Failed to generate PDF")
    } finally {
      setPdfDownloading(false)
    }
  }

  const updateField = (path: (string | number)[], value: JsonValue) => {
    setStructuredResume((prev) => {
      if (!prev) return prev
      return setValueAtPath(prev, path, value)
    })
  }

  const renderNode = (
    label: string,
    value: JsonValue,
    path: (string | number)[],
    topLevel = false
  ): React.ReactNode => {
    if (Array.isArray(value)) {
      if (value.length === 0 || isPrimitiveArray(value)) {
        const textValue = (value as JsonPrimitive[])
          .map((item) => (item == null ? "" : String(item)))
          .join("\n")
        return (
          <div className="space-y-2" key={path.join(".")}>
            <Label>{toTitleCase(label)}</Label>
            <Textarea
              value={textValue}
              rows={Math.max(3, Math.min(10, value.length + 1))}
              onChange={(event) => {
                const next = event.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean)
                updateField(path, next)
              }}
            />
          </div>
        )
      }

      return (
        <div className="space-y-3" key={path.join(".")}>
          <Label>{toTitleCase(label)}</Label>
          {value.map((item, index) => (
            <div key={`${path.join(".")}.${index}`} className="rounded-md border p-3">
              {isJsonObject(item) ? (
                <div className="space-y-3">
                  {Object.entries(item).map(([childKey, childValue]) =>
                    renderNode(childKey, childValue, [...path, index, childKey])
                  )}
                </div>
              ) : (
                <Input
                  value={item == null ? "" : String(item)}
                  onChange={(event) => updateField([...path, index], event.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )
    }

    if (isJsonObject(value)) {
      if (topLevel) {
        return (
          <Card key={path.join(".")}>
            <CardHeader>
              <CardTitle className="text-base">{toTitleCase(label)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(value).map(([childKey, childValue]) =>
                renderNode(childKey, childValue, [...path, childKey])
              )}
            </CardContent>
          </Card>
        )
      }

      return (
        <div className="space-y-3 rounded-md border p-3" key={path.join(".")}>
          <Label>{toTitleCase(label)}</Label>
          {Object.entries(value).map(([childKey, childValue]) =>
            renderNode(childKey, childValue, [...path, childKey])
          )}
        </div>
      )
    }

    const primitiveValue = value == null ? "" : String(value)
    const isLongText = primitiveValue.length > 120 || primitiveValue.includes("\n")

    return (
      <div className="space-y-2" key={path.join(".")}>
        <Label>{toTitleCase(label)}</Label>
        {isLongText ? (
          <Textarea
            value={primitiveValue}
            rows={5}
            onChange={(event) => updateField(path, event.target.value)}
          />
        ) : (
          <Input
            value={primitiveValue}
            onChange={(event) => updateField(path, event.target.value)}
          />
        )}
      </div>
    )
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleResumeUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.type !== "application/pdf") {
      toast.error("Please upload a PDF resume.")
      return
    }

    setIsUploadingResume(true)

    try {
      const unstructuredResumeData = await extractPdfText(file)

      if (unstructuredResumeData.trim().length < 20) {
        toast.error("Uploaded resume has too little text to structure.")
        return
      }

      const response = await api<StructureResponse>("resumes/structure", {
        method: "POST",
        body: { unstructuredResumeData },
      })

      if (!response?.data || typeof response.data !== "object") {
        toast.error("Failed to structure resume data.")
        return
      }

      setStructuredResume(response.data)
      setVersionName((prev) => prev || `Imported - ${file.name.replace(/\.pdf$/i, "")}`)
      toast.success("Resume structured from backend response.")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not structure resume from uploaded PDF."
      toast.error(message)
    } finally {
      setIsUploadingResume(false)
      event.target.value = ""
    }
  }

  const handleSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!structuredResume) {
      toast.error("Upload a resume first.")
      return
    }
    toast.success("Structured resume draft saved.")
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Create Resume Version</h1>
          <p className="text-muted-foreground text-sm">
            Upload a PDF, structure it from backend, and edit dynamic fields.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/resume/versions">Back to Versions</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-medium">Upload resume PDF</p>
            <p className="text-muted-foreground text-sm">
              We extract text and send it to `/resumes/structure` for schema-driven form generation.
            </p>
          </div>
          <div className="flex w-full justify-end sm:w-auto">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handleResumeUpload}
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleUploadClick}
              disabled={isUploadingResume}
            >
              {isUploadingResume ? "Uploading..." : "Upload Resume (PDF)"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>{isPreviewMode ? "Resume Preview" : "Dynamic Form"}</CardTitle>
            <CardDescription>
              {isPreviewMode
                ? "Live template rendered from your edits."
                : "Form fields are rendered from backend structured data."}
            </CardDescription>
          </div>
          <ButtonGroup>
            <Button
              type="button"
              size="sm"
              variant={isPreviewMode ? "outline" : "default"}
              onClick={() => setIsPreviewMode(false)}
            >
              Edit
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isPreviewMode ? "default" : "outline"}
              onClick={() => setIsPreviewMode(true)}
              disabled={!structuredResume}
            >
              Preview
            </Button>
          </ButtonGroup>
        </CardHeader>
        <CardContent>
          {isPreviewMode ? (
            !structuredResume ? (
              <p className="text-muted-foreground text-sm">
                Upload a PDF to see the resume preview.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <TemplatePicker value={templateId} onChange={setTemplateId} />
                </div>
                <div className="max-h-[720px] overflow-auto rounded-md bg-slate-100 p-4">
                  <div ref={templateRef}>
                    <SelectedTemplate data={structuredResume} />
                  </div>
                </div>
                <Button
                  type="button"
                  className="w-full"
                  onClick={handleDownloadPdf}
                  disabled={pdfDownloading}
                >
                  <Download />
                  {pdfDownloading ? "Generating..." : "Download PDF"}
                </Button>
              </div>
            )
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="versionName">Version Name</Label>
                <Input
                  id="versionName"
                  value={versionName}
                  onChange={(event) => setVersionName(event.target.value)}
                  placeholder="Imported - Frontend Resume"
                  required
                />
              </div>

              {!structuredResume ? (
                <p className="text-muted-foreground text-sm">
                  Upload a resume to generate fields from backend response.
                </p>
              ) : (
                <div className="max-h-[640px] space-y-4 overflow-auto rounded-md border p-3">
                  {Object.entries(structuredResume).map(([key, value]) =>
                    renderNode(key, value, [key], true)
                  )}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={!structuredResume}>
                Save Draft Version
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
