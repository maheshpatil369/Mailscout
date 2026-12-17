import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { PageSkeleton } from "@/components/ui/Skeleton";
export const metadata = { title: "Log in" };
export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><AuthForm mode="login" /></Suspense>;
}
