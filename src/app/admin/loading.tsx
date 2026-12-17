import { CardsSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
export default function Loading() {
  return <div className="space-y-6"><CardsSkeleton /><TableSkeleton /></div>;
}
