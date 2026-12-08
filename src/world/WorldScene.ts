import Phaser from "phaser";
import type { PhaseId } from "../config/gameConfig";
import type { PetLook } from "../simulation/selectors";
import { closeEyes, eraseMouth, findEyes, findMouth, poutCurve, type Eye } from "./face";
import { canInterrupt, pickTapReaction, recordTap, type PetReaction } from "./reactions";

export interface WorldCallbacks {
  /** Semantic intent only (the player touched the pet). The scene never changes resource totals. */
  /** Returns the Food the touch shared (0 once the pet's touch pool is empty). */
  onCellClick: () => number;
}

const BUBBLE_COUNT = 14;
const STAGE_COUNT = 15;
const MAX_UPSCALE = 2; // the sprites are small; avoid blowing them up more than this
const SPRITE_WIDTH_IN_RADII = 2.9;
const CELL_RADIUS_FRACTION = 0.25; // of the shorter viewport side; sizes the whole scene

// Bright, airy habitat after the approved style reference.
const WATER_TOP = 0xd6f1f8;
const WATER_BOTTOM = 0x6fc3e0;
const INK = 0x123747;
// Multiplied over the sprite's colours: lowers red and blue most, so a blue pet takes on a green, unwell cast.
const SICK_TINT = 0xa6e3a0;
// While sick (and motion is allowed) the tint slowly pulses towards this deeper, queasier green.
const SICK_TINT_DEEP = 0x8fcf86;
const SICK_BUBBLE = 0x9bd77a;
const SICK_WOBBLE_DEG = 3.5; // slow side-to-side sway, pivoting on the pet's base
const SICK_DESATURATE = -0.35; // WebGL only: a slightly washed-out look
// Hungry: pale and faded (a warm tint would turn the blue pet green, like sickness). Sad: dimmer and grey-blue.
// Both static, so they also suit reduced motion.
const HUNGRY_TINT = 0xeef2f4;
const SAD_TINT = 0xa9b6c9;
const HAPPY_HOP_RADII = 0.08; // height of the happy bounce, in pet radii

/** Static colour per look: a multiply tint and (WebGL only) a saturation change. */
const LOOK_COLOUR: Record<PetLook, { tint?: number; saturate?: number }> = {
  sick: { tint: SICK_TINT, saturate: SICK_DESATURATE },
  hungry: { tint: HUNGRY_TINT, saturate: -0.55 },
  sad: { tint: SAD_TINT, saturate: -0.3 },
  happy: {},
  content: {},
};

/** Breathing per look: healthy is lively; hungry is slower and smaller; sad is slow; sick is slow and droopy. */
const BREATH: Record<PetLook, { y: number; x: number; duration: number }> = {
  content: { y: 1.035, x: 0.985, duration: 1700 },
  happy: { y: 1.035, x: 0.985, duration: 1500 },
  hungry: { y: 1.012, x: 0.996, duration: 2600 },
  sad: { y: 1.018, x: 0.992, duration: 2400 },
  sick: { y: 1.015, x: 1.01, duration: 2600 },
};

/**
 * B-14: a small glyph that floats up from the pet's head with each reaction. Decoration only: the
 * reaction itself carries the meaning, and the glyph is never the only sign of the pet's state.
 */
const EMOTE: Record<PetReaction, { glyph: string; color: string }> = {
  wiggle: { glyph: "♥", color: "#ff7f9e" },
  giggle: { glyph: "♪ ♪", color: "#a78bfa" },
  lean: { glyph: "♥", color: "#83b8f4" },
  droop: { glyph: "…", color: "#6b7f8a" },
  headShake: { glyph: "~", color: "#6fae5e" },
  chomp: { glyph: "♥", color: "#ff7f73" },
  perkUp: { glyph: "✦", color: "#f0c36a" },
  cheer: { glyph: "✦ ♪", color: "#f0c36a" },
};
/** Under reduced motion the glyph stays still for this long, then disappears. */
const STILL_EMOTE_MS = 900;
/** B-09: how long the old form glows and trembles before it bursts. */
const METAMORPHOSIS_CHARGE_MS = 1300;
/** B-15: how long the old form glows and squashes before the new one grows in (ordinary evolution). */
const EVOLVE_GATHER_MS = 280;

/** B-14 step 2: blinking. The eyes stay shut this long; the next blink comes 2.5 to 6 s later. */
const BLINK_MS = 120;
const BLINK_GAP_MS = [2500, 6000] as const;
/** Chance that a blink is a double blink. */
const DOUBLE_BLINK = 0.2;
const LID_COLOUR = "#1c2a4d";

const stageKey = (n: number) => `stage-${n}`;
const closedKey = (n: number) => `stage-${n}-closed`;
const happyKey = (n: number) => `stage-${n}-happy`;
const poutKey = (n: number) => `stage-${n}-pout`;
/** The face a reaction shows while it plays: the happy "^ ^" eyes, or a pout (a sad, hungry or sick pet). */
const REACTION_FACE: Partial<Record<PetReaction, "happy" | "pout">> = {
  giggle: "happy",
  cheer: "happy",
  lean: "pout",
  droop: "pout",
  headShake: "pout",
};
/** Which face sprites a stage has (made the first time they are needed). */
interface StageFaces {
  readonly eyes: boolean;
  readonly pout: boolean;
}

