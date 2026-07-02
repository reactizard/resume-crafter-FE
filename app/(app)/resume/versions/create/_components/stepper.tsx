"use client"

import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

export type StepperStep = {
  id: number
  label: string
}

export function Stepper({
  steps,
  current,
  maxVisited,
  onStepClick,
}: {
  steps: StepperStep[]
  current: number
  maxVisited: number
  onStepClick: (id: number) => void
}) {
  return (
    <ol className="flex items-start justify-between gap-2">
      {steps.map((step, index) => {
        const isCompleted = step.id < current
        const isCurrent = step.id === current
        const isClickable = step.id <= maxVisited && step.id !== current
        const isLast = index === steps.length - 1

        return (
          <li key={step.id} className="flex flex-1 items-start">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => isClickable && onStepClick(step.id)}
                disabled={!isClickable}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                  isCurrent && "border-primary bg-primary text-primary-foreground",
                  isCompleted &&
                    "border-primary bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer",
                  !isCurrent &&
                    !isCompleted &&
                    "border-muted bg-background text-muted-foreground",
                  isClickable && !isCompleted && "cursor-pointer",
                  !isClickable && !isCurrent && "cursor-not-allowed"
                )}
              >
                {isCompleted ? <Check className="size-4" /> : index + 1}
              </button>
              <span
                className={cn(
                  "text-xs font-medium",
                  isCurrent ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </div>
            {!isLast && (
              <div
                className={cn(
                  "mt-4 h-0.5 flex-1",
                  step.id < current ? "bg-primary" : "bg-muted"
                )}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}
