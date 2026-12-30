// Pure: which cards the most people want or own. Counts people, not rows.

export type Popular = { cardId: string; people: number };

export function rankByPeople(rows: { user_id: string; card_id: string }[], exclude: ReadonlySet<string>, limit = 8): Popular[] {
  const byCard = new Map<string, Set<string>>();
  for (const r of rows) {
    if (exclude.has(r.user_id)) continue;
    (byCard.get(r.card_id) ?? byCard.set(r.card_id, new Set()).get(r.card_id)!).add(r.user_id);
  }
  return [...byCard.entries()]
    .map(([cardId, users]) => ({ cardId, people: users.size }))
    .sort((a, b) => b.people - a.people || a.cardId.localeCompare(b.cardId))
    .slice(0, limit);
}
