import { useEffect, useRef } from "react";
import Phaser from "phaser";
import type { PhaseId } from "../config/gameConfig";
import type { PetLook } from "../simulation";
import { WorldScene } from "../world/WorldScene";
import type { PetReaction } from "../world/reactions";

/** A reaction to play; a new `id` plays it again even when the kind is the same. */
export interface ReactionCue {
  readonly kind: PetReaction;
  readonly id: number;
}

interface Props {
  /** The kind of pet, whose sprites the scene draws. Fixed for the life of the view (remount to change it). */
  species: string;
  /** Authoritative pet stage from game state; the scene only draws it. */
  stage: number;
  /** The life-cycle phase of that stage; entering a new phase plays a metamorphosis (B-09). */
  phase: PhaseId;
  /** The pet's visual state derived from game state (sick, hungry, sad, happy, content); the scene only draws it. */
  look: PetLook;
  /** B-14: a body-language reaction to something the player did (feeding, medicine, a skill, a minigame). */
  reaction: ReactionCue | null;
  /** Returns the Food the touch shared. */
  onCellClick: () => number;
}

export function WorldView({ species, stage, phase, look, reaction, onCellClick }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<WorldScene | null>(null);
  const callback = useRef(onCellClick);
  const latestStage = useRef(stage);
  const latestPhase = useRef(phase);
  const latestLook = useRef(look);
  callback.current = onCellClick;
  latestStage.current = stage;
  latestPhase.current = phase;
  latestLook.current = look;

  useEffect(() => {
    if (!host.current) return;
    const s = new WorldScene({ onCellClick: () => callback.current() }, species);
    s.setStage(latestStage.current, latestPhase.current);
    s.setLook(latestLook.current);
    scene.current = s;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host.current,
      scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
      scene: s,
    });
    // G-12 slice 8: after the window shrank and grew again, Phaser had recorded the new host size but
    // left the canvas at the old one (its own check saw "no change" and skipped the redraw). Watch the
    // host, and redraw whenever the canvas size differs from it.
    const observer = new ResizeObserver(() => {
      const scale = game.scale;
      scale.getParentBounds();
      if (scale.displaySize.width !== scale.parentSize.width || scale.displaySize.height !== scale.parentSize.height) scale.refresh();
    });
    observer.observe(host.current);
    return () => {
      observer.disconnect();
      scene.current = null;
      game.destroy(true);
    };
  }, []);

  useEffect(() => {
    scene.current?.setStage(stage, phase);
  }, [stage, phase]);

  useEffect(() => {
    scene.current?.setLook(look);
  }, [look]);

  useEffect(() => {
    if (reaction) scene.current?.react(reaction.kind);
  }, [reaction]);

  return <div ref={host} className="position-absolute top-0 start-0 w-100 h-100" style={{ touchAction: "manipulation" }} />;
}
