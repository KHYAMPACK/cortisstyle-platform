/**
 * The store's name as a two-line wordmark (first word large in the serif, the rest small
 * and tracked), used by the soft skin until a logo is uploaded. A logo always wins.
 */
export function TrSoftWordmark({
  name,
  className = "",
  inverted = false,
}: {
  name: string;
  className?: string;
  inverted?: boolean;
}) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const second = rest.join(" ");
  return (
    <span className={`inline-flex flex-col items-center justify-center leading-none ${className}`}>
      <span
        className={`font-serif text-[1.65rem] font-medium tracking-[0.02em] md:text-[1.8rem] ${
          inverted ? "text-white" : ""
        }`}
      >
        {first}
      </span>
      {second ? (
        <span
          className={`mt-0.5 text-[8.5px] font-semibold tracking-[0.42em] uppercase soft-caps ${
            inverted ? "text-white/75" : "text-[color:var(--soft-muted)]"
          }`}
        >
          {second}
        </span>
      ) : null}
    </span>
  );
}
