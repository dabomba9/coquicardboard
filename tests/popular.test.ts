import { describe, expect, it } from "vitest";
import { rankByPeople } from "@/lib/popular";

describe("rankByPeople", () => {
  it("counts each person once and leaves out excluded accounts", () => {
    const rows = [
      { user_id: "a", card_id: "1" }, { user_id: "a", card_id: "1" },
      { user_id: "b", card_id: "2" }, { user_id: "c", card_id: "2" },
      { user_id: "me", card_id: "3" },
    ];
    expect(rankByPeople(rows, new Set(["me"]))).toEqual([{ cardId: "2", people: 2 }, { cardId: "1", people: 1 }]);
  });
});
