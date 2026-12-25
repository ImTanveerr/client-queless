import { type IReview } from "@/types/medical.types"
import { ChevronDown, Quote, Star } from "lucide-react"

const buildFaqs = (bookingWindowDays: number | null) => [
  {
    q: "Do I have to arrive exactly at my expected time?",
    a: "Arrive a few minutes early. Your expected time is worked out from your serial number and the doctor's minutes per patient, so it's an estimate — the doctor sees patients in serial order.",
  },
  {
    q: "Can I book now and pay later?",
    a: "Yes. Choose “Book now, pay later” and pay any time before your visit from My Appointments. Unpaid appointments are cancelled automatically once their time has passed.",
  },
  {
    q: "How do I get my prescription?",
    a: "After your visit the doctor writes it in Queueless. It's emailed to you as a PDF and stays downloadable from your dashboard.",
  },
  {
    q: "What if I can't make it?",
    a: "Cancel from My Appointments before the visit. Your serial is released so another patient can book it.",
  },
  {
    q: "How far ahead can I book?",
    a: bookingWindowDays
      ? `Up to ${bookingWindowDays} days ahead, across each doctor's weekly sessions.`
      : "Up to a few weeks ahead, across each doctor's weekly sessions. The booking window is set by the clinic.",
  },
]

interface ReviewsAndFaqProps {
  bookingWindowDays: number | null
  reviews: IReview[]
  reviewCount: number
  averageRating: number | null
}

/** Real patient reviews (hidden until there are some) next to an FAQ. */
const ReviewsAndFaq = ({ reviews, reviewCount, averageRating, bookingWindowDays }: ReviewsAndFaqProps) => (
  <section className="bg-slate-50 px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-24" aria-labelledby="faq-heading">
    <div className={reviews.length ? "mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.1fr]" : "mx-auto max-w-3xl"}>
      {reviews.length > 0 && (
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Patient stories</p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight text-slate-900">
            {averageRating !== null ? `${averageRating.toFixed(1)} out of 5` : "What patients say"}
          </h2>
          <p className="mt-2 text-slate-500">From {reviewCount} verified review{reviewCount === 1 ? "" : "s"}.</p>
          <ul className="mt-8 space-y-4">
            {reviews.map((review) => (
              <li key={review.id}>
                <figure className="relative rounded-3xl bg-white p-6 ring-1 ring-slate-200">
                  <Quote className="absolute right-5 top-5 h-7 w-7 text-slate-100" aria-hidden="true" />
                  <div className="flex gap-0.5" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className={star <= Math.round(review.rating) ? "h-4 w-4 fill-amber-400 text-amber-400" : "h-4 w-4 text-slate-200"} />
                    ))}
                  </div>
                  <blockquote className="mt-3 leading-relaxed text-slate-700">&ldquo;{review.comment}&rdquo;</blockquote>
                  {/* First name only, for privacy */}
                  <figcaption className="mt-4 text-sm font-semibold text-slate-900">
                    {(review.patient?.name ?? "Patient").split(" ")[0]}
                    {review.doctor?.name && <span className="font-normal text-slate-500"> · visited {review.doctor.name}</span>}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">Questions</p>
        <h2 id="faq-heading" className="mt-3 text-4xl font-bold tracking-tight text-slate-900">Good to know</h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-3xl bg-white ring-1 ring-slate-200">
          {buildFaqs(bookingWindowDays).map((item) => (
            <details key={item.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                {item.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  </section>
)

export default ReviewsAndFaq
