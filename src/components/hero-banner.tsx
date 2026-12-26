import type { ReactNode } from "react"

export function HeroBanner({
  eyebrow = "Featured",
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string | null
  action?: ReactNode
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-sunset p-8 text-primary-foreground md:p-10">
      <p className="text-sm font-semibold tracking-widest uppercase opacity-70">{eyebrow}</p>
      <h1 className="mt-2 max-w-lg text-4xl font-bold md:text-5xl">{title}</h1>
      {description ? <p className="mt-3 max-w-md text-sm leading-6 opacity-80">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
      <img
        src="/brand/logo-tall.svg"
        alt=""
        className="animate-float absolute -right-6 -bottom-6 hidden h-56 opacity-30 brightness-0 lg:block"
      />
    </section>
  )
}
