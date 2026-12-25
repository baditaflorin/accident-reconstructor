import { describe, expect, it } from "vitest";
import { PLACEHOLDER_NOTE, withPlaceholderNote } from "./placeholderNote";
import { sampleArtifact } from "./sampleArtifact";

describe("withPlaceholderNote", () => {
  it("says once that a server result is not a measurement", () => {
    const once = withPlaceholderNote({ ...sampleArtifact, caseId: "case-1" });
    const twice = withPlaceholderNote(once);

    expect(once.quality.warnings[0]).toBe(PLACEHOLDER_NOTE);
    expect(once.reportMarkdown).toMatch(/^Not a measurement\./);
    expect(twice).toBe(once);
  });
});
