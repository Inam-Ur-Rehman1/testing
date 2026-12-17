import type { LayoutKit } from "../../src/templates/race/kit";
import { Gate } from "./Gate";
import { contacts } from "./contacts";

// Import this module rather than index.tsx to avoid a second registerRoot.
export const liftTheGate: LayoutKit = {
  Scene: Gate,
  ownHud: true,
  pos: () => ({ x: 540, y: 960 }),
  wide: () => ({ x: 540, y: 960 }),
  impacts: () => [],
  sfx: contacts,
};
