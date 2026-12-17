import type { LayoutKit } from "../../src/templates/race/kit";
import { fr } from "../../src/templates/race/spec";
import { breach, hits } from "./motion";

export const contacts: LayoutKit["sfx"] = ({ voiceover }) => hits.map((time) => {
    const spoken = voiceover?.some(({ at, dur }) =>
      time >= at - 0.12 && time <= at + dur + 0.12
    );
    return {
      name: time === breach ? "crash" : "deep-hit",
      at: fr(time),
      volume: (time === breach ? 0.28 : 0.16) * (spoken ? 0.65 : 1),
    };
  });
