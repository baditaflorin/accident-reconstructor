import type { Artifact } from "../../api/client";

// internal/reconstruction/estimate.go makes the track, the points and the speed
// from the length of the video and the typed reference. It never looks at the
// picture, so every result of that server carries this note, also in the file.
export const PLACEHOLDER_NOTE =
  "The server in this version does not measure what the video shows: its track and speed are placeholders, made from the length of the video and a length you type.";

export function withPlaceholderNote(artifact: Artifact): Artifact {
  if (artifact.quality.warnings.includes(PLACEHOLDER_NOTE)) {
    return artifact;
  }

  return {
    ...artifact,
    quality: {
      ...artifact.quality,
      warnings: [PLACEHOLDER_NOTE, ...artifact.quality.warnings],
    },
    reportMarkdown: `Not a measurement. ${PLACEHOLDER_NOTE}\n\n${artifact.reportMarkdown}`,
  };
}
