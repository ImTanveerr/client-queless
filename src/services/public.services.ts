// Server-side reads of PUBLIC backend endpoints for marketing pages.
// No cookies are sent, so results can be cached and shared between visitors.
import { type IDoctor } from "@/types/doctor.types";
import { type IReview } from "@/types/medical.types";
import { type ISpecialty } from "@/types/specialty.types";
import { fetchWithConnectionRetry } from "@/lib/axios/retryOnConnectionRefused";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
const REVALIDATE_SECONDS = 300;

interface PublicResult<T> {
  data: T;
  total?: number;
}

/** Returns null instead of throwing, so the homepage still renders when the backend is down. */
const getPublic = async <T,>(endpoint: string): Promise<PublicResult<T> | null> => {
  try {
    const res = await fetchWithConnectionRetry(`${API_BASE_URL}${endpoint}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const body = await res.json();
    return { data: body.data as T, total: body.meta?.total };
  } catch {
    return null;
  }
};

export const getHomepageData = async () => {
  const [specialties, doctors, reviews, settings] = await Promise.all([
    getPublic<ISpecialty[]>("/specialties"),
    getPublic<IDoctor[]>("/doctors?include=specialties,availabilities&limit=6&sortBy=averageRating&sortOrder=desc"),
    getPublic<IReview[]>("/reviews"),
    getPublic<{ bookingWindowDays: number; slotDurationMinutes: number }>("/availability/settings"),
  ]);

  const allReviews = reviews?.data ?? [];
  const averageRating = allReviews.length
    ? allReviews.reduce((sum, review) => sum + review.rating, 0) / allReviews.length
    : null;

  // Best recent reviews that actually say something.
  const featuredReviews = [...allReviews]
    .filter((review) => review.rating >= 4 && (review.comment?.trim().length ?? 0) >= 10)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  return {
    specialties: [...(specialties?.data ?? [])].sort((a, b) => a.title.localeCompare(b.title)),
    doctors: doctors?.data ?? [],
    doctorCount: doctors?.total ?? doctors?.data.length ?? 0,
    reviewCount: allReviews.length,
    averageRating,
    featuredReviews,
    bookingWindowDays: settings?.data.bookingWindowDays ?? null,
  };
};

export type HomepageData = Awaited<ReturnType<typeof getHomepageData>>;
