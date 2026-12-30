import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Privacy policy | Resume Crafter",
  description:
    "What Resume Crafter and its Chrome extension collect, why, and who it is shared with.",
}

const LAST_UPDATED = "December 30, 2026"

// next.config.ts stops Vercel builds when this is missing.
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? ""

function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground underline underline-offset-4">
      {CONTACT_EMAIL}
    </a>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="text-muted-foreground [&_strong]:text-foreground space-y-3 text-sm leading-6 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-10 px-4 py-12">
      <header className="space-y-2">
        <Link href="/" className="text-muted-foreground text-sm underline underline-offset-4">
          Resume Crafter
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Privacy policy</h1>
        <p className="text-muted-foreground text-sm">
          Covers the Resume Crafter website and Chrome extension. Last updated {LAST_UPDATED}.
        </p>
      </header>

      <Section title="What we collect">
        <ul>
          <li>
            <strong>Your account:</strong> your name, email address and Google account ID, received
            when you sign in with Google. We never see your Google password.
          </li>
          <li>
            <strong>What you add:</strong> resumes, job applications, notes, cover letters and
            interview questions you create or save.
          </li>
          <li>
            <strong>Sign-in cookie:</strong> one cookie that keeps you signed in for up to 7 days.
            We don&apos;t use advertising or analytics cookies.
          </li>
        </ul>
      </Section>

      <Section title="What the Chrome extension does">
        <ul>
          <li>
            <strong>Reads job postings.</strong> On LinkedIn, Indeed and Glassdoor, it reads the job
            title, company, location, description and page address of the posting you are viewing.
            On other sites, it reads the page only after you click the extension&apos;s icon.
          </li>
          <li>
            <strong>Checks for duplicates.</strong> When you view a job posting, it sends the
            posting&apos;s page address to Resume Crafter to see if you have already saved it. We
            don&apos;t store that address unless you save the job.
          </li>
          <li>
            <strong>Saves only when you ask.</strong> The rest of the job details are sent to your
            account only when you click save.
          </li>
          <li>
            <strong>Uses your existing sign-in.</strong> It uses the website&apos;s sign-in cookie
            and stores your extension settings in your browser.
          </li>
        </ul>
        <p>It does not record your general browsing history.</p>
      </Section>

      <Section title="How we use it">
        <p>
          We use your data only to provide Resume Crafter&apos;s features: storing your resumes and
          applications, tailoring resumes, writing cover letters, scoring matches and preparing
          interview questions. We don&apos;t sell it, use it for advertising, or use it to decide
          creditworthiness or lending.
        </p>
      </Section>

      <Section title="Who we share it with">
        <p>We share data only with the services that run Resume Crafter:</p>
        <ul>
          <li>
            <strong>Google</strong> handles sign-in.
          </li>
          <li>
            <strong>Vercel, Render and Neon</strong> host the website, server and database.
          </li>
          <li>
            <strong>Groq</strong> runs the AI features. When you use one, the resume and job text it
            needs is sent to Groq. Groq says it does not keep this text by default, but may log it
            for up to 30 days to investigate errors or abuse.
          </li>
        </ul>
        <p>We may also disclose data when the law requires it.</p>
      </Section>

      <Section title="Limited Use">
        <p>
          The use of information received from Google APIs will adhere to the{" "}
          <a
            href="https://developer.chrome.com/docs/webstore/program-policies/policies"
            className="text-foreground underline underline-offset-4"
          >
            Chrome Web Store User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </Section>

      <Section title="Keeping and deleting your data">
        <p>
          We keep your data while you have an account. You can delete resumes, applications and
          other items in the app. To delete your account and everything in it, email <ContactLink />{" "}
          from the address you sign in with. Removing the extension deletes the settings it stored
          in your browser.
        </p>
      </Section>

      <Section title="Security">
        <p>Data is encrypted in transit with HTTPS, and only you can open your items in the app.</p>
      </Section>

      <Section title="Changes and contact">
        <p>
          If this policy changes, we&apos;ll update the date above, and tell you in the product
          first if we start handling your data differently. Questions? Email <ContactLink />.
        </p>
      </Section>
    </main>
  )
}
