import { Suspense } from "react";
import LoginSuccessHandler from "@/components/auth/LoginSuccessHandler";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6 text-center">Completing login...</div>}>
      <LoginSuccessHandler />
    </Suspense>
  );
}
