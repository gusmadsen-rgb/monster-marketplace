import { Suspense } from "react";
import SignInForm from "@/components/SignInForm";

export const metadata = { title: "Sign in — Monster Marketplace" };

export default function SignInPage() {
  return (
    <main className="wrap">
      <div className="auth-box">
        <Suspense><SignInForm /></Suspense>
      </div>
    </main>
  );
}
