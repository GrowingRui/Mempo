import { describe, expect, it } from "vitest";
import { addDays } from "./date";
import { myListIds, toggleMyList } from "./mylist";
import { addToMyList, MAX_SHARE, parseShared, shareLink } from "./share";
import { progress, TODAY } from "./test-helpers";

const ORIGIN = "https://mempo.vercel.app";

describe("Share a word list", () => {
  it("puts the ids and the name in the link, and reads them back", () => {
    const link = shareLink(["abolish", "break-down"], "Unit 5, week 3", ORIGIN);
    expect(link).toBe("https://mempo.vercel.app/?list=abolish.break-down&name=Unit%205%2C%20week%203");
    expect(parseShared(link)).toEqual({ ids: ["abolish", "break-down"], name: "Unit 5, week 3" });
  });

  it("leaves the name out when there is none", () => {
    expect(shareLink(["a", "b"], "  ", ORIGIN)).toBe(`${ORIGIN}/?list=a.b`);
    expect(parseShared(`${ORIGIN}/?list=a.b`)).toEqual({ ids: ["a", "b"], name: "" });
  });

  it("shares at most MAX_SHARE words, the first ones", () => {
    const many = Array.from({ length: MAX_SHARE + 20 }, (_, i) => `word${"abcdefghijklmnopqrstuvwxyz"[i % 26]}${"abcdefghij"[Math.floor(i / 26)]}`);
    expect(new Set(many).size).toBe(MAX_SHARE + 20);
    expect(parseShared(shareLink(many, "", ORIGIN))!.ids).toEqual(many.slice(0, MAX_SHARE));
  });

  it("reads pasted text: a link without https, or only the part after ?", () => {
    const want = { ids: ["abolish", "adapt"], name: "" };
    expect(parseShared("mempo.vercel.app/?list=abolish.adapt")).toEqual(want);
    expect(parseShared("?list=abolish.adapt")).toEqual(want);
    expect(parseShared("  list=abolish.adapt ")).toEqual(want);
  });

  it("drops broken ids and repeats, and finds nothing in other text", () => {
    expect(parseShared(`${ORIGIN}/?list=Abolish.abolish..<b>.x1.adapt`)!.ids).toEqual(["abolish", "adapt"]);
    expect(parseShared(`${ORIGIN}/?list=...`)).toBeNull();
    expect(parseShared(`${ORIGIN}/?move=K7M2QX9D`)).toBeNull();
    expect(parseShared("hello")).toBeNull();
    expect(parseShared("")).toBeNull();
  });

  it("keeps a long name short", () => {
    expect(parseShared(`${ORIGIN}/?list=a&name=${"x".repeat(80)}`)!.name).toHaveLength(40);
  });

  it("adds new words to the top of My list in the shared order, and keeps the ones already there", () => {
    let p = toggleMyList(progress(), "old", addDays(TODAY, -3));
    p = toggleMyList(p, "b", addDays(TODAY, -1));
    p = addToMyList(p, ["a", "b", "c"], TODAY);
    expect(myListIds(p)).toEqual(["a", "c", "b", "old"]);
    expect(p.myList.b).toBe(addDays(TODAY, -1)); // not moved
  });
});
