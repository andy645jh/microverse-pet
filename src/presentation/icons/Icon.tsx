import { ICON_PATHS, type IconName } from "./tablerIcons";

interface Props {
  name: IconName;
  /** Size in px (default 20). */
  size?: number;
  className?: string;
}

/**
 * An outline icon, drawn in the current text colour. Decorative: always give the control or value it
 * sits in an accessible name of its own.
 */
export function Icon({ name, size = 20, className }: Props) {
  return (
    <svg
      className={className ? `mv-icon ${className}` : "mv-icon"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
