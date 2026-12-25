import VerifyEmailForm from "@/components/modules/Auth/VerifyEmailForm";
import { redirect } from "next/navigation";

const VerifyEmailPage = async ({ searchParams }: { searchParams: Promise<{ email?: string }> }) => {
  const { email } = await searchParams;

  // The code is sent automatically when an unverified user signs in, so we need their email.
  if (!email) {
    redirect("/login");
  }

  return <VerifyEmailForm email={email} />;
};

export default VerifyEmailPage;
