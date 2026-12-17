import { TableSkeleton, Skeleton } from "@/components/ui/Skeleton";
export default function Loading() {
  return <div className="container-page space-y-4 py-10"><Skeleton className="h-8 w-48" /><TableSkeleton /></div>;
}
