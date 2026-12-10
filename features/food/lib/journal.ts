import { entryFood, type Entry, type FoodSelection } from "@/lib/health";

export function filterJournal(entries: Entry[], query: string, meal: string) {
  const term = query.trim().toLocaleLowerCase();
  return entries.filter(entry => {
    const food = entryFood(entry);
    return (meal === "all" || entry.meal === meal) &&
      (!term || Boolean(food && `${food.name} ${food.category}`.toLocaleLowerCase().includes(term)));
  });
}

export function recentJournalFoods(entries: Entry[], date: string) {
  const seen = new Set<string | number>();
  return [...entries].reverse().filter(entry => entry.date <= date).flatMap(entry => {
    const food = entryFood(entry);
    const key = entry.customFood ? `custom:${JSON.stringify(entry.customFood)}` : entry.foodId!;
    if (!food || seen.has(key)) return [];
    seen.add(key);
    const selection: FoodSelection = entry.customFood ? { customFood: { ...entry.customFood } } : { foodId: entry.foodId };
    return [{ ...food, id: key, selection }];
  }).slice(0, 5);
}
