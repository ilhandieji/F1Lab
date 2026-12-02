type ResultMarksProps = {
  pole: boolean;
  fastestLap: boolean;
};

export function ResultMarks({ pole, fastestLap }: ResultMarksProps) {
  return (
    <>
      {pole ? (
        <span className="ms-1 rounded-sm border border-signal/40 px-1 py-0.5 text-[11px] font-medium text-signal-ink">
          Pole
        </span>
      ) : null}
      {fastestLap ? (
        <span className="ms-1 rounded-sm border border-line-strong px-1 py-0.5 text-[11px] font-medium text-fg-1">
          FL
        </span>
      ) : null}
    </>
  );
}
