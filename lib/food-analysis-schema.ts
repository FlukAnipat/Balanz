import { photoReferences } from "./photo-nutrition";

// Avoid bounded nested arrays, numeric matchers and catalog-sized enums here:
// Gemini rejects their combined grammar as "too many states for serving".
// Limits and cross-field checks remain enforced by our runtime validators.
const text = { type: "string" };
const number = { type: "number" };
const object = (properties: Record<string, unknown>) => ({
  type: "object", properties, required: Object.keys(properties), additionalProperties: false,
});
const confidence = { type: "string", enum: ["low", "medium", "high"] };
// Provider-side structure complements, but never replaces, runtime validation.
export const foodAnalysisSchema = object({
  scene: text,
  coverage: { type: "string", enum: ["complete", "partial", "uncertain"] },
  warnings: { type: "array", items: text },
  items: {
    type: "array",
    items: object({
      name: text,
      foodId: { type: "integer" },
      servings: number,
      portion: text, confidence, portionConfidence: confidence,
      nutrition: object({
        low: number, high: number, basis: text,
        components: {
          type: "array",
          items: object({
            name: text, grams: number, kcalPer100g: number,
            referenceId: { type: "string", enum: [...Object.keys(photoReferences), "estimate"] },
          }),
        },
      }),
    }),
  },
});
