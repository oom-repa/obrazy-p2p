/** Povinná věta ze zadání: předání, kauce a pojištění probíhají mimo appku. */
export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ${className}`}>
      Předání, kauci a případné pojištění si strany domlouvají mezi sebou.
    </p>
  );
}
