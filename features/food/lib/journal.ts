import { foods, type Entry } from "@/lib/health";

export function filterJournal(entries: Entry[], query: string, meal: string) {
  const term = query.trim().toLocaleLowerCase();
  return entries.filter(entry => {
    const food = foods.find(food => food.id === entry.foodId);
    return (meal === "all" || entry.meal === meal) &&
      (!term || Boolean(food && `${food.name} ${food.category}`.toLocaleLowerCase().includes(term)));
  });
}

export function recentJournalFoods(entries: Entry[], date: string) {
  const seen = new Set<number>();
  return [...entries].reverse().filter(entry => entry.date <= date).flatMap(entry => {
    const food = foods.find(food => food.id === entry.foodId);
    if (!food || seen.has(food.id)) return [];
    seen.add(food.id);
    return [food];
  }).slice(0, 5);
}
