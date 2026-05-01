import { MinimalTemplate } from "./minimal-template"
import { ModernTemplate } from "./modern-template"

export type ResumeTemplateId = "minimal" | "modern"

export type ResumeTemplateEntry = {
  id: ResumeTemplateId
  name: string
  description: string
  Component: React.ComponentType<{ data: Record<string, unknown>; className?: string }>
}

export const RESUME_TEMPLATES: ResumeTemplateEntry[] = [
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean single-column, ATS-friendly.",
    Component: MinimalTemplate,
  },
  {
    id: "modern",
    name: "Modern",
    description: "Two-column with sidebar accent.",
    Component: ModernTemplate,
  },
]

export const DEFAULT_TEMPLATE_ID: ResumeTemplateId = "minimal"

export { MinimalTemplate, ModernTemplate }
