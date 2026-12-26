import { describe, expect, it } from "vitest";
import { keepPunctuationTogether } from "../typography";

describe("keepPunctuationTogether", () => {
  it("binds French punctuation to the previous word", () => {
    expect(keepPunctuationTogether("Vous tenez un commerce ? Oui !")).toBe("Vous tenez un commerce ? Oui !");
    expect(keepPunctuationTogether("Note : « bon »")).toBe("Note : « bon »");
  });

  it("leaves English and Arabic text untouched", () => {
    expect(keepPunctuationTogether("Run a shop? Give your surplus another chance.")).toBe("Run a shop? Give your surplus another chance.");
    expect(keepPunctuationTogether("هل تدير متجراً؟ نعم")).toBe("هل تدير متجراً؟ نعم");
  });
});
