import PublicFooter from "@/components/modules/Home/PublicFooter";
import PublicNavbar from "@/components/modules/Home/PublicNavbar";

export default function CommonLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <PublicFooter />
    </div>
  );
}
