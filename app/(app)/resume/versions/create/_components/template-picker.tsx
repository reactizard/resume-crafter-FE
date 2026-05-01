"use client"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { RESUME_TEMPLATES, type ResumeTemplateId } from "./templates"

export function TemplatePicker({
  value,
  onChange,
}: {
  value: ResumeTemplateId
  onChange: (id: ResumeTemplateId) => void
}) {
  return (
    <ButtonGroup>
      {RESUME_TEMPLATES.map((template) => (
        <Button
          key={template.id}
          type="button"
          size="sm"
          variant={value === template.id ? "default" : "outline"}
          onClick={() => onChange(template.id)}
          title={template.description}
        >
          {template.name}
        </Button>
      ))}
    </ButtonGroup>
  )
}
