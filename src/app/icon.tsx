/**
 * Next.js App Router — automatic favicon generator.
 * This file produces the browser-tab icon (/icon) at 32×32.
 * The gradient uses EchoSoul's brand colours (rose → violet).
 */
import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: "linear-gradient(135deg, #fb7185 0%, #a78bfa 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Stylised "E" mark */}
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Sound-wave / echo lines — three arcs symbolising "echo" */}
          <path
            d="M4 10 Q4 4 10 4 Q16 4 16 10 Q16 16 10 16 Q4 16 4 10Z"
            stroke="white"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="10" cy="10" r="2.5" fill="white" />
          <path
            d="M10 4 Q13 6 13 10 Q13 14 10 16"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
