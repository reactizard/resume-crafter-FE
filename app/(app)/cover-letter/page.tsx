// app/cover-letter/page.tsx
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useState } from 'react';

export default function CoverLetterGenerator() {
  const [formData, setFormData] = useState({
    name: '',
    jobTitle: '',
    company: '',
    jobDescription: '',
    yearsExperience: '2–4',
    keyAchievement: '',
    tone: 'professional' as 'professional' | 'confident' | 'warm',
  });

  const [letter, setLetter] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const generateLetter = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Very basic deterministic template logic (no AI yet)
    const greeting = 'Dear Hiring Manager,';

    const opener = `I am excited to apply for the **${formData.jobTitle}** position at **${formData.company}**.`;
    const jobContext = formData.jobDescription
      ? `After reviewing the role details, I am particularly interested in ${formData.jobDescription.trim()}.`
      : '';

    let bodyStart = '';
    if (formData.tone === 'confident') bodyStart = 'I bring ';
    else if (formData.tone === 'warm')
      bodyStart = 'I would love to contribute with ';
    else bodyStart = 'With ';

    const body = `${bodyStart}${
      formData.yearsExperience
    } years of relevant experience, I have consistently delivered value — most notably ${
      formData.keyAchievement || 'through strong problem-solving and execution'
    }.

I am particularly drawn to ${
      formData.company
    } because of its commitment to innovation / user-focused products / meaningful impact (feel free to personalize this sentence).`;

    const closing = `I would welcome the opportunity to discuss how my background aligns with your team's goals.

Thank you for your time and consideration.

Best regards,  
**${formData.name || 'Your Name'}**`;

    const fullLetter = `${greeting}\n\n${opener}${
      jobContext ? `\n\n${jobContext}` : ''
    }\n\n${body}\n\n${closing}`;

    // Fake small delay to feel "generating"
    setTimeout(() => {
      setLetter(fullLetter);
      setLoading(false);
    }, 600);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(letter);
    alert('Copied to clipboard!');
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-2 text-3xl font-bold text-foreground">
          Cover Letter Generator
        </h1>
        <p className="mb-8 text-muted-foreground">
          Minimal version — great starting point for Resume Crafter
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
                    className="flex min-h-[96px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    placeholder="Paste or summarize the job description here"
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
                  <Label htmlFor="keyAchievement">
                    One Key Achievement / Strength
                  </Label>
                  <textarea
                    id="keyAchievement"
                    name="keyAchievement"
                    value={formData.keyAchievement}
                    onChange={handleChange}
                    rows={3}
                    className="flex min-h-[84px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option value="professional">Professional</option>
                    <option value="confident">Confident & Modern</option>
                    <option value="warm">Warm & Approachable</option>
                  </select>
                </div>

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Generating...' : 'Generate Cover Letter'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Generated Letter</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {letter ? (
                <div className="space-y-4">
                  <div className="whitespace-pre-wrap text-sm text-foreground">
                    {letter}
                  </div>
                  <Button variant="outline" onClick={copyToClipboard}>
                    Copy to clipboard
                  </Button>
                </div>
              ) : (
                <p className="text-sm italic text-muted-foreground">
                  Fill in the form and click Generate to create your cover
                  letter.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
