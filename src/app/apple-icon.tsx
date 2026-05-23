/**
 * Next.js App Router — Apple touch icon at 180×180.
 */
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          borderRadius: 40,
          background: "linear-gradient(135deg, #fb7185 0%, #a78bfa 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="110"
          height="110"
          viewBox="0 0 110 110"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer echo ring */}
          <path
            d="M22 55 Q22 22 55 22 Q88 22 88 55 Q88 88 55 88 Q22 88 22 55Z"
            stroke="white"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
          {/* Centre dot */}
          <circle cx="55" cy="55" r="12" fill="white" />
          {/* Inner echo arc */}
          <path
            d="M55 22 Q72 32 72 55 Q72 78 55 88"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    { ...size },
  );
}