type LidShape = "closed" | "happy";
/**
 * The lid line over an eye painted shut: closed is a soft downward curve (relaxed, as in a blink);
 * happy is an upward arch, the "^" of a smiling squint.
 */
function drawLids(ctx: CanvasRenderingContext2D, eyes: readonly Eye[], shape: LidShape): void {
  ctx.strokeStyle = LID_COLOUR;
  ctx.lineCap = "round";
  for (const e of eyes) {
    ctx.beginPath();
    if (shape === "closed") {
      ctx.lineWidth = Math.max(2, e.ry * 0.3);
      ctx.moveTo(e.cx - e.rx * 0.95, e.cy);
      ctx.quadraticCurveTo(e.cx, e.cy + e.ry * 0.75, e.cx + e.rx * 0.95, e.cy);
    } else {
      ctx.lineWidth = Math.max(2, e.ry * 0.32);
      ctx.moveTo(e.cx - e.rx * 0.9, e.cy + e.ry * 0.35);
      ctx.quadraticCurveTo(e.cx, e.cy - e.ry * 0.85, e.cx + e.rx * 0.9, e.cy + e.ry * 0.35);
    }
    ctx.stroke();
  }
}
const stageUrl = (species: string, n: number) => `${import.meta.env.BASE_URL}assets/pets/${species}/stage-${String(n).padStart(2, "0")}.png`;

/**
 * Procedural habitat with the pet drawn from per-stage sprites.
 * Rendering only. Totals, stage and rules live in the game core.
 */
export class WorldScene extends Phaser.Scene {
  private cell!: Phaser.GameObjects.Container; // position + touch squash
  private body!: Phaser.GameObjects.Container; // holds the creature sprite; pivots on the floor point
  private habitat!: Phaser.GameObjects.Graphics;
  private creature?: Phaser.GameObjects.Image;
  private bubbles: Phaser.GameObjects.Arc[] = [];
  private lookMotion: Phaser.Tweens.Tween[] = []; // sick wobble and tint pulse, or the happy bounce
  private sickBubbles?: Phaser.Time.TimerEvent;
  private stage = 1; // drawn only; owned by the game core
  private phase: PhaseId = "cell"; // drawn only; the phase of `stage`, from the game config
  private look: PetLook = "content"; // drawn only; derived from the game core
  private ready = false;
  private radius = 100;
  private cellHome = { x: 0, y: 0 }; // where the pet rests; reactions always return it here
  private reaction: PetReaction | null = null; // the body-language reaction playing now (B-14)
  private reactionEnd?: Phaser.Time.TimerEvent;
  private reactionTweens: Phaser.Tweens.Tween[] = [];
  private tapTimes: number[] = [];
  private morphToken = 0; // bumped by every evolution and resize, so an outdated metamorphosis step stops
  private faces = new Map<number, StageFaces>(); // per stage: which face sprites exist (B-14)
  private readonly reducedMotion =
    typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  /** `species`: the kind of pet, whose sprites (public/assets/pets/<species>/) the scene loads. */
  constructor(
    private readonly callbacks: WorldCallbacks,
    private readonly species: string,
  ) {
    super("world");
  }

  preload(): void {
    for (let i = 1; i <= STAGE_COUNT; i++) this.load.image(stageKey(i), stageUrl(this.species, i));
  }

  create(): void {
    this.habitat = this.add.graphics();
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = this.add.circle(0, 0, 4).setFillStyle(0xffffff, 0.14).setStrokeStyle(1.5, 0xffffff, 0.7);
      this.bubbles.push(b);
    }
    this.cell = this.add.container(0, 0);
    this.body = this.add.container(0, 0);
    this.cell.add(this.body);

