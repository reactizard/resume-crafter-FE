import { ImageResponse } from "next/og"

export const alt = "Resume Crafter: save a job, get a resume that fits it"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#4f46e5",
        color: "white",
      }}
    >
      <div style={{ display: "flex", fontSize: 36 }}>Resume Crafter</div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 92, lineHeight: 1.05 }}>
        <span>Save a job.</span>
        <span>Get a resume that fits it.</span>
      </div>
      <div style={{ display: "flex", fontSize: 32 }}>
        Tailored resumes, cover letters and interview prep. Free.
      </div>
    </div>,
    size
  )
}
