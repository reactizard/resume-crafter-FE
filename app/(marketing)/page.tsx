import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import icon from "@/app/icon.png"
import { Button } from "@/components/ui/button"
import { CHROME_STORE_URL, CONTACT_EMAIL } from "@/lib/site"
import { Screenshot } from "./_components/screenshot"
import { TailorDemo } from "./_components/tailor-demo"
import applicationDark from "./_images/application-dark.webp"
import applicationLight from "./_images/application-light.webp"
import extensionPanel from "./_images/extension.webp"
import interviewDark from "./_images/interview-dark.webp"
import interviewLight from "./_images/interview-light.webp"
import trackerDark from "./_images/tracker-dark.webp"
import trackerLight from "./_images/tracker-light.webp"

const TITLE = "Resume Crafter: tailor your resume to every job"
const DESCRIPTION =
  "Save a job post, get suggested resume edits you approve line by line, a cover letter draft and interview questions for that role. Free."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", type: "website" },
  twitter: { card: "summary_large_image" },
}

const FAQ = [
  {
    question: "Is it really free?",
    answer:
      "Yes. There is no paid plan and we never ask for a card. AI features have a daily limit per account, which keeps the running costs low.",
  },
  {
    question: "Will the AI make things up about me?",
    answer:
      "It is told to reword and reorder what your resume already says, and not to add jobs, numbers or skills you haven't shown. AI can still get things wrong, so every edit waits for you to keep or discard it.",
  },
  {
    question: "What happens to my resume?",
    answer:
      "It is stored in your account so you can reuse it. When you use an AI feature, the text it needs is sent to Groq, the company that runs the AI model. We don't sell your data or use it for ads.",
  },
  {
    question: "Do I need the Chrome extension?",
    answer:
      "No. You can add a job by hand in the app. The extension saves you the copying and pasting on LinkedIn, Indeed and Glassdoor, and works on other job sites from its toolbar icon.",
  },
  {
    question: "Can I download my resume?",
    answer: "Yes, as a PDF. Pick from five templates before you download.",
  },
]

const container = "mx-auto w-full max-w-6xl px-4 sm:px-6"

function Step({
  title,
  children,
  image,
}: {
  title: string
  children: React.ReactNode
  image: React.ReactNode
}) {
  return (
    <li className="grid items-center gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
      <div className="space-y-4">
        <h3 className="text-2xl font-semibold tracking-tight">{title}</h3>
        <div className="text-muted-foreground space-y-4 leading-7">{children}</div>
      </div>
      <div>{image}</div>
    </li>
  )
}

