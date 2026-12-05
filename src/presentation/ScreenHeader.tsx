import type { ReactNode } from "react";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";

interface Props {
  /** Id of the title, for the screen's aria-labelledby. */
  id: string;
  icon: IconName;
  title: string;
  /** A short status on the right ("Research 135", "Stage 12 of 15"), or a control such as Quit. */
  aside?: ReactNode;
}

/**
 * G-12 slice 6: the header every screen starts with, under the top bar. An icon badge and the title on
 * the left, a short status or a control on the right.
 */
export function ScreenHeader({ id, icon, title, aside }: Props) {
  return (
    <header className="mv-screen-head">
      <span className="mv-screen-icon" aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <h2 className="mv-screen-title" id={id}>
        {title}
      </h2>
      {aside !== undefined && <div className="mv-screen-aside">{aside}</div>}
    </header>
  );
}

/** A status chip for the header's right side: an icon in a coloured dot and a value. */
export function StatusChip({ icon, color, children }: { icon: IconName; color: string; children: ReactNode }) {
  return (
    <span className="mv-status">
      <span className="mv-chip-icon" style={{ background: color }} aria-hidden="true">
        <Icon name={icon} size={14} />
      </span>
      {children}
    </span>
  );
}
