import { NextRequest, NextResponse } from "next/server";
import { Chess, type Square } from "chess.js";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = process.env.LICHESS_API_TOKEN;
  if (!token) {
    return NextResponse.json(
      { configured: false, error: "Opening Explorer needs a Lichess API token. Add LICHESS_API_TOKEN to the server environment." },
      { status: 503 },
    );
  }

  const params = request.nextUrl.searchParams;
  const fen = params.get("fen") || new Chess().fen();
  const play = params.get("play") || "";

  try {
    const game = new Chess(fen);
    if (play) {
      for (const uci of play.split(",").filter(Boolean)) {
        if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
          return NextResponse.json({ error: "Invalid UCI move sequence." }, { status: 400 });
        }
        const move = game.move({
          from: uci.slice(0, 2) as Square,
          to: uci.slice(2, 4) as Square,
          ...(uci.length > 4 ? { promotion: uci[4] as "q" | "r" | "b" | "n" } : {}),
        });
        if (!move) return NextResponse.json({ error: "Illegal move in sequence." }, { status: 400 });
      }
    }

    const url = new URL("https://explorer.lichess.org/masters");
    url.searchParams.set("fen", fen);
    if (play) url.searchParams.set("play", play);
    url.searchParams.set("moves", "12");
    url.searchParams.set("topGames", "5");

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: response.status === 401 ? "Lichess token is invalid or missing required access." : `Opening database returned ${response.status}.` },
        { status: response.status === 429 ? 429 : 502 },
      );
    }
    return NextResponse.json(await response.json(), {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch {
    return NextResponse.json({ error: "Could not read this chess position." }, { status: 400 });
  }
}
