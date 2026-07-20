import * as horse from "./horse.js";
import * as paws from "./paws.js";
import * as ps30 from "./ps30.js";

export const MODELS = { horse, paws, ps30 };

export function getModel(shape) {
  return MODELS[shape] ?? null;
}
