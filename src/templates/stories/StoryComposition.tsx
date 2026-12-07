import React from "react";
import type { VideoSpec } from "../../types";
import { UnderdogComeback } from "../race/UnderdogComeback";
import { RisingFloodChamber } from "../race/RisingFloodChamber";
export const StoryComposition: React.FC<{ video: VideoSpec }> = ({ video }) => {
  if (video.voice !== "none") throw new Error("Standalone stories require voice: none");
  return video.template === "underdog-comeback" ? <UnderdogComeback video={video}/> : <RisingFloodChamber video={video}/>;
};
