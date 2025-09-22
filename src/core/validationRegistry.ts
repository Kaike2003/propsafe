// src/validate/validationRegistry.ts
const METADATA_KEY = "st:validations";
export type ValidatorFn = (
  value: any
) =>
  | string[]
  | string
  | null
  | undefined
  | Promise<string[] | string | null | undefined>;

export function registerValidation(
  target: object,
  propertyKey: string,
  fn: ValidatorFn
) {
  // target em decorators é o prototype — gravamos lá
  const proto = target;
  const all = Reflect.getMetadata(METADATA_KEY, proto) || {};
  const list: ValidatorFn[] = all[propertyKey] || [];
  list.push(fn);
  all[propertyKey] = list;
  Reflect.defineMetadata(METADATA_KEY, all, proto);
}

export function getValidationsForInstance(
  instance: object
): Record<string, ValidatorFn[]> {
  const proto = Object.getPrototypeOf(instance);
  return Reflect.getMetadata(METADATA_KEY, proto) || {};
}
