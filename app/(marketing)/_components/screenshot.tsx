import Image, { type StaticImageData } from "next/image"

import { cn } from "@/lib/utils"

// A product screenshot that follows the theme. The hidden variant is lazy, so
// the browser never downloads it. `unoptimized` because the files are already
// sized WebP, and Vercel's free plan limits image optimization.
export function Screenshot({
  light,
  dark,
  alt,
  className,
}: {
  light: StaticImageData
  dark?: StaticImageData
  alt: string
  className?: string
}) {
  const frame = cn("h-auto w-full rounded-xl border shadow-sm", className)
  return (
    <>
      <Image src={light} alt={alt} unoptimized className={cn(frame, dark && "dark:hidden")} />
      {dark && (
        <Image src={dark} alt={alt} unoptimized className={cn(frame, "hidden dark:block")} />
      )}
    </>
  )
}
