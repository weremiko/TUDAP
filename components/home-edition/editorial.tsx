"use client"

import { type Story } from "./model"
import s from "./home.module.css"

const tones = ["#1d4569", "#993428", "#204d44", "#342c66"]
export function Cover({ story, priority = false }: { story: Story; priority?: boolean }) {
  if (story.cover)
    return (
      <img
        loading={priority ? "eager" : "lazy"}
        src={"/anasayfa/" + story.cover + ".webp"}
        alt=""
        draggable={false}
      />
    )
  const hash = Array.from(story.slug).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 31)
  const glyphs = (story.title.match(/\p{L}/gu) || ["a", "b"]).slice(0, 2)
  return (
    <svg className={s.generated} aria-hidden viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice">
      <rect width="1000" height="500" fill={tones[hash % tones.length]} />
      <circle cx="675" cy="242" r="210" fill="#f95833" />
      {Array.from({ length: 28 }, (_, i) => (
        <path
          key={i}
          d={`M -10 ${100 + i * 12} Q 360 ${-310 + i * 23} 590 ${265 + i * 9} T 1050 ${90 + i * 9}`}
          fill="none"
          stroke="#fff5e9"
          opacity=".42"
          strokeWidth="1.3"
        />
      ))}
      <text x="130" y="405" fill="#fff5e9" fontFamily="Georgia, serif" fontSize="480" fontStyle="italic">
        {glyphs[0]}
      </text>
      <text x="670" y="340" textAnchor="middle" fill="#101b28" fontSize="320" fontWeight="700">
        {glyphs[1] || "ə"}
      </text>
    </svg>
  )
}
