import { useEffect, useRef } from "react";
import Phaser from "phaser";
import type { PetLook } from "../simulation";
import { WorldScene } from "../world/WorldScene";

interface Props {
  /** Authoritative pet stage from game state; the scene only draws it. */
  stage: number;
  /** The pet's visual state derived from game state (sick, hungry, sad, happy, content); the scene only draws it. */
  look: PetLook;
  onCellClick: () => void;
}

export function WorldView({ stage, look, onCellClick }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<WorldScene | null>(null);
  const callback = useRef(onCellClick);
  const latestStage = useRef(stage);
  const latestLook = useRef(look);
  callback.current = onCellClick;
  latestStage.current = stage;
  latestLook.current = look;

  useEffect(() => {
    if (!host.current) return;
    const s = new WorldScene({ onCellClick: () => callback.current() });
    s.setStage(latestStage.current);
    s.setLook(latestLook.current);
    scene.current = s;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host.current,
      scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
      scene: s,
    });
    return () => {
      scene.current = null;
      game.destroy(true);
    };
  }, []);

  useEffect(() => {
    scene.current?.setStage(stage);
  }, [stage]);

  useEffect(() => {
    scene.current?.setLook(look);
  }, [look]);

  return <div ref={host} className="position-absolute top-0 start-0 w-100 h-100" style={{ touchAction: "manipulation" }} />;
}
