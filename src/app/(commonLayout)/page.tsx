import AudienceSection from "@/components/modules/Home/landing/AudienceSection";
import BeforeAfterSection from "@/components/modules/Home/landing/BeforeAfterSection";
import DoctorsShowcase from "@/components/modules/Home/landing/DoctorsShowcase";
import FinalCta from "@/components/modules/Home/landing/FinalCta";
import LandingHero from "@/components/modules/Home/landing/LandingHero";
import ReviewsAndFaq from "@/components/modules/Home/landing/ReviewsAndFaq";
import StepsSection from "@/components/modules/Home/landing/StepsSection";
import { BRAND } from "@/lib/brand";
import { getHomepageData } from "@/services/public.services";
import type { Metadata } from "next";
import { cookies } from "next/headers";

export const metadata: Metadata = {
  title: { absolute: `${BRAND.name} — Book doctors without the waiting room` },
  description:
    "Find specialists, book a serial number for your clinic visit, arrive at your expected time and keep your prescriptions and health records in one secure place.",
};

export default async function Home() {
  const [data, cookieStore] = await Promise.all([getHomepageData(), cookies()]);
  const isLoggedIn = Boolean(cookieStore.get("accessToken")?.value);

  return (
    <>
      <LandingHero doctorCount={data.doctorCount} isLoggedIn={isLoggedIn} />
      <BeforeAfterSection />
      <StepsSection />
      <DoctorsShowcase specialties={data.specialties} doctors={data.doctors} doctorCount={data.doctorCount} />
      <AudienceSection />
      <ReviewsAndFaq
        reviews={data.featuredReviews}
        reviewCount={data.reviewCount}
        averageRating={data.averageRating}
        bookingWindowDays={data.bookingWindowDays}
      />
      <FinalCta isLoggedIn={isLoggedIn} />
    </>
  );
}
