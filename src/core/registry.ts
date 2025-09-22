export type ValidatorFn = (
  value: unknown,
  ctx: { key: string; instance: any }
) => void | Promise<void>;

const metadata = new Map<string, ValidatorFn[]>();

function metaKey(target: any, key: string) {
  const ctor =
    typeof target === "function" ? target.name : target.constructor.name;
  return `${ctor}.${key}`;
}

export function addValidator(target: any, key: string, validator: ValidatorFn) {
  const k = metaKey(target, key);
  const arr = metadata.get(k) ?? [];
  arr.push(validator);
  metadata.set(k, arr);
}

export function getValidators(instance: any, key: string): ValidatorFn[] {
  const k = `${instance.constructor.name}.${key}`;
  return metadata.get(k) ?? [];
}
