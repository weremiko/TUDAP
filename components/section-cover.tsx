import type { ReactNode } from "react"

export function SectionCover({
  art,
  title,
  children,
}: {
  art: "gecit" | "yaprak" | "sohbet" | "salon"
  title: string
  children?: ReactNode
}) {
  return (
    <header className="section-cover" data-art={art}>
      <img src={"/anasayfa/" + art + ".webp"} alt="" draggable={false} />
      <div>
        <h1>{title}</h1>
        {children}
      </div>
    </header>
  )
}
