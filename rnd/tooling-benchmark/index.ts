// R&D only — its own Remotion entry point. Nothing in src/, scripts/ or the daily / batch render workflows imports this
// folder, so these packages never reach a production scene, a slot pin or a delivered video.
import { registerRoot } from "remotion";
import { BenchmarkRoot } from "./Root";

registerRoot(BenchmarkRoot);
