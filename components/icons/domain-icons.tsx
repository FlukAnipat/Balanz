import { Activity, Apple, Banana, Bike, Coffee, CookingPot, Drumstick, Dumbbell, Egg, Footprints, Milk, Moon, PersonStanding, Salad, Soup, Sun, Sunrise, Utensils, Waves, Wheat, type LucideIcon } from "lucide-react";
import type { ActivityIconName, FoodIconName } from "@/lib/health";

const foodIcons: Record<FoodIconName, LucideIcon> = {
  meal: Utensils,
  poultry: Drumstick,
  salad: Salad,
  soup: Soup,
  egg: Egg,
  grain: Wheat,
  fruit: Banana,
  dairy: Milk,
  oats: CookingPot,
  coffee: Coffee,
};
const mealIcons: Record<string, LucideIcon> = {
  มื้อเช้า: Sunrise,
  มื้อกลางวัน: Sun,
  มื้อเย็น: Moon,
  ของว่าง: Apple,
};
const activityIcons: Record<ActivityIconName, LucideIcon> = {
  walk: Footprints,
  run: Activity,
  cycle: Bike,
  strength: Dumbbell,
  mobility: PersonStanding,
  swim: Waves,
  activity: Activity,
};

// Consistent decorative SVG badges. Adjacent text provides the accessible name.
function IconBadge({ icon: Icon, className }: { icon: LucideIcon; className: string }) {
  return <span className={className} aria-hidden="true"><Icon size={20} strokeWidth={1.7} focusable="false"/></span>;
}
export function FoodIcon({ name = "meal" }: { name?: FoodIconName }) {
  return <IconBadge icon={foodIcons[name] || Utensils} className="food-icon"/>;
}
export function MealIcon({ meal }: { meal: string }) {
  return <IconBadge icon={mealIcons[meal] || Utensils} className="meal-icon"/>;
}
export function ActivityIcon({ name = "activity" }: { name?: ActivityIconName }) {
  return <IconBadge icon={activityIcons[name] || Activity} className="activity-icon"/>;
}
