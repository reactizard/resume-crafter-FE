// app/cover-letter/page.tsx
"use client"

import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { BorderBeam } from "@/components/ui/border-beam"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { api } from "@/services/api"
import { pdf } from "@react-pdf/renderer"
import { ChevronDownIcon, Copy, Download, FileSpreadsheet, Pencil, Save, X } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { CoverLetterDocument } from "./_components/pdf-layout"

const Tone = {
  professional: "Professional",
  confident: "Confident & Modern",
  warm: "Warm & Approachable",
  concise: "Concise & Direct",
  friendly: "Friendly & Approachable",
  formal: "Formal & Professional",
  creative: "Creative & Engaging",
}

export default function CoverLetterGenerator() {
  const [formData, setFormData] = useState({
    name: "",
    jobTitle: "",
    company: "",
    jobDescription: "",
    yearsExperience: "2–4",
    keyAchievement: "",
    tone: Tone.professional,
  })

  const [letter, setLetter] = useState("")
  const [editedLetter, setEditedLetter] = useState("")
  const [loading, setLoading] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [scoreData, setScoreData] = useState<{
    overallScore: number
    breakdown?: unknown
    feedback?: unknown
  } | null>(null)
  const [scoreLoading, setScoreLoading] = useState(false)

  const fetchScore = async (content: string) => {
    if (!content?.trim()) return
    setScoreLoading(true)
    setScoreData(null)
    try {
      const res = await api<{
        status: number
        data: { overallScore: number; breakdown?: unknown; feedback?: unknown }
      }>("cover-letters/score", {
        method: "POST",
        body: {
          content,
          jobTitle: formData.jobTitle,
          companyName: formData.company,
          jobDescription: formData.jobDescription || undefined,
        },
      })
      if (res.data) setScoreData(res.data)
    } catch {
      setScoreData(null)
      toast.error("Could not load cover letter score")
    } finally {
      setScoreLoading(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const generateLetter = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const customInstructions = [
        formData.tone ? `Tone: ${formData.tone}` : undefined,
        formData.yearsExperience ? `Years of experience: ${formData.yearsExperience}` : undefined,
        formData.keyAchievement ? `Key achievement: ${formData.keyAchievement}` : undefined,
      ]
        .filter(Boolean)
        .join(" | ")

      const payload = {
        jobTitle: formData.jobTitle,
        companyName: formData.company,
        jobDescription: formData.jobDescription,
        resumeData: {
          name: formData.name || undefined,
          skills: [],
          experience: [],
          education: [],
        },
        customInstructions: customInstructions || undefined,
      }

      const data = await api<{
        letter?: string
        coverLetter?: string
        content?: string
        data?: { letter?: string; coverLetter?: string; content?: string }
      }>("cover-letters", {
        method: "POST",
        body: payload,
      })
      console.log("data", data)
      const nextLetter =
        data.coverLetter || data.letter || data.data?.content || data.data?.letter || data?.content

      if (!nextLetter) {
        throw new Error("No cover letter returned")
      }

      setLetter(nextLetter)
      fetchScore(nextLetter)
    } catch (error) {
      console.error(error)
      alert("Failed to generate cover letter. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(letter)
    toast.success("Copied to clipboard!")
  }

  const handleEdit = () => {
    setEditedLetter(letter)
    setIsEditMode(true)
  }

  const handleSave = () => {
    const nextLetter = editedLetter
    setLetter(nextLetter)
    setIsEditMode(false)
    toast.success("Cover letter saved!")
    fetchScore(nextLetter)
  }

  const handleCancel = () => {
    setIsEditMode(false)
    setEditedLetter("")
  }

  const [pdfDownloading, setPdfDownloading] = useState(false)

  const downloadCoverLetterPDF = async () => {
    if (!letter) return
    setPdfDownloading(true)
    try {
      const blob = await pdf(
        <CoverLetterDocument
          data={{
            name: formData.name,
            company: formData.company,
            jobTitle: formData.jobTitle || undefined,
            body: letter,
          }}
        />
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${formData.name.replace(/\s+/g, "_")}_Cover_Letter_${formData.company.replace(/\s+/g, "_")}.pdf`
      link.click()
      URL.revokeObjectURL(url)
      toast.success("PDF downloaded")
    } catch (e) {
      console.error("PDF generation failed:", e)
      toast.error("Failed to generate PDF")
    } finally {
      setPdfDownloading(false)
    }
  }

  return (
    <div className="bg-background min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-foreground mb-2 text-2xl font-bold">Smart Cover Letter Generator</h1>
        <p className="text-muted-foreground mb-8">
          Turn any job description into a personalized cover letter in seconds.
        </p>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Form */}
          <Card>
            <CardHeader>
              <CardTitle>Inputs</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={generateLetter} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Shakil Ahmed"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jobTitle">Job Title</Label>
                  <Input
                    id="jobTitle"
                    type="text"
                    name="jobTitle"
                    value={formData.jobTitle}
                    onChange={handleChange}
                    placeholder="Frontend Developer"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Input
                    id="company"
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    placeholder="TechVision Ltd"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jobDescription">Job Description</Label>
                  <textarea
                    id="jobDescription"
                    name="jobDescription"
                    value={formData.jobDescription}
                    onChange={handleChange}
                    rows={4}
                    className="border-input bg-background text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-[96px] w-full rounded-md border px-3 py-2 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    placeholder="Paste or summarize the job description here"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="yearsExperience">Years of Experience</Label>
                  <Input
                    id="yearsExperience"
                    type="text"
                    name="yearsExperience"
                    value={formData.yearsExperience}
                    onChange={handleChange}
                    placeholder="3+"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="keyAchievement">One Key Achievement / Strength</Label>
                  <textarea
                    id="keyAchievement"
                    name="keyAchievement"
                    value={formData.keyAchievement}
                    onChange={handleChange}
                    rows={3}
                    className="border-input bg-background text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-[84px] w-full rounded-md border px-3 py-2 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    placeholder="• Increased conversion rate by 34% through UX improvements"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tone">Tone</Label>
                  <select
                    id="tone"
                    name="tone"
                    value={formData.tone}
                    onChange={handleChange}
                    className="border-input bg-background text-foreground ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                  >
                    {(Object.entries(Tone) as Array<[keyof typeof Tone, string]>).map(
                      ([toneKey, toneLabel]) => (
                        <option key={toneKey} value={toneKey}>
                          {toneLabel}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Generating..." : "Generate Cover Letter"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Preview */}
          <div className="relative h-full perspective-[1000px]">
            <div
              className={cn(
                "relative h-full transition-transform duration-500 transform-3d",
                isEditMode ? "transform-[rotateY(180deg)]" : ""
              )}
            >
              {/* Preview Face */}
              <div className="absolute inset-0 backface-hidden">
                <Card className="relative flex h-full flex-col overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2">
                      <span>Generated Letter</span>
                      {letter && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex">
                              <AnimatedCircularProgressBar
                                value={scoreData?.overallScore ?? 0}
                                gaugePrimaryColor="green"
                                gaugeSecondaryColor="rgba(0, 0, 0, 0.1)"
                                className="size-8 shrink-0 [&>span]:text-[12px]"
                              />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            {scoreLoading
                              ? "Getting score…"
                              : scoreData != null
                                ? `Score: ${scoreData.overallScore}`
                                : "Score"}
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </CardTitle>

                    <ButtonGroup>
                      {letter && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={handleEdit}
                              aria-label="Edit letter"
                            >
                              <Pencil />
                              <span className="sr-only">Edit</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit the letter</TooltipContent>
                        </Tooltip>
                      )}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={copyToClipboard}
                            aria-label="Copy to clipboard"
                            disabled={!letter}
                          >
                            <Copy />
                            <span className="sr-only">Copy to clipboard</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy to clipboard</TooltipContent>
                      </Tooltip>
                    </ButtonGroup>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-4 overflow-y-auto">
                    {letter ? (
                      <div className="space-y-4">
                        <div
                          id="cover-letter-preview"
                          className="bg-muted/30 rounded-lg border p-4 text-sm leading-relaxed font-normal whitespace-pre-wrap"
                        >
                          {letter}
                        </div>
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-sm italic">
                        Fill in the form and click Generate to create your cover letter.
                      </p>
                    )}
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <ButtonGroup>
                      <Button
                        onClick={downloadCoverLetterPDF}
                        variant={letter ? "default" : "outline"}
                        disabled={!letter || pdfDownloading}
                      >
                        <Download />
                        {pdfDownloading ? "Generating…" : "Download"}
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" disabled={!letter}>
                            <ChevronDownIcon />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="[--radius:1rem]">
                          <DropdownMenuGroup>
                            {/* <DropdownMenuItem>
                              <Files />
                              PDF
                            </DropdownMenuItem> */}
                            <DropdownMenuItem>
                              <FileSpreadsheet />
                              DOCX
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </ButtonGroup>
                  </CardFooter>
                  <BorderBeam
                    duration={6}
                    size={400}
                    className="from-transparent via-red-500 to-transparent"
                    style={{ display: letter ? "block" : "none" }}
                  />
                  <BorderBeam
                    duration={6}
                    delay={3}
                    size={400}
                    //borderWidth={2}
                    className="from-transparent via-blue-500 to-transparent"
                    style={{ display: letter ? "block" : "none" }}
                  />
                </Card>
              </div>

              {/* Edit Face */}
              <div className="absolute inset-0 transform-[rotateY(180deg)] backface-hidden">
                <Card className="flex h-full min-h-0 flex-col">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Edit Letter</CardTitle>
                    <ButtonGroup>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleCancel}
                            aria-label="Cancel"
                          >
                            <X />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Cancel</TooltipContent>
                      </Tooltip>
                    </ButtonGroup>
                  </CardHeader>
                  <CardContent className="flex min-h-0 flex-1 flex-col">
                    <Textarea
                      value={editedLetter}
                      onChange={(e) => setEditedLetter(e.target.value)}
                      className={cn(
                        "bg-muted/20 min-h-0 flex-1 resize-none text-sm leading-relaxed font-normal"
                      )}
                      placeholder="Edit your cover letter here..."
                    />
                  </CardContent>
                  <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" onClick={handleCancel}>
                      Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={editedLetter === letter}>
                      <Save />
                      Save
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
