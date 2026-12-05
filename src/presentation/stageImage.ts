/** The static picture of a pet stage (the same sprites the world scene draws). */
export const stageImage = (id: number) => `${import.meta.env.BASE_URL}assets/aqua/stage-${String(id).padStart(2, "0")}.png`;
