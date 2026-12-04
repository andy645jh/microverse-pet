import type { BasketView } from "../simulation";

const fmt = (n: number) => Math.floor(n).toLocaleString();

interface Props {
  view: BasketView;
  onCollect: () => void;
}

/** The pet's foraging basket: how much food it holds, and a Collect button. */
export function BasketPanel({ view, onCollect }: Props) {
  return (
    <>
      <span className="mv-pill">
        Basket {fmt(view.whole)}/{fmt(view.capacity)}
        {view.isFull ? " (full)" : ""}
      </span>
      <button type="button" className="mv-buy" disabled={!view.canCollect} onClick={onCollect}>
        Collect
      </button>
    </>
  );
}
