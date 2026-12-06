/**
 * The picture of a pet stage: public/assets/pets/<species>/stage-XX.png (the same sprites the world
 * scene draws). Each kind of pet has its own folder.
 */
export const stageImage = (species: string, stage: number) =>
  `${import.meta.env.BASE_URL}assets/pets/${species}/stage-${String(stage).padStart(2, "0")}.png`;

/**
 * The same stage trimmed and centred on a square (icon-XX.png, written by the asset script), for the
 * screens: the whole sprite keeps empty space so the pet does not jump when it evolves, which makes
 * the early stages look tiny in a small frame.
 */
export const stageIcon = (species: string, stage: number) =>
  `${import.meta.env.BASE_URL}assets/pets/${species}/icon-${String(stage).padStart(2, "0")}.png`;
