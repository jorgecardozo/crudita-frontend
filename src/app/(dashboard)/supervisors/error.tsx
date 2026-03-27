
"use client";
// Error boundary — catches runtime errors in the supervisors route
export default function SupervisorsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="p-4 text-red-600">
      <h2>Something went wrong loading supervisors.</h2>
      <p>{error.message}</p>
      <button type="button" onClick={reset} className="mt-2 underline">
        Try again
      </button>
    </div>
  );
}



