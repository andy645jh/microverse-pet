import type { DailyGoalView, DailyGoalsView } from "../progression";
import { Icon } from "./icons/Icon";
import type { IconName } from "./icons/tablerIcons";
import { ScreenHeader } from "./ScreenHeader";
import { FOOD, GAME_NAME, POD, RESOURCE_NAME } from "./terms";

const KIND_ICON: Record<DailyGoalView["kind"], IconName> = {
  feed: "food",
  collectBasket: "basket",
  playRounds: "games",
  playGame: "games",
  earnFood: "food",
};

/** What a goal asks, as the player reads it. */
export function goalText(goal: Pick<DailyGoalView, "kind" | "count" | "game">): string {
  const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
  switch (goal.kind) {
    case "feed":
      return `Feed your pet ${times(goal.count)}`;
    case "collectBasket":
      return goal.count === 1 ? `Collect the ${POD}` : `Collect the ${POD} ${times(goal.count)}`;
    case "playRounds":
      return `Play ${goal.count} ${goal.count === 1 ? "game" : "games"}`;
    case "playGame":
      return `Play ${GAME_NAME[goal.game ?? "catch"]}${goal.count === 1 ? "" : ` ${times(goal.count)}`}`;
    case "earnFood":
      return `Earn ${goal.count} ${FOOD} in games`;
  }
}

/** A goal's reward as text: "+10 Energy". */
export function rewardText(reward: DailyGoalView["reward"]): string {
  const parts: string[] = [];
  if (reward.biomass) parts.push(`+${reward.biomass} ${RESOURCE_NAME.biomass}`);
  if (reward.energy) parts.push(`+${reward.energy} ${RESOURCE_NAME.energy}`);
  if (reward.research) parts.push(`+${reward.research} ${RESOURCE_NAME.research}`);
  return parts.join(", ");
}

const rewardIcon = (reward: DailyGoalView["reward"]): IconName => (reward.energy ? "energy" : reward.research ? "research" : "food");

interface Props {
  view: DailyGoalsView;
  onClaim: (id: string) => void;
}

/**
 * D-10: the Goals screen, opened from Home. Today's goals as item cards: what to do, a progress bar,
 * the reward, and Claim once done. New goals come at local midnight; a finished goal left unclaimed is
 * paid then.
 */
export function GoalsPanel({ view, onClaim }: Props) {
  const total = view.goals.length;
  return (
    <section className="mv-screen-body" aria-labelledby="mv-goals-title">
      <ScreenHeader id="mv-goals-title" icon="goals" title="Today's goals" aside={<span className="mv-status">{view.doneCount} of {total} done</span>} />
      {total === 0 ? (
        <p className="mv-screen-note">Your goals for today are on their way.</p>
      ) : (
        <div className="mv-items">
          {view.goals.map((g) => {
            const text = goalText(g);
            const titleId = `mv-goal-${g.id}`;
            return (
              <article key={g.id} className={`mv-item mv-goal${g.done ? " mv-goal-done" : ""}`} aria-labelledby={titleId}>
                <div className="mv-item-head">
                  <span className="mv-item-icon" aria-hidden="true">
                    <Icon name={g.done ? "check" : KIND_ICON[g.kind]} size={22} />
                  </span>
                  <h3 className="mv-item-title" id={titleId}>
                    {text}
                  </h3>
                  <span className="mv-goal-count" aria-hidden="true">
                    {g.progress} / {g.count}
                  </span>
                </div>
                <div
                  className="mv-goal-bar"
                  role="progressbar"
                  aria-label={`${text}: progress`}
                  aria-valuemin={0}
                  aria-valuemax={g.count}
                  aria-valuenow={g.progress}
                  aria-valuetext={`${g.progress} of ${g.count}`}
                >
                  <span style={{ width: `${(g.progress / g.count) * 100}%` }} />
                </div>
                <div className="mv-item-foot">
                  <span className="mv-goal-reward">
                    <Icon name={rewardIcon(g.reward)} size={16} />
                    {rewardText(g.reward)}
                  </span>
                  {g.claimed ? (
                    <span className="mv-goal-claimed">
                      <Icon name="check" size={16} />
                      Claimed
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="mv-buy"
                      disabled={!g.canClaim}
                      onClick={() => onClaim(g.id)}
                      aria-label={g.canClaim ? `Claim ${rewardText(g.reward)} for: ${text}` : `Claim, when done: ${text}`}
                    >
                      Claim
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="mv-screen-note">New goals every day at midnight. A finished goal you have not claimed is paid then.</p>
    </section>
  );
}
