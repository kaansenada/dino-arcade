export function drawPlaceholder(g, x, y, w, h, theme) {
  g.strokeStyle = theme.ink;
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
