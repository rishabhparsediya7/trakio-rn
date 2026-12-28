import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { pages, type PagePath } from "./seo";

export async function socialImage(path: PagePath) {
  const [heading, body, mark] = await Promise.all([
    readFile(join(process.cwd(), "public/fonts/BricolageGrotesque-Bold.ttf")),
    readFile(join(process.cwd(), "public/fonts/Figtree-Medium.ttf")),
    readFile(join(process.cwd(), "src/app/icon.svg")),
  ]);
  const page = pages[path];
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#f5f4fa", color: "#16141f", padding: "54px 64px", flexDirection: "column", fontFamily: "Figtree", position: "relative" }}>
      <div style={{ position: "absolute", right: -100, top: -150, width: 490, height: 490, border: "2px solid #dedce7", borderRadius: "50%" }} />
      <div style={{ position: "absolute", right: -170, top: -220, width: 630, height: 630, border: "2px solid #dedce7", borderRadius: "50%" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {/* Local brand artwork is embedded so the renderer never needs a network request. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;base64,${mark.toString("base64")}`} width={64} height={64} alt="" />
        <span style={{ fontFamily: "Bricolage", fontSize: 46 }}>trakio</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 56, fontFamily: "Bricolage", fontSize: path === "/" ? 76 : 72, lineHeight: 1.08, letterSpacing: -3 }}>
        {page.headline.split("\n").map((line, index) => <div key={line} style={{ color: index ? "#2438e0" : "#16141f" }}>{line}</div>)}
      </div>
      <div style={{ display: "flex", marginTop: 28, fontSize: 26, color: "#5a5668" }}>{page.caption}</div>
      <div style={{ display: "flex", marginTop: "auto", alignItems: "center", justifyContent: "space-between", fontSize: 22 }}>
        <div style={{ display: "flex", background: "#97ebe0", padding: "12px 22px", borderRadius: 30 }}>Split expenses. Track spending.</div>
        <span>trakio.space</span>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [
      { name: "Bricolage", data: heading, weight: 700, style: "normal" },
      { name: "Figtree", data: body, weight: 400, style: "normal" },
    ] },
  );
}
