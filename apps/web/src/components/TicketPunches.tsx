interface Props {
  used: number;
  /** Transfer allowance; undefined when the task has no limit. */
  max: number | undefined;
}

/**
 * The ticket's transfer holes: one printed circle per allowed transfer, punched as the route
 * uses them. Over the limit, the extra punches show in terracotta. Without a limit the ticket
 * only shows the punches made.
 */
export function TicketPunches({ used, max }: Props) {
  const slots = Math.max(max ?? 0, used);
  const label =
    max === undefined ? `Aktarma: ${used}` : `Aktarma: ${used} / ${max}${used > max ? ", sınır aşıldı" : ""}`;
  return (
    <span className="punches" role="img" aria-label={label}>
      <span className="punch-label" aria-hidden="true">
        Aktarma
      </span>
      {Array.from({ length: slots }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`punch ${i < used ? "is-punched" : ""} ${max !== undefined && i >= max ? "is-over" : ""}`}
        />
      ))}
      {slots === 0 && (
        <span className="punch-none" aria-hidden="true">
          aktarmasız
        </span>
      )}
    </span>
  );
}
