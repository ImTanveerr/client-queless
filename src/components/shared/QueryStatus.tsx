import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, RotateCw } from "lucide-react";

export const QueryError = ({ message, onRetry, retrying }: { message?: string; onRetry?: () => void; retrying?: boolean }) => (
  <Alert variant="destructive">
    <AlertCircle className="h-4 w-4" />
    <AlertTitle>Couldn&apos;t load data</AlertTitle>
    <AlertDescription>
      <p>{message || "Please check that the backend is running and try again."}</p>
      {onRetry && (
        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={onRetry} disabled={retrying}>
          <RotateCw className={retrying ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          {retrying ? "Retrying…" : "Try again"}
        </Button>
      )}
    </AlertDescription>
  </Alert>
);

export const CardsSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {Array.from({ length: count }).map((_, index) => (
      <Skeleton key={index} className="h-28 rounded-xl" />
    ))}
  </div>
);
