/** Uložená odpověď na otázku o jistotě (kauce, pojištění, protokol) u žádosti nebo obrazu. Vidí ji jen autor. */
export function SafetyAnswer({ answer }: { answer: { thumbsUp: boolean | null; message: string } }) {
  return (
    <p className="text-sm text-stone-600">
      <span className="text-stone-500">Co by vás uklidnilo ohledně poškození:</span>{" "}
      {answer.thumbsUp !== null && <span aria-label={answer.thumbsUp ? "v pohodě" : "mám obavy"}>{answer.thumbsUp ? "👍" : "👎"} </span>}
      {answer.message && `„${answer.message}“`}
    </p>
  );
}
