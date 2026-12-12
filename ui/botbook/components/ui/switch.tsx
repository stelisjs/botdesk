import { cn } from "../../lib/utils.ts";

export function Switch({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange(on: boolean): void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={cn(
        "relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors",
        on ? "bg-primary" : "bg-input",
      )}
      onClick={() => onChange(!on)}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform",
          on && "translate-x-4",
        )}
      />
    </button>
  );
}
