// const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

// type CoverLetterPayload = {
//   name?: string
//   jobTitle?: string
//   company?: string
//   jobDescription?: string
//   yearsExperience?: string
//   keyAchievement?: string
//   tone?: "professional" | "confident" | "warm"
// }

// const buildPrompt = (payload: CoverLetterPayload) => {
//   const details = [
//     payload.name ? `Candidate name: ${payload.name}` : undefined,
//     payload.jobTitle ? `Role: ${payload.jobTitle}` : undefined,
//     payload.company ? `Company: ${payload.company}` : undefined,
//     payload.yearsExperience ? `Years of experience: ${payload.yearsExperience}` : undefined,
//     payload.keyAchievement ? `Key achievement/strength: ${payload.keyAchievement}` : undefined,
//     payload.jobDescription ? `Job description: ${payload.jobDescription}` : undefined,
//     payload.tone ? `Tone: ${payload.tone}` : undefined,
//   ]
//     .filter(Boolean)
//     .join("\n")

//   return `Write a concise, tailored cover letter using the details below.
// Keep it under 220 words. Use a clear greeting and professional closing.
// Do not use markdown, bullets, or headings. Return plain text only.

// ${details}`
// }

// export async function POST(req: Request) {
//   const apiKey = process.env.GROQ_API_KEY
//   if (!apiKey) {
//     return Response.json({ message: "Missing GROQ_API_KEY" }, { status: 500 })
//   }

//   let payload: CoverLetterPayload
//   try {
//     payload = (await req.json()) as CoverLetterPayload
//   } catch {
//     return Response.json({ message: "Invalid JSON body" }, { status: 400 })
//   }

//   if (!payload.jobTitle || !payload.company || !payload.jobDescription) {
//     return Response.json(
//       {
//         message: "jobTitle, company, and jobDescription are required to generate a cover letter.",
//       },
//       { status: 400 }
//     )
//   }

//   const prompt = buildPrompt(payload)

//   const groqResponse = await fetch(GROQ_API_URL, {
//     method: "POST",
//     headers: {
//       Authorization: `Bearer ${apiKey}`,
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({
//       model: "qwen/qwen3-32b",
//       temperature: 0.6,
//       messages: [
//         {
//           role: "system",
//           content: "You are a helpful assistant that writes tailored, professional cover letters.",
//         },
//         { role: "user", content: prompt },
//       ],
//     }),
//   })

//   if (!groqResponse.ok) {
//     const errorBody = await groqResponse.text()
//     return Response.json({ message: "Groq API error", detail: errorBody }, { status: 502 })
//   }

//   const data = (await groqResponse.json()) as {
//     choices?: Array<{ message?: { content?: string } }>
//   }
//   const letter = data.choices?.[0]?.message?.content?.trim()

//   if (!letter) {
//     return Response.json({ message: "No cover letter content returned" }, { status: 502 })
//   }

//   return Response.json({ letter })
// }
