import { foods } from "./health";
import { photoReferences } from "./photo-nutrition";

const text = (max: number) => ({ type: "string", description: `Non-empty Thai text, at most ${max} characters.` });
const number = (max: number) => ({ type: "number", minimum: 0, maximum: max });
const object = (properties: Record<string, unknown>) => ({
  type: "object", properties, required: Object.keys(properties), additionalProperties: false,
});
const confidence = { type: "string", enum: ["low", "medium", "high"] };
// Provider-side structure complements, but never replaces, runtime validation.
export const foodAnalysisSchema = object({
  scene: text(500),
  coverage: { type: "string", enum: ["complete", "partial", "uncertain"] },
  warnings: { type: "array", maxItems: 10, items: text(300) },
  items: {
    type: "array", maxItems: 10,
    items: object({
      name: text(100),
      foodId: { type: "integer", enum: [0, ...foods.map(food => food.id)] },
      servings: { type: "number", enum: [1] },
      portion: text(200), confidence, portionConfidence: confidence,
      nutrition: object({
        low: number(10000), high: number(10000), basis: text(600),
        components: {
          type: "array", minItems: 1, maxItems: 15,
          items: object({
            name: text(100), grams: number(3000), kcalPer100g: number(950),
            referenceId: { type: "string", enum: [...Object.keys(photoReferences), "estimate"] },
          }),
        },
      }),
    }),
  },
});
