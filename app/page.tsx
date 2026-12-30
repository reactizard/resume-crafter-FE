import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function Home() {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center p-4">
      <main className="flex flex-col items-center justify-center space-y-4 text-center">
        <h1 className="text-4xl font-bold">Resume Crafter</h1>
        <p className="text-muted-foreground">Create and manage your professional resume</p>
        <Button asChild>
          <Link href="/login">Sign in</Link>
        </Button>
        <Link
          href="/privacy"
          className="text-muted-foreground text-sm underline-offset-4 hover:underline"
        >
          Privacy policy
        </Link>
      </main>
    </div>
  )
}
