import ForgotPasswordForm from "@/components/modules/Auth/ForgotPasswordForm";

const ForgotPasswordPage = async ({ searchParams }: { searchParams: Promise<{ email?: string }> }) => {
  const { email } = await searchParams;
  return <ForgotPasswordForm defaultEmail={email ?? ""} />;
};

export default ForgotPasswordPage;
