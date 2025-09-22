import { ValidationError } from "../errors/validationError";
import { getValidators } from "./registry";

type ValidationErrors = Record<string, string[]>;

export interface ValidateOptions {
  t?: (key: string, params?: Record<string, unknown>) => string; // opcional
  fields?: string[]; // opcional
}

export async function validateDecorators<T extends object>(
  instance: T,
  opts: ValidateOptions = {}
): Promise<T> {
  const { t, fields } = opts;
  const errors: ValidationErrors = {};

  const keys = fields ?? Object.keys(instance as any);

  for (const key of keys) {
    const validators = getValidators(instance, key);
    if (!validators.length) continue;

    const value = (instance as any)[key];

    for (const validate of validators) {
      try {
        await Promise.resolve(validate(value, { key, instance }));
      } catch (err) {
        const push = (msg: string) => {
          (errors[key] ||= []).push(msg);
        };

        if (err instanceof ValidationError) {
          const msg = t ? t(err.key, err.params) : err.key; // se tiver i18n, traduz; senão usa a chave como texto
          push(msg);
        } else if (err instanceof Error) {
          push(err.message);
        } else {
          push(String(err));
        }
      }
    }
  }

  if (Object.keys(errors).length) throw errors;
  return instance;
}
