import type { ComponentType } from "react"

import { ClassicTemplate } from "./classic-template"
import { CompactTemplate } from "./compact-template"
import { MinimalTemplate } from "./minimal-template"
import { ModernTemplate } from "./modern-template"
import { ProfessionalTemplate } from "./professional-template"

export type ResumeTemplateId = "minimal" | "modern" | "classic" | "professional" | "compact"

// A template is a matched pair: an on-screen preview (`Component`, React-DOM)
// and a downloadable PDF document (`loadPdf`, @react-pdf/renderer, imported
// lazily so the heavy renderer stays out of the initial bundle).
export type PdfDocumentComponent = ComponentType<{ data: Record<string, unknown> }>

export type ResumeTemplateEntry = {
  id: ResumeTemplateId
  name: string
  description: string
  Component: ComponentType<{ data: Record<string, unknown>; className?: string }>
  loadPdf: () => Promise<PdfDocumentComponent>
}

export const RESUME_TEMPLATES: ResumeTemplateEntry[] = [
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean single-column, ATS-friendly.",
    Component: MinimalTemplate,
    loadPdf: () => import("./minimal-pdf").then((m) => m.MinimalPdfDocument),
  },
  {
    id: "classic",
    name: "Classic",
    description: "Traditional single-column serif.",
    Component: ClassicTemplate,
    loadPdf: () => import("./classic-pdf").then((m) => m.ClassicPdfDocument),
  },
  {
    id: "professional",
    name: "Professional",
    description: "Single-column with a header band.",
    Component: ProfessionalTemplate,
    loadPdf: () => import("./professional-pdf").then((m) => m.ProfessionalPdfDocument),
  },
  {
    id: "compact",
    name: "Compact",
    description: "Dense single-column, fits more on a page.",
    Component: CompactTemplate,
    loadPdf: () => import("./compact-pdf").then((m) => m.CompactPdfDocument),
  },
  {
    id: "modern",
    name: "Modern",
    description: "Two-column with sidebar accent.",
    Component: ModernTemplate,
    loadPdf: () => import("./modern-pdf").then((m) => m.ModernPdfDocument),
  },
]

export const DEFAULT_TEMPLATE_ID: ResumeTemplateId = "minimal"

export { ClassicTemplate, CompactTemplate, MinimalTemplate, ModernTemplate, ProfessionalTemplate }
