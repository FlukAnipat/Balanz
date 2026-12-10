import { initialStore, type CustomFood, type Entry, type Exercise, type Profile, type StepDay, type Store, type Weight } from "./health";
import { isCustomFood } from "./custom-food";

export type HealthAction =
  | { type: "hydrate"; store: Store }
  | { type: "profile/save"; profile: Profile }
  | { type: "food/add"; entries: Entry[] }
  | { type: "food/remove"; id: string }
  | { type: "food/update-servings"; id: string; servings: number }
  | { type: "food/update-custom"; id: string; servings: number; food: CustomFood }
  | { type: "water/change"; date: string; amount: number }
  | { type: "weight/save"; weight: Weight }
  | { type: "exercise/add"; exercise: Exercise }
  | { type: "exercise/remove"; id: string }
  | { type: "steps/save"; days: StepDay[] }
  | { type: "steps/remove"; date: string }
  | { type: "reset" };

// Pure state transitions. No browser, UI, network, or storage dependencies.
export function healthReducer(store: Store, action: HealthAction): Store {
  switch (action.type) {
    case "hydrate": return action.store;
    case "profile/save": return { ...store, profile: action.profile, configured: true };
    case "food/add": return { ...store, entries: [...store.entries, ...action.entries.filter(item => !store.entries.some(entry => entry.id === item.id))] };
    case "food/remove": return { ...store, entries: store.entries.filter(entry => entry.id !== action.id) };
    case "food/update-servings": {
      if (!Number.isFinite(action.servings) || action.servings < .25 || action.servings > 10) return store;
      return { ...store, entries: store.entries.map(entry => entry.id === action.id ? { ...entry, servings: action.servings } : entry) };
    }
    case "food/update-custom": {
      if (!isCustomFood(action.food) || !Number.isFinite(action.servings) || action.servings < .25 || action.servings > 10) return store;
      return { ...store, entries: store.entries.map(entry => entry.id === action.id && entry.customFood
        ? { ...entry, servings: action.servings, customFood: { ...action.food } } : entry) };
    }
    case "water/change": return { ...store, water: { ...store.water, [action.date]: Math.max(0, (store.water[action.date] || 0) + action.amount) } };
    case "weight/save": return {
      ...store,
      weights: [...store.weights.filter(weight => weight.date !== action.weight.date), action.weight].sort((a, b) => a.date.localeCompare(b.date)),
    };
    case "exercise/add": return store.exercises.some(item => item.id === action.exercise.id) ? store : { ...store, exercises: [...store.exercises, action.exercise] };
    case "exercise/remove": return { ...store, exercises: store.exercises.filter(entry => entry.id !== action.id) };
    case "steps/save": return { ...store, steps: { ...store.steps, ...Object.fromEntries(action.days.map(day => [day.date, day])) } };
    case "steps/remove": {
      const steps = { ...store.steps };
      delete steps[action.date];
      return { ...store, steps };
    }
    case "reset": return initialStore;
  }
}
