'use client'

import type { ReactNode } from 'react'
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
}) {
  const { dict } = useI18n()
  const tp = dict.product
  return (
    <Tabs id="reviews" defaultValue={orderKey ? 'reviews' : 'description'} className="w-full scroll-mt-28">
      <TabsList className="flex w-full flex-wrap justify-start">
        <TabsTrigger value="description">{tp.description}</TabsTrigger>
        {characteristics.length > 0 && <TabsTrigger value="specs">{tp.characteristics}</TabsTrigger>}
        <TabsTrigger value="reviews">{tp.reviews} ({reviewCount})</TabsTrigger>
        <TabsTrigger value="questions">{tp.questions} ({questions.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="description" forceMount className={TAB}>
        {description ?? <p className="text-muted-foreground">{tp.noDescription}</p>}
      </TabsContent>

      {characteristics.length > 0 && (
        <TabsContent value="specs" forceMount className={TAB}>
          <dl className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {characteristics.map((c, i) => (
              <div key={i} className="flex gap-4 px-4 py-3 odd:bg-muted/40">
                <dt className="w-1/2 text-sm text-muted-foreground">{c.name}</dt>
                <dd className="w-1/2 text-sm font-medium text-foreground">{c.value}</dd>
              </div>
            ))}
          </dl>
        </TabsContent>
      )}

      <TabsContent value="reviews" forceMount className={TAB}>
        <ProductReviews productId={productId} reviews={reviews} total={reviewCount} orderKey={orderKey} />
      </TabsContent>

      <TabsContent value="questions" forceMount className={TAB}>
        <ProductQuestions productId={productId} questions={questions} />
      </TabsContent>
    </Tabs>
  )
}
