import { signLink, isSignedLink } from '@/lib/reminders/optout'

export const MAX_REVIEW_PHOTOS = 4

/** Lets the author, and nobody else, add photos to the review just written. */
export const reviewUploadKey = (reviewId: number) => signLink('review-photos', String(reviewId))
export const isReviewUploadKey = (reviewId: number, key: string) => isSignedLink('review-photos', String(reviewId), key)
