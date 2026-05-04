"use client"

import { cn } from "@/lib/utils"

export function PdfSnapshot({
  images,
  className,
}: {
  images: string[]
  className?: string
}) {
  if (images.length === 0) {
    return (
      <p className={cn("text-muted-foreground text-sm", className)}>No preview available.</p>
    )
  }

  const showLabels = images.length > 1

  return (
    <div
      className={cn(
        "max-h-[720px] space-y-3 overflow-auto rounded-md bg-slate-100 p-3",
        className
      )}
    >
      {images.map((src, index) => (
        <figure key={index} className="space-y-1">
          {showLabels && (
            <figcaption className="text-xs font-medium text-slate-600">
              Page {index + 1} of {images.length}
            </figcaption>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`Page ${index + 1} of uploaded resume`}
            className="w-full rounded-sm bg-white shadow-sm"
          />
        </figure>
      ))}
    </div>
  )
}