    this.layout();
    this.ready = true;
    this.syncLookMotion();
    if (!this.reducedMotion) this.scheduleBlink();
    this.scale.on("resize", () => this.layout());

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      // Only touches on the pet count.
      if (this.creature?.getBounds().contains(p.x, p.y)) {
        const gained = this.callbacks.onCellClick();
        this.feedback(p.x, p.y);
        if (gained > 0) this.floatGain(p.x, p.y, gained);
        this.tapTimes = recordTap(this.tapTimes, this.time.now);
        this.react(pickTapReaction(this.look, this.tapTimes));
      }
    });
  }

  /**
   * Play a body-language reaction (B-14). Display only: it never changes game state. A tap never
   * cuts a running reaction short; reactions to what the player did always play (see canInterrupt).
   * Under reduced motion only the glyph appears, standing still.
   */
  react(kind: PetReaction): void {
    if (!this.ready || !this.creature) return;
    if (!canInterrupt(this.reaction, kind)) return;
    this.stopReaction();
    this.reaction = kind;
    this.emote(kind);
    // Some reactions change the face for as long as they play: a giggle or a cheer the happy squint, a
    // sad, hungry or sick pet's tap a pout (also under reduced motion: a change of expression, not
    // movement). stopReaction puts the usual face back.
    const face = REACTION_FACE[kind];
    const faces = face ? this.stageFaces(this.stage) : null;
    if (face === "happy" && faces?.eyes) this.creature.setTexture(happyKey(this.stage));
    if (face === "pout" && faces?.pout) this.creature.setTexture(poutKey(this.stage));
    const duration = this.reducedMotion ? STILL_EMOTE_MS : this.playReaction(kind);
    this.reactionEnd = this.time.delayedCall(duration, () => this.stopReaction());
  }

  /**
   * Receive the authoritative stage and its life-cycle phase, and show that stage's sprite. An
   * ordinary evolution crossfades with sparkles; entering a new phase plays a metamorphosis (B-09).
   * Before the scene is ready (first load) the stage is simply set, with no transition.
   */
  setStage(stage: number, phase: PhaseId): void {
    const next = Phaser.Math.Clamp(Math.floor(stage), 1, STAGE_COUNT);
    const newPhase = phase !== this.phase;
    this.phase = phase;
    if (next === this.stage) return;
    this.stage = next;
    if (!this.ready) return;
    if (newPhase && next > 1) this.metamorphosis();
    else this.transition();
  }

  /**
   * Receive the pet's visual state (derived from game state) and show it.
   * Static colour for every look (also under reduced motion): sick green, hungry pale, sad dim.
   * With motion allowed: breathing that matches the look; sick adds a wobble, a pulsing tint and
   * queasy bubbles; happy adds a small bounce.
   */
  setLook(look: PetLook): void {
    if (look === this.look) return;
    this.look = look;
    if (!this.ready) return; // create() applies it once the scene exists
    if (this.creature) this.applyLook(this.creature);
    this.syncLookMotion();
  }

  update(_time: number, delta: number): void {
    if (this.reducedMotion) return;
    const { height } = this.scale;
    for (const b of this.bubbles) {
      const speed = b.getData("speed") as number;
      b.y -= (speed * delta) / 1000;
      b.x += Math.sin((b.y + (b.getData("phase") as number)) / 40) * 0.15;
      if (b.y < -12) this.respawn(b, height + 12);
    }
  }

  private respawn(b: Phaser.GameObjects.Arc, y: number): void {
    const { width } = this.scale;
    b.setPosition(Phaser.Math.Between(0, width), y);
    b.setRadius(Phaser.Math.Between(3, 9));
    b.setData("speed", Phaser.Math.Between(14, 34));
    b.setData("phase", Phaser.Math.Between(0, 200));
  }

  private layout(): void {
    const { width: w, height: h } = this.scale;
    this.radius = Math.min(w, h) * CELL_RADIUS_FRACTION;
    const cx = w / 2;
    const cy = h * 0.47;

    // Habitat: water gradient, light shafts, distant soft forms, floor mounds.
    const g = this.habitat;
    g.clear();
    g.fillGradientStyle(WATER_TOP, WATER_TOP, WATER_BOTTOM, WATER_BOTTOM, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xffffff, 0.1);
    for (const [x, spread, reach] of [[0.1, 0.14, 0.85], [0.38, 0.1, 0.7], [0.62, 0.16, 0.9], [0.88, 0.1, 0.65]] as const) {
      g.fillTriangle(w * x, 0, w * (x + 0.07), 0, w * (x + spread), h * reach);
    }
    g.fillStyle(0xa78bfa, 0.16).fillEllipse(w * 0.14, h * 0.62, w * 0.2, h * 0.1);
    g.fillStyle(0x75d6d0, 0.2).fillEllipse(w * 0.88, h * 0.55, w * 0.22, h * 0.12);
    g.fillStyle(0xff7f73, 0.12).fillEllipse(w * 0.8, h * 0.78, w * 0.14, h * 0.07);
    g.fillStyle(0x8fd9c4, 0.85).fillEllipse(cx, h * 1.02, w * 1.25, h * 0.3);
    g.fillStyle(0xd9f3e8, 0.9).fillEllipse(cx, h * 1.05, w * 1.1, h * 0.24);
    g.fillStyle(INK, 0.16).fillEllipse(cx, cy + this.radius * 1.06, this.radius * 1.6, this.radius * 0.3);

    this.bubbles.forEach((b) => this.respawn(b, Phaser.Math.Between(0, h)));

    // The pet sprite for the current stage. The body sits on the floor point, so a sick wobble sways from the base.
    this.cellHome = { x: cx, y: cy };
    this.morphToken++; // the sprites are rebuilt below, so a metamorphosis in progress stops here
    this.stopReaction(); // also puts the pet back at its (new) resting place
    this.cell.setPosition(cx, cy);
    this.body.setPosition(0, this.radius);
    this.body.list.forEach((o) => this.tweens.killTweensOf(o));
    this.body.removeAll(true);
    this.creature = this.buildCreature();
    this.body.add(this.creature);
    if (this.ready) this.syncLookMotion(); // the bounce depends on the new size and floor point
  }

  /** Sprite for the current stage, resting on the floor, with a gentle breathing motion. */
  private buildCreature(): Phaser.GameObjects.Image {
    const img = this.add.image(0, 0, stageKey(this.stage)).setOrigin(0.5, 1);
    const target = Math.min(this.radius * SPRITE_WIDTH_IN_RADII, img.width * MAX_UPSCALE);
    const s = target / img.width;
    img.setScale(s).setData("baseScale", s);
    this.applyLook(img); // a sprite rebuilt on resize or evolution keeps the look
    return img;
  }

  /** Static colour for the current look (tint, saturation) and the breathing that matches it. */
  private applyLook(img: Phaser.GameObjects.Image): void {
    const colour = LOOK_COLOUR[this.look];
    if (colour.tint !== undefined) img.setTint(colour.tint);
    else img.clearTint();

    // preFX exists only under WebGL; on Canvas the tint alone carries the look.
    const fx = img.preFX;
    if (fx) {
      fx.clear();
      if (colour.saturate !== undefined) fx.addColorMatrix().saturate(colour.saturate);
    }

    this.startBreathing(img);
  }

  /**
   * (Re)start the breathing that matches the look. Only the breathing tween is replaced: a look can
   * change in the same moment as an evolution (feeding raises mood), and stopping every tween on the
   * sprite would also stop its fade-in or pop-in and leave the new form invisible. A sprite that is
   * still popping in (metamorphosis) starts breathing when the pop-in ends.
   */
  private startBreathing(img: Phaser.GameObjects.Image): void {
    (img.getData("breath") as Phaser.Tweens.Tween | undefined)?.remove();
    img.setData("breath", undefined);
    if (this.reducedMotion || img.getData("entering")) return;
    const s = img.getData("baseScale") as number;
    img.setScale(s);
    const b = BREATH[this.look];
    img.setData(
      "breath",
      this.tweens.add({ targets: img, scaleY: s * b.y, scaleX: s * b.x, duration: b.duration, yoyo: true, repeat: -1, ease: "Sine.easeInOut" }),
    );
  }

  /** Start or stop the moving parts of the current look (never under reduced motion). */
  private syncLookMotion(): void {
    this.lookMotion.forEach((t) => t.remove());
    this.lookMotion = [];
    this.sickBubbles?.remove();
    this.sickBubbles = undefined;
    this.body.setAngle(0).setY(this.radius);
    if (this.reducedMotion) return;
    if (this.look === "happy") {
      // A small hop now and then, landing softly back on the floor.
      this.lookMotion = [
        this.tweens.add({
          targets: this.body,
          y: this.radius - this.radius * HAPPY_HOP_RADII,
          duration: 260,
          yoyo: true,
          repeat: -1,
          repeatDelay: 1400,
          ease: "Quad.easeOut",
        }),
      ];
      return;
    }
    if (this.look !== "sick") return;

    const wobble = this.tweens.add({
      targets: this.body,
      angle: { from: -SICK_WOBBLE_DEG, to: SICK_WOBBLE_DEG },
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    const light = Phaser.Display.Color.ValueToColor(SICK_TINT);
    const deep = Phaser.Display.Color.ValueToColor(SICK_TINT_DEEP);
    const pulse = this.tweens.addCounter({
      from: 0,
      to: 100,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
      onUpdate: (tween) => {
        if (this.look !== "sick") return;
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(light, deep, 100, tween.getValue() ?? 0);
        this.creature?.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
      },
    });
    this.lookMotion = [wobble, pulse];
    this.sickBubbles = this.time.addEvent({ delay: 900, loop: true, callback: () => this.queasyBubble() });
  }

  /** A small green bubble that drifts up from the pet's head and fades. */
  private queasyBubble(): void {
    const img = this.creature;
    if (!img) return;
    const bounds = img.getBounds();
    const x = bounds.centerX + Phaser.Math.FloatBetween(-0.25, 0.25) * bounds.width;
    const y = bounds.top + bounds.height * 0.2;
    const b = this.add.circle(x, y, Phaser.Math.Between(3, 6), SICK_BUBBLE, 0.55).setStrokeStyle(1.5, 0xe8f8d8, 0.8);
    this.tweens.add({
      targets: b,
      x: x + Phaser.Math.Between(-18, 18),
      y: y - this.radius * 0.9,
      alpha: 0,
      scale: 1.4,
      duration: Phaser.Math.Between(1600, 2200),
      ease: "Sine.easeOut",
      onComplete: () => b.destroy(),
    });
  }

  /**
   * B-09 metamorphosis, for entering a new life-cycle phase (about 3 s). The old form glows and
   * trembles, bursts into bubbles behind a white flash, and the new form pops out, sparkles and
   * cheers. Under reduced motion it is the plain instant swap.
   */
  private metamorphosis(): void {
    const old = this.creature;
    if (!old || this.reducedMotion) {
      this.transition();
      return;
    }
    const token = ++this.morphToken;
    this.tweens.killTweensOf(old); // stop its breathing
    const r = this.radius;
    const centre = () => ({ x: this.cell.x, y: this.cell.y + r * 0.1 });

    // 1. Charging: a growing glow (WebGL) and a soft aura, while the old form trembles harder and harder.
    const glow = old.preFX?.addGlow(0xffffff, 0, 0, false, 0.1, 14);
    if (glow) this.tweens.add({ targets: glow, outerStrength: 9, duration: METAMORPHOSIS_CHARGE_MS, ease: "Sine.easeIn" });
    const aura = this.add.circle(centre().x, centre().y, r * 0.9, 0xffffff, 0);
    this.tweens.add({ targets: aura, fillAlpha: 0.6, scale: 1.5, duration: METAMORPHOSIS_CHARGE_MS, ease: "Sine.easeIn" });
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: METAMORPHOSIS_CHARGE_MS,
      onUpdate: (tween) => {
        const v = tween.getValue() ?? 0;
        if (old.active) old.setX(r * 0.08 * v * Math.sin(v * Math.PI * 2 * 9));
      },
    });
    // Bubbles drawn in towards the pet while it charges, and the view slowly closes in on it.
    for (let i = 0; i < 10; i++) this.time.delayedCall(i * (METAMORPHOSIS_CHARGE_MS / 12), () => token === this.morphToken && this.inwardBubble());
    const camera = this.cameras.main;
    this.tweens.add({ targets: camera, zoom: 1.1, duration: METAMORPHOSIS_CHARGE_MS, ease: "Sine.easeIn" });

    // 2. Burst: a white flash over the whole view hides the swap; a jolt, two rings, and the old form
    // pops into bubbles.
    this.time.delayedCall(METAMORPHOSIS_CHARGE_MS, () => {
      this.tweens.add({ targets: aura, alpha: 0, duration: 300, onComplete: () => aura.destroy() });
      this.tweens.add({ targets: camera, zoom: 1, duration: 700, ease: "Back.easeOut" });
      if (token !== this.morphToken) return; // a resize or another evolution took over
      const { x, y } = centre();
      const { width, height } = this.scale;
      const flash = this.add.rectangle(width / 2, height / 2, width * 2, height * 2, 0xffffff, 0.85).setScrollFactor(0);
      this.tweens.add({ targets: flash, alpha: 0, duration: 650, ease: "Quad.easeOut", onComplete: () => flash.destroy() });
      camera.shake(260, 0.008);
      [0, 140].forEach((delay) => {
        const ring = this.add.circle(x, y, r * 0.6).setStrokeStyle(7, 0xffffff, 0.95);
        this.tweens.add({ targets: ring, scale: 2.4, alpha: 0, delay, duration: 800, ease: "Cubic.easeOut", onComplete: () => ring.destroy() });
      });
      this.bubbleBurst(x, y, 30);
      old.destroy();

      // 3. The new form pops out, then breathes, sparkles and cheers.
      const next = this.buildCreature();
      this.body.add(next);
      this.creature = next;
      const s = next.getData("baseScale") as number;
      next.setData("entering", true); // a look change meanwhile must not cut the pop-in short
      this.startBreathing(next); // stops the breathing buildCreature started
      next.setScale(s * 0.55).setAlpha(0);
      this.tweens.add({ targets: next, alpha: 1, duration: 250 });
      this.tweens.add({
        targets: next,
        scale: s,
        duration: 650,
        ease: "Back.easeOut",
        onComplete: () => {
          if (!next.active) return;
          next.setData("entering", false).setAlpha(1);
          this.startBreathing(next);
          if (token !== this.morphToken) return;
          this.sparkle();
          this.badge("Metamorphosis!", 1.25);
          this.react("cheer");
        },
      });
    });
  }

  /** Bubbles of every size flying out from (x, y) and fading. */
  private bubbleBurst(x: number, y: number, count = 18): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.15, 0.15);
      const dist = this.radius * Phaser.Math.FloatBetween(1.1, 1.8);
      const b = this.add.circle(x, y, Phaser.Math.Between(4, 11), 0xffffff, 0.25).setStrokeStyle(2, 0xffffff, 0.9);
      this.tweens.add({
        targets: b,
        x: x + Math.cos(a) * dist,
        y: y + Math.sin(a) * dist * 0.85,
        alpha: 0,
        scale: 0.6,
        duration: Phaser.Math.Between(700, 1000),
        ease: "Cubic.easeOut",
        onComplete: () => b.destroy(),
      });
    }
  }

  /**
   * B-15 ordinary evolution (inside a phase), about 1 s: a reward, smaller than a metamorphosis. The
   * old form glows and squashes as if gathering itself, then fades as a ring of light spreads; the new
   * form grows in with a slight overshoot, "Stage N!" floats up, sparkles fly and the pet cheers.
   * Under reduced motion it is the plain instant swap.
   */
  private transition(): void {
    const token = ++this.morphToken; // a metamorphosis still charging gives way to this one
    const old = this.creature;
    const next = this.buildCreature();
    this.body.add(next);
    this.creature = next;
    if (!old) return;
    if (this.reducedMotion) {
      old.destroy();
      return;
    }
    const r = this.radius;

    // 1. The old form glows and squashes (it stops breathing).
    this.tweens.killTweensOf(old);
    const oldScale = old.getData("baseScale") as number;
    const glow = old.preFX?.addGlow(0xffffff, 0, 0, false, 0.1, 10);
    if (glow) this.tweens.add({ targets: glow, outerStrength: 4, duration: EVOLVE_GATHER_MS });
    this.tweens.add({ targets: old, scaleY: oldScale * 0.88, scaleX: oldScale * 1.06, duration: EVOLVE_GATHER_MS, ease: "Sine.easeOut" });
    this.tweens.add({
      targets: old,
      alpha: 0,
      scaleY: oldScale * 1.08,
      scaleX: oldScale * 1.04,
      delay: EVOLVE_GATHER_MS,
      duration: 260,
      ease: "Sine.easeIn",
      onComplete: () => old.destroy(),
    });

    // 2. The new form grows in from 80% with a slight overshoot; it breathes once it has arrived.
    const s = next.getData("baseScale") as number;
    next.setData("entering", true); // a look change meanwhile must not cut this short
    this.startBreathing(next); // stops the breathing buildCreature started
    next.setScale(s * 0.8).setAlpha(0);
    this.tweens.add({ targets: next, alpha: 1, delay: EVOLVE_GATHER_MS - 60, duration: 220 });
    this.tweens.add({
      targets: next,
      scale: s,
      delay: EVOLVE_GATHER_MS - 60,
      duration: 480,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!next.active) return;
        next.setData("entering", false).setAlpha(1);
        this.startBreathing(next);
        if (token === this.morphToken) this.react("cheer");
      },
    });

    // 3. As the forms swap: a ring of light, sparkles and the new stage number.
    this.time.delayedCall(EVOLVE_GATHER_MS, () => {
      if (token !== this.morphToken) return;
      const x = this.cell.x;
      const y = this.cell.y + r * 0.1;
      const ring = this.add.circle(x, y, r * 0.7).setStrokeStyle(6, 0xffffff, 0.9);
      this.tweens.add({ targets: ring, scale: 1.9, alpha: 0, duration: 600, ease: "Cubic.easeOut", onComplete: () => ring.destroy() });
      this.sparkle();
      this.badge(`Stage ${this.stage}!`);
    });
  }

  /** A bubble that drifts in from around the pet and vanishes into it (metamorphosis charge). */
  private inwardBubble(): void {
    const { x, y } = { x: this.cell.x, y: this.cell.y + this.radius * 0.1 };
    const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const dist = this.radius * Phaser.Math.FloatBetween(1.4, 1.9);
    const b = this.add.circle(x + Math.cos(a) * dist, y + Math.sin(a) * dist, Phaser.Math.Between(4, 8), 0xffffff, 0.3).setStrokeStyle(2, 0xffffff, 0.9);
    this.tweens.add({ targets: b, x, y, scale: 0.3, alpha: 0, duration: 520, ease: "Cubic.easeIn", onComplete: () => b.destroy() });
  }

  /**
   * A short label ("Stage N!", "Metamorphosis!") popping up above the pet, rising and fading. The
   * World screen's toast waits until it is gone (EVOLUTION_TOAST_DELAY_MS in App.tsx).
   */
  private badge(label: string, size = 1): void {
    if (!this.creature) return;
    // The sprite canvas has a lot of empty space above the body, so anchor to the pet, not its bounds:
    // just above the head of the early stages, and over the brow of the tall late ones.
    const top = this.cell.y - this.radius * 0.95;
    const text = this.add
      .text(this.cell.x, top - this.radius * 0.05, label, {
        fontFamily: '"Nunito Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
        fontSize: `${Math.max(18, Math.round(this.radius * 0.24 * size))}px`,
        fontStyle: "bold",
        color: "#123747",
        stroke: "#ffffff",
        strokeThickness: 5,
      })
      .setOrigin(0.5, 1)
      .setScale(0.6)
      .setAlpha(0);
    this.tweens.add({ targets: text, scale: 1, alpha: 1, duration: 220, ease: "Back.easeOut" });
    this.tweens.add({
      targets: text,
      y: text.y - this.radius * 0.35,
      alpha: 0,
      delay: 650,
      duration: 650,
      ease: "Sine.easeIn",
      onComplete: () => text.destroy(),
    });
  }

  private sparkle(): void {
    const cx = this.cell.x;
    const cy = this.cell.y + this.radius * 0.1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dot = this.add.circle(cx, cy, 4, 0xffffff, 0.95);
      this.tweens.add({
        targets: dot,
        x: cx + Math.cos(a) * this.radius * 1.5,
        y: cy + Math.sin(a) * this.radius * 1.2,
        alpha: 0,
        duration: 800,
        ease: "Cubic.easeOut",
        onComplete: () => dot.destroy(),
      });
    }
  }

  /** A ripple where the pet was touched. The pet's own movement is the tap reaction (see react). */
  private feedback(x: number, y: number): void {
    if (this.reducedMotion) return;
    const ring = this.add.circle(x, y, 8).setStrokeStyle(3, 0xffffff, 0.95);
    this.tweens.add({ targets: ring, radius: 50, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
  }

  /** "+1" rising from the touch when it shared food, so a touch that only cheers the pet reads differently. */
  private floatGain(x: number, y: number, amount: number): void {
    const text = this.add
      .text(x, y - 12, `+${amount}`, {
        fontFamily: '"Nunito Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
        fontSize: `${Math.max(18, Math.round(this.radius * 0.26))}px`,
        fontStyle: "bold",
        color: "#2f9a63",
        stroke: "#ffffff",
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    if (this.reducedMotion) {
      this.time.delayedCall(STILL_EMOTE_MS, () => text.destroy());
      return;
    }
    this.tweens.add({ targets: text, y: text.y - 48, alpha: 0, duration: 800, ease: "Sine.easeOut", onComplete: () => text.destroy() });
  }

  /**
   * B-14 step 2: now and then the pet blinks. The sprite swaps for a copy with its eyes painted shut
   * (made once per stage from the sprite itself, see face.ts), so breathing, tint and reactions carry
   * on unchanged. A stage whose eyes cannot be found simply does not blink. None under reduced motion.
   */
  private scheduleBlink(): void {
    const [min, max] = BLINK_GAP_MS;
    this.time.delayedCall(Phaser.Math.Between(min, max), () => {
      this.blink(Math.random() < DOUBLE_BLINK ? 2 : 1);
      this.scheduleBlink();
    });
  }

  private blink(times: number): void {
    const img = this.creature;
    if (!img || img.getData("entering") || img.texture.key !== stageKey(this.stage) || !this.stageFaces(this.stage).eyes) return;
    const open = stageKey(this.stage);
    const shut = closedKey(this.stage);
    img.setTexture(shut);
    this.time.delayedCall(BLINK_MS, () => {
      if (!img.active || img.texture.key !== shut) return;
      img.setTexture(open);
      if (times > 1) this.time.delayedCall(BLINK_MS * 1.2, () => img.active && img === this.creature && this.blink(times - 1));
    });
  }

  /**
   * Makes a stage's face sprites the first time they are needed: the eyes closed (for blinking), the
   * happy squint (giggles and cheers) and the pout (a sad, hungry or sick pet's taps). A stage without
   * clear eyes gets none; one without a clear mouth gets no pout.
   */
  private stageFaces(stage: number): StageFaces {
    const known = this.faces.get(stage);
    if (known !== undefined) return known;
    let made: StageFaces = { eyes: false, pout: false };
    const source = this.textures.exists(stageKey(stage)) ? this.textures.get(stageKey(stage)).getSourceImage() : null;
    if (source instanceof HTMLImageElement || source instanceof HTMLCanvasElement) {
      const canvas = (): [HTMLCanvasElement, CanvasRenderingContext2D | null] => {
        const c = document.createElement("canvas");
        c.width = source.width;
        c.height = source.height;
        return [c, c.getContext("2d", { willReadFrequently: true })];
      };
      const [shut, ctx] = canvas();
      const [happy, happyCtx] = canvas();
      const [pout, poutCtx] = canvas();
      if (ctx && happyCtx && poutCtx) {
        ctx.drawImage(source, 0, 0);
        const original = ctx.getImageData(0, 0, shut.width, shut.height);
        const eyes = findEyes(original.data, shut.width, shut.height);
        if (eyes) {
          const mouth = findMouth(original.data, shut.width, shut.height, eyes);
          const closed = new ImageData(new Uint8ClampedArray(original.data), shut.width, shut.height);
          closeEyes(closed.data, shut.width, shut.height, eyes);
          ctx.putImageData(closed, 0, 0);
          happyCtx.putImageData(closed, 0, 0);
          drawLids(ctx, eyes, "closed");
          drawLids(happyCtx, eyes, "happy");
          const eyesMade = this.textures.addCanvas(closedKey(stage), shut) !== null && this.textures.addCanvas(happyKey(stage), happy) !== null;
          let poutMade = false;
          if (mouth) {
            eraseMouth(original.data, shut.width, shut.height, mouth);
            poutCtx.putImageData(original, 0, 0);
            const c = poutCurve(mouth, eyes);
            poutCtx.strokeStyle = LID_COLOUR;
            poutCtx.lineCap = "round";
            poutCtx.lineWidth = c.width;
            poutCtx.beginPath();
            poutCtx.moveTo(c.x0, c.y0);
            poutCtx.quadraticCurveTo(c.cx, c.cy, c.x1, c.y1);
            poutCtx.stroke();
            poutMade = this.textures.addCanvas(poutKey(stage), pout) !== null;
          }
          made = { eyes: eyesMade, pout: poutMade };
        }
      }
    }
    this.faces.set(stage, made);
    return made;
  }

  /** End the running reaction, if any, and put the pet back at rest. */
  private stopReaction(): void {
    this.reactionEnd?.remove();
    this.reactionEnd = undefined;
    this.reactionTweens.forEach((t) => t.remove());
    this.reactionTweens = [];
    if (this.cell) {
      this.tweens.killTweensOf(this.cell);
      this.cell.setPosition(this.cellHome.x, this.cellHome.y).setScale(1).setAngle(0);
    }
    const shown = this.creature?.active ? this.creature.texture.key : null;
    if (shown === happyKey(this.stage) || shown === poutKey(this.stage)) this.creature!.setTexture(stageKey(this.stage));
    this.reaction = null;
  }

  /**
   * Start the movement for a reaction and return how long it lasts (ms). Every movement is on the
   * outer container (`cell`), so it adds to the look's own motion (breathing, wobble, happy hop)
   * instead of fighting it, and ends exactly at rest.
   */
  private playReaction(kind: PetReaction): number {
    const r = this.radius;
    const home = this.cellHome;
    type Motion = Omit<Phaser.Types.Tweens.TweenBuilderConfig, "targets">;
    const add = (config: Motion) => this.reactionTweens.push(this.tweens.add({ ...config, targets: this.cell }));
    // A squash that keeps the pet's base on the floor: the body sits r below the container's centre.
    const squash = (scaleY: number, scaleX: number, duration: number, extra: Motion = {}) =>
      add({ scaleY, scaleX, y: home.y + r * (1 - scaleY), duration, yoyo: true, ease: "Sine.easeInOut", ...extra });

    switch (kind) {
      case "wiggle":
        this.oscillate(450, 2, (o) => this.cell.setAngle(7 * o));
        squash(0.95, 1.05, 90);
        return 450;
      case "giggle":
        this.oscillate(950, 6, (o) => this.cell.setAngle(8 * o));
        squash(0.94, 1.05, 120, { repeat: 3 });
        return 950;
      case "lean":
        add({ angle: 9, x: home.x + r * 0.05, duration: 380, yoyo: true, hold: 320, ease: "Sine.easeInOut" });
        return 1100;
      case "droop":
        squash(0.9, 1.06, 420, { hold: 360 });
        return 1220;
      case "headShake":
        this.oscillate(1150, 2, (o) => this.cell.setX(home.x + r * 0.08 * o));
        return 1150;
      case "chomp":
        squash(0.88, 1.08, 110, { repeat: 2 });
        return 680;
      case "perkUp":
        this.oscillate(480, 6, (o) => this.cell.setX(home.x + 3 * o));
        add({ y: home.y - r * 0.14, scaleY: 1.06, scaleX: 0.96, duration: 220, delay: 480, yoyo: true, ease: "Quad.easeOut" });
        return 960;
      case "cheer":
        add({ y: home.y - r * 0.16, duration: 200, yoyo: true, repeat: 1, ease: "Quad.easeOut" });
        this.oscillate(800, 2, (o) => this.cell.setAngle(8 * o));
        return 820;
    }
  }

  /** A back-and-forth that fades out and ends exactly at rest: `apply` gets an offset from -1 to 1. */
  private oscillate(duration: number, cycles: number, apply: (offset: number) => void): void {
    this.reactionTweens.push(
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration,
        onUpdate: (tween) => {
          const v = tween.getValue() ?? 0;
          apply(Math.sin(v * Math.PI * 2 * cycles) * (1 - v));
        },
      }),
    );
  }

  /** A small glyph that floats up from the pet's head (stands still, then goes, under reduced motion). */
  private emote(kind: PetReaction): void {
    const img = this.creature;
    if (!img) return;
    const bounds = img.getBounds();
    const { glyph, color } = EMOTE[kind];
    const text = this.add
      .text(bounds.centerX + bounds.width * 0.2, bounds.top + bounds.height * 0.08, glyph, {
        fontFamily: '"Nunito Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
        fontSize: `${Math.max(18, Math.round(this.radius * 0.3))}px`,
        fontStyle: "bold",
        color,
        stroke: "#ffffff",
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    if (this.reducedMotion) {
      this.time.delayedCall(STILL_EMOTE_MS, () => text.destroy());
      return;
    }
    this.tweens.add({
      targets: text,
      y: text.y - this.radius * 0.45,
      alpha: 0,
      scale: 1.25,
      duration: 1000,
      ease: "Sine.easeOut",
      onComplete: () => text.destroy(),
    });
  }
}
