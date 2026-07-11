import { redirect } from "next/navigation"

// The standalone generator was replaced by the per-application
// "Generate cover letter" drawer (opened from the Application Tracker and the
// application detail page). Keep this route pointing at the saved library so
// old links don't 404.
export default function CoverLetterIndexPage() {
  redirect("/cover-letter/library")
}