export default function LandingPage() {
  return (
    <div className="bg-background">
      <header className={`${container} flex h-16 items-center justify-between gap-4`}>
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Image src={icon} alt="" width={28} height={28} unoptimized />
          Resume Crafter
        </Link>
        <Button asChild variant="outline" size="sm">
          <Link href="/login">Sign in</Link>
        </Button>
      </header>

      <main>
        <section
          className={`${container} grid gap-10 pt-8 pb-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pt-12 lg:pb-24`}
        >
          <div className="space-y-6 lg:pt-20">
            <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">
              <span className="block">Save a job.</span> Get a resume that fits it.
            </h1>
            <p className="text-muted-foreground max-w-prose text-lg leading-8">
              Resume Crafter compares your resume with the job post and suggests edits you approve
              line by line. Then it drafts your cover letter and helps you prepare for the
              interview.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/login">Get started free</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <a href="#how-it-works">See how it works</a>
              </Button>
            </div>
            <p className="text-muted-foreground text-sm">Sign in with Google. No card needed.</p>
          </div>
          <div className="-mx-4 self-start bg-indigo-600 p-4 sm:mx-0 sm:rounded-2xl sm:p-8">
            <TailorDemo />
          </div>
        </section>

        <section id="how-it-works" className="bg-muted/40 border-y py-16 lg:py-24">
          <div className={container}>
            <h2 className="mb-12 max-w-2xl text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:mb-16">
              From job post to interview, in one place
            </h2>
            <ol className="space-y-16 lg:space-y-24">
              <Step
                title="Save the job"
                image={
                  <Screenshot
                    light={extensionPanel}
                    className="max-sm:aspect-square max-sm:object-cover max-sm:object-right"
                    alt="The Chrome extension open beside a job post, with the title, company, location and description filled in"
                  />
                }
              >
                <p>
                  The Chrome extension reads the job post and fills in the title, company, location
                  and description. Check them, then save. You can also add a job by hand.
                </p>
                {CHROME_STORE_URL ? (
                  <Button asChild variant="outline">
                    <a href={CHROME_STORE_URL}>Add to Chrome</a>
                  </Button>
                ) : (
                  <p className="text-foreground text-sm font-medium">
                    Chrome extension coming soon
                  </p>
                )}
              </Step>
              <Step
                title="Tailor your resume and cover letter"
                image={
                  <Screenshot
                    light={applicationLight}
                    dark={applicationDark}
                    alt="A saved job with its tailored resume, cover letter and a resume match score listing missing keywords"
                  />
                }
              >
                <p>
                  See how well your resume matches the job and which keywords are missing. Review
                  the suggested edits, then draft a cover letter in the tone you want.
                </p>
                <p>Tailoring saves a new version, so your original stays as it was.</p>
              </Step>
              <Step
                title="Prepare for the interview"
                image={
                  <Screenshot
                    light={interviewLight}
                    dark={interviewDark}
                    alt="Interview questions based on the resume, each with topics to cover and why it may be asked"
                  />
                }
              >
                <p>
                  Get practice questions based on your resume and that job, including the gaps an
                  interviewer is likely to ask about. Each one says why it might come up and what to
                  cover.
                </p>
              </Step>
            </ol>
          </div>
        </section>

        <section className={`${container} py-16 lg:py-24`}>
          <div className="mb-8 max-w-2xl space-y-4 lg:mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              Know where every application stands
            </h2>
            <p className="text-muted-foreground text-lg leading-8">
              Track each job from saved to hired, along with the resume version you used for it.
            </p>
          </div>
          <Screenshot
            light={trackerLight}
            dark={trackerDark}
            alt="The application tracker, listing five jobs with their status, location, source and resume version"
          />
          <p className="text-muted-foreground mt-3 text-sm">Screenshots show sample data.</p>
        </section>

        <section className="bg-muted/40 border-t py-16 lg:py-24">
          <div className={`${container} grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Questions</h2>
            <div className="divide-y border-y">
              {FAQ.map(({ question, answer }) => (
                <details key={question} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                    {question}
                    <span
                      aria-hidden
                      className="text-muted-foreground text-xl leading-none transition-transform group-open:rotate-45 motion-reduce:transition-none"
                    >
                      +
                    </span>
                  </summary>
                  <p className="text-muted-foreground max-w-prose pb-5 leading-7">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-indigo-600 py-16 text-white lg:py-20">
          <div
            className={`${container} flex flex-col items-start justify-between gap-6 md:flex-row md:items-center`}
          >
            <h2 className="max-w-xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              Have a job in mind? Start with that one.
            </h2>
            <Button asChild size="lg" className="bg-white text-indigo-700 hover:bg-white/90">
              <Link href="/login">Get started free</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer
        className={`${container} text-muted-foreground flex flex-col gap-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between`}
      >
        <p>Resume Crafter is not affiliated with LinkedIn, Indeed or Glassdoor.</p>
        <nav aria-label="Footer" className="flex gap-6">
          <Link href="/privacy" className="hover:text-foreground hover:underline">
            Privacy policy
          </Link>
          {CONTACT_EMAIL && (
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-foreground hover:underline">
              Contact
            </a>
          )}
        </nav>
      </footer>
    </div>
  )
}
