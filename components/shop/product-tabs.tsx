'use client'

import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { useI18n } from '@/lib/i18n/client'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProductReviews } from '@/components/shop/product-reviews'
import { ProductQuestions } from '@/components/shop/product-questions'

// Every tab is in the page from the start: search engines read the specifications
// and reviews, and a half-written review survives a look at another tab.
const TAB = 'pt-6 data-[state=inactive]:hidden'

type Characteristic = { name: string; value: string }
type Review = React.ComponentProps<typeof ProductReviews>['reviews'][number]
type Question = React.ComponentProps<typeof ProductQuestions>['questions'][number]

export function ProductTabs({
  productId,
  description,
  characteristics,
  reviews,
  reviewCount = reviews.length,
  questions,
  orderKey,
  parts,
  view = '',
}: {
  productId: number
  /** The visitor came from the review-request letter: open the form at once. */
  orderKey?: string
  /** Rendered on the server, see ProductDescription. */
  description: ReactNode
  characteristics: Characteristic[]
  reviews: Review[]
  /** All approved reviews; the list holds only the newest. */
  reviewCount?: number
  questions: Question[]
  /** What to show and in which order: description, specs, reviews, questions. */
  parts: string[]
  /** '' tabs, 'open' one under another, 'fold' unfolding. */
  view?: string
}) {
  const { dict } = useI18n()
  const tp = dict.product
  const all: Record<string, { label: string; body: ReactNode } | false> = {
    description: { label: tp.description, body: description ?? <p className="text-muted-foreground">{tp.noDescription}</p> },
    specs: characteristics.length > 0 && {
      label: tp.characteristics,
      body: (
        <dl className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {characteristics.map((c, i) => (
            <div key={i} className="flex gap-4 px-4 py-3 odd:bg-muted/40">
              <dt className="w-1/2 text-sm text-muted-foreground">{c.name}</dt>
              <dd className="w-1/2 text-sm font-medium text-foreground">{c.value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    reviews: {
      label: `${tp.reviews} (${reviewCount})`,
      body: <ProductReviews productId={productId} reviews={reviews} total={reviewCount} orderKey={orderKey} />,
    },
    questions: { label: `${tp.questions} (${questions.length})`, body: <ProductQuestions productId={productId} questions={questions} /> },
  }
  const shown = parts.flatMap((id) => (all[id] ? [{ id, ...all[id] }] : []))
  if (shown.length === 0) return null

  if (view === 'open') {
    return (
      <div className="flex flex-col gap-8 lg:gap-12">
        {shown.map(({ id, label, body }) => (
          <section key={id} id={id === 'reviews' ? 'reviews' : undefined} className="scroll-mt-28">
            {/* Reviews and questions print a heading of their own. */}
            {(id === 'description' || id === 'specs') && <h2 className="mb-3 text-lg font-bold tracking-tight text-foreground lg:mb-5 lg:text-2xl">{label}</h2>}
            {body}
          </section>
        ))}
      </div>
    )
  }
  if (view === 'fold') {
    return (
      <div id="reviews" className="scroll-mt-28 divide-y divide-border border-y border-border">
        {shown.map(({ id, label, body }, i) => (
          <details key={id} open={orderKey ? id === 'reviews' : i === 0} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-base font-semibold text-foreground lg:text-lg [&::-webkit-details-marker]:hidden">
              {label}
              <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="pb-6">{body}</div>
          </details>
        ))}
      </div>
    )
  }
  return (
    <Tabs id="reviews" defaultValue={orderKey ? 'reviews' : shown[0].id} className="w-full scroll-mt-28">
      <TabsList className="flex w-full flex-wrap justify-start">
        {shown.map(({ id, label }) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}
      </TabsList>
      {shown.map(({ id, body }) => <TabsContent key={id} value={id} forceMount className={TAB}>{body}</TabsContent>)}
    </Tabs>
  )
}
