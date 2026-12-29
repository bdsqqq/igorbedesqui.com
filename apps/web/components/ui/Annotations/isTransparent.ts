export const isTransparent = (color: string) =>
  color === "rgba(0, 0, 0, 0)" || color.endsWith("/ 0)");
