import Image, { type StaticImageData } from "next/image"

import { cn } from "@/lib/utils"

// `unoptimized` because the files are already sized WebP, and Vercel's free plan
// limits image optimization.
export function Screenshot({
  src,
  alt,
  className,
}: {
  src: StaticImageData
  alt: string
  className?: string
}) {
  return (
    <Image
      src={src}
      alt={alt}
      unoptimized
      className={cn("h-auto w-full rounded-xl border shadow-sm", className)}
    />
  )
}
