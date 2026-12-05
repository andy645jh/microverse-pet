import type { PhaseId } from "../config/gameConfig";
import type { EvolutionStageView, EvolutionView } from "../progression";

/** Player-facing names of the life-cycle phases. */
const PHASE_NAME: Record<PhaseId, string> = {
  cell: "Single cell",
  colony: "Colony",
  tadpole: "Tadpole",
  larva: "Limbed larva",
  juvenile: "Juvenile and adult",
};

const stageImage = (id: number) => `${import.meta.env.BASE_URL}assets/aqua/stage-${String(id).padStart(2, "0")}.png`;
const fmt = (n: number) => Math.floor(n).toLocaleString();

interface Props {
  view: EvolutionView;
  /** 0..1 progress through the current stage (from the pet view). */
  progress: number;
}

function StageCard({ stage, progress }: { stage: EvolutionStageView; progress: number }) {
  const label =
    stage.status === "locked"
      ? `Stage ${stage.id}: not discovered yet`
      : `Stage ${stage.id}: ${stage.name}${stage.status === "current" ? " (now)" : stage.status === "next" ? " (next)" : ""}`;
  return (
    <li className={`mv-evo-stage mv-evo-${stage.status}`} aria-label={label} aria-current={stage.status === "current" ? "step" : undefined}>
      <span className="mv-evo-num">{stage.id}</span>
      <img className="mv-evo-img" src={stageImage(stage.id)} alt="" draggable={false} />
      <span className="mv-evo-name">{stage.name ?? "???"}</span>
      {stage.status === "current" && (
        <span className="mv-evo-bar" aria-hidden="true">
          <span style={{ width: `${progress * 100}%` }} />
        </span>
      )}
      {(stage.status === "next" || stage.status === "locked") && <span className="mv-evo-xp">{fmt(stage.xpRequired)} XP</span>}
    </li>
  );
}

/** B-10: the Evolution screen. All 15 stages by phase, what the pet has reached, and what comes next. */
export function EvolutionPanel({ view, progress }: Props) {
  const { next } = view;
  return (
    <section className="mv-card" aria-label="Evolution">
      <div className="d-flex align-items-baseline justify-content-between mb-2">
        <h2 className="h5 mb-0">Evolution</h2>
        <span className="small fw-semibold">
          Stage {view.stage} of {view.stageCount} · {fmt(view.xp)} XP
        </span>
      </div>
      <p className="mv-evo-summary small mb-3">
        {next ? (
          <>
            {next.metamorphosis ? "Next is a metamorphosis: " : "Next: "}
            <strong>{next.name}</strong> at {fmt(next.xpRequired)} XP. {fmt(next.xpToGo)} XP to go, about {next.feedingsToGo}{" "}
            {next.feedingsToGo === 1 ? "feeding" : "feedings"}.
          </>
        ) : (
          "Your pet is fully grown. Well done!"
        )}
      </p>
      {view.phases.map((phase, i) => (
        <div key={phase.phase}>
          {i > 0 && (
            <div className={`mv-evo-meta${phase.reached ? " mv-evo-meta-done" : ""}`} aria-hidden="true">
              Metamorphosis
            </div>
          )}
          <h3 className="mv-evo-phase">
            {phase.reached || phase.stages.some((s) => s.status === "next") ? PHASE_NAME[phase.phase] : "???"}
          </h3>
          <ol className="mv-evo-grid">
            {phase.stages.map((s) => (
              <StageCard key={s.id} stage={s} progress={progress} />
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}
