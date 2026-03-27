
"use client";
export default function PointsOfSaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-4 text-red-600">
      <h2>Something went wrong loading points of sale.</h2>
      <p>{error.message}</p>
      <button type="button" onClick={reset} className="mt-2 underline">
        Try again
      </button>
    </div>
  );
}



