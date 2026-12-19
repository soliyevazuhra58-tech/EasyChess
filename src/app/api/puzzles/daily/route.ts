import { NextResponse } from "next/server";
import { Chess } from "chess.js";

export const revalidate = 3600;

type DailyResponse = {
  puzzle: { id: string; rating: number; plays: number; solution: string[]; themes: string[]; initialPly: number; fen?: string };
  game: { pgn: string };
};

export async function GET() {
  try {
    const response = await fetch("https://lichess.org/api/puzzle/daily", {
      headers: { "User-Agent": "EasyChess/0.1 (daily chess training)" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return NextResponse.json({ error: "Daily puzzle provider is unavailable." }, { status: 502 });
    const data = await response.json() as DailyResponse;
    let positionFen = data.puzzle.fen;
    if (!positionFen) {
      const fullGame = new Chess();
      fullGame.loadPgn(data.game.pgn);
      const initialFen = fullGame.getHeaders().FEN || new Chess().fen();
      const history = fullGame.history({ verbose: true });
      const position = new Chess(initialFen);
      for (const move of history.slice(0, Math.min(data.puzzle.initialPly + 1, history.length))) {
        position.move({ from: move.from, to: move.to, promotion: move.promotion });
      }
      positionFen = position.fen();
    }
    return NextResponse.json({
      id: data.puzzle.id,
      rating: data.puzzle.rating,
      plays: data.puzzle.plays,
      themes: data.puzzle.themes,
      fen: positionFen,
      solution: data.puzzle.solution,
      sourceUrl: "https://lichess.org/training/" + data.puzzle.id,
    }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Could not prepare today's puzzle." }, { status: 502 });
  }
}
