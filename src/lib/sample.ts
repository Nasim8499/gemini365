/** Draws an original sample poster so people can try the editor instantly. */
export function makeSampleCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 800;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const bg = g.createLinearGradient(0, 0, 1280, 800);
  bg.addColorStop(0, "#fde8d8");
  bg.addColorStop(0.5, "#fbd3e0");
  bg.addColorStop(1, "#d9d6fb");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1280, 800);

  // soft shapes
  const orb = (x: number, y: number, r: number, col: string) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rg;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  orb(1050, 160, 320, "rgba(255,200,90,0.55)");
  orb(180, 700, 360, "rgba(110,150,255,0.35)");

  g.textBaseline = "alphabetic";
  g.fillStyle = "#7a3cff";
  g.font = "700 26px Inter, Helvetica, Arial, sans-serif";
  g.fillText("LIVE  ·  OPEN AIR  ·  3 DAYS", 90, 140);

  g.fillStyle = "#1c1b3a";
  g.font = "800 112px Inter, Helvetica, Arial, sans-serif";
  g.fillText("Summer Sound", 86, 270);
  g.fillText("Festival", 86, 390);

  g.fillStyle = "#3b3a5a";
  g.font = "400 36px Georgia, 'Times New Roman', serif";
  g.fillText("August 14 – 16, 2025", 90, 490);
  g.fillText("Riverside Park, Austin TX", 90, 545);

  g.fillStyle = "#1c1b3a";
  g.beginPath();
  g.roundRect(90, 610, 340, 84, 42);
  g.fill();
  g.fillStyle = "#ffffff";
  g.font = "700 34px Inter, Helvetica, Arial, sans-serif";
  g.fillText("Tickets from $49", 130, 664);

  g.fillStyle = "#3b3a5a";
  g.font = "500 28px Inter, Helvetica, Arial, sans-serif";
  g.fillText("www.summersound.fm", 470, 664);
  return c;
}
