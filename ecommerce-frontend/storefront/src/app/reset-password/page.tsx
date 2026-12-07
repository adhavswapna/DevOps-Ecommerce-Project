"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import ResetPasswordForm from "../../components/auth/ResetPasswordForm";
import AuthLayout from "../../components/auth/AuthLayout";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  return (
    <AuthLayout title="Reset Password">
      <ResetPasswordForm token={token} />
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthLayout title="Reset Password">
          <p className="text-center">Loading reset form...</p>
        </AuthLayout>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
