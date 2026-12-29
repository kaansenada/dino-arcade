// Stands in for every dino until the owner's drawings arrive.
export function drawPlaceholder(g, x, y, w, h, theme) {
  g.strokeStyle = theme.ink;
  g.lineWidth = 1;
  // Half a pixel in, so the line stays inside the box.
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
