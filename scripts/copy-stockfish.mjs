import { cp, mkdir } from "node:fs/promises";
import { join } from "node:path";

const source = join(process.cwd(), "node_modules", "stockfish", "bin");
const destination = join(process.cwd(), "public", "stockfish");
await mkdir(destination, { recursive: true });
for (const file of ["stockfish-19-lite-single.js", "stockfish-19-lite-single.wasm"]) {
  await cp(join(source, file), join(destination, file));
}
console.log("Stockfish lite single-threaded browser engine is ready.");
