import "reflect-metadata";
import { addValidator } from "../../core/registry";
import { ValidationError } from "../../errors/validationError";
import { i18n } from "../../lib/i18n/translation";
import { StringRule } from "../../types/stfield/stfield.types";

const META_KEY = Symbol("stfield:rules");

export class StFieldBuilder {
  private rules: StringRule[] = [];

  lowercase(message?: string) {
    this.rules.push({ type: "lowercase", message });
    return this;
  }
  uppercase(message?: string) {
    this.rules.push({ type: "uppercase", message });
    return this;
  }
  noSpaces(message?: string) {
    this.rules.push({ type: "nospaces", message });
    return this;
  }
  number(message?: string) {
    this.rules.push({ type: "number", message });
    return this;
  }
  specialChar(message?: string) {
    this.rules.push({ type: "specialchar", message });
    return this;
  }

  min(value: number, message?: string) {
    this.rules.push({ type: "min", value, message });
    return this;
  }

  max(value: number, message?: string) {
    this.rules.push({ type: "max", value, message });
    return this;
  }

  domains(value: string[], message?: string) {
    this.rules.push({ type: "domains", value, message });
    return this;
  }

  regex(value: RegExp, message?: string) {
    this.rules.push({ type: "regex", value, message });
    return this;
  }

  private checkConflicts() {
    const hasLower = this.rules.some((r) => r.type === "lowercase");
    const hasUpper = this.rules.some((r) => r.type === "uppercase");
    const hasNumber = this.rules.some((r) => r.type === "number");
    const hasNoSpaces = this.rules.some((r) => r.type === "nospaces");
    const hasSpecial = this.rules.some((r) => r.type === "specialchar");

    const minValue = this.rules.find((r) => r.type === "min")?.value as
      | number
      | undefined;
    const maxValue = this.rules.find((r) => r.type === "max")?.value as
      | number
      | undefined;
    const domainRule = this.rules.find((r) => r.type === "domains") as
      | { value: string[] }
      | undefined;
    const regexRules = this.rules.filter((r) => r.type === "regex") as {
      value: RegExp;
    }[];

    // 1. min > max
    if (
      minValue !== undefined &&
      maxValue !== undefined &&
      minValue > maxValue
    ) {
      throw new Error("O valor mínimo não pode ser maior que o valor máximo.");
    }

    // 2. lowercase + uppercase
    if (hasLower && hasUpper) {
      throw new Error(
        "Não pode usar 'lowercase' e 'uppercase' juntos no mesmo campo."
      );
    }

    // 3. number + (lowercase ou uppercase)
    if (hasNumber && (hasLower || hasUpper)) {
      throw new Error(
        "Não pode exigir 'number' junto com 'lowercase' ou 'uppercase'."
      );
    }

    // 4. domains vazio
    if (domainRule && domainRule.value.length === 0) {
      throw new Error("A regra 'domains' não pode ter uma lista vazia.");
    }

    // 5. regex vs outras regras
    for (const regex of regexRules) {
      if (hasNoSpaces && /\s/.test(" " /* espaço */) && regex.value.test(" ")) {
        throw new Error("Conflito: 'nospaces' e regex permitem espaços.");
      }

      if (hasSpecial && !regex.value.test("!@#$%")) {
        throw new Error(
          "Conflito: 'specialchar' exige especiais mas regex os bloqueia."
        );
      }

      if (hasLower && !regex.value.test("a")) {
        throw new Error(
          "Conflito: 'lowercase' exige minúsculas mas regex os bloqueia."
        );
      }

      if (hasUpper && !regex.value.test("A")) {
        throw new Error(
          "Conflito: 'uppercase' exige maiúsculas mas regex os bloqueia."
        );
      }

      if (hasNumber && !regex.value.test("123")) {
        throw new Error(
          "Conflito: 'number' exige dígitos mas regex os bloqueia."
        );
      }
    }

    // 6. regex conflitantes entre si (exemplo simplificado)
    if (regexRules.length > 1) {
      // Exemplo: testar se os regexs nunca aceitam a mesma string
      const testSamples = ["abc", "ABC", "123", "a1B", "!@#", " "];
      const common = testSamples.filter((s) =>
        regexRules.every((r) => r.value.test(s))
      );
      if (common.length === 0) {
        throw new Error(
          "Conflito: regex definidos nunca aceitam a mesma string."
        );
      }
    }
  }

  asDecorator(): PropertyDecorator {
    this.checkConflicts();

    return (target, propertyKey) => {
      for (const rule of this.rules) {
        addValidator(target, propertyKey as string, (value) => {
          const str = String(value ?? ""); // 🔥 garante string sempre

          switch (rule.type) {
            case "lowercase":
              if (/[A-Z]/.test(str)) {
                if (rule.message === undefined) {
                  throw new ValidationError(
                    i18n.t("validation.lowercase", { field: propertyKey })
                  );
                }
                throw new ValidationError(
                  rule.message ?? "validation.lowercase"
                );
              }
              break;

            case "uppercase":
              if (/[a-z]/.test(str)) {
                if (rule.message === undefined) {
                  throw new ValidationError(
                    i18n.t("validation.uppercase", { field: propertyKey })
                  );
                }
                throw new ValidationError(
                  rule.message ?? "validation.uppercase"
                );
              }
              break;

            case "nospaces":
              if (/\s/.test(str)) {
                if (rule.message === undefined) {
                  throw new ValidationError(
                    i18n.t("validation.nospaces", { field: propertyKey })
                  );
                }
                throw new ValidationError(
                  rule.message ?? "validation.nospaces"
                );
              }
              break;

            case "number":
              if (!/\d/.test(str)) {
                if (rule.message === undefined) {
                  throw new ValidationError(
                    i18n.t("validation.number", { field: propertyKey })
                  );
                }
                throw new ValidationError(rule.message ?? "validation.number");
              }
              break;

            case "specialchar":
              if (!/[!@#$%^&*(),.?":{}|<>]/.test(str)) {
                if (rule.message === undefined) {
                  throw new ValidationError(
                    i18n.t("validation.specialchar", { field: propertyKey })
                  );
                }
                throw new ValidationError(
                  rule.message ?? "validation.specialchar"
                );
              }
              break;

            case "min":
              if (typeof rule.value !== "number") {
                throw new ValidationError(
                  i18n.t("config.min", {
                    field: propertyKey,
                    max: rule.value,
                  })
                );
              } else {
                if (typeof value === "string") {
                  if (value.length < rule.value) {
                    if (rule.message === undefined) {
                      throw new ValidationError(
                        i18n.t("validation.min", {
                          field: propertyKey,
                          min: rule.value,
                        })
                      );
                    }
                    throw new ValidationError(rule.message ?? "validation.max");
                  }
                }
              }
              break;

            case "max":
              if (typeof rule.value !== "number") {
                throw new ValidationError(
                  i18n.t("config.max", {
                    field: propertyKey,
                    max: rule.value,
                  })
                );
              } else {
                if (typeof value === "string") {
                  if (value.length > rule.value) {
                    if (rule.message === undefined) {
                      throw new ValidationError(
                        i18n.t("validation.max", {
                          field: propertyKey,
                          max: rule.value,
                        })
                      );
                    }
                    throw new ValidationError(rule.message ?? "validation.max");
                  }
                }
              }
              break;

            case "domains":
              if (!rule.value.some((d) => str.endsWith(d))) {
                if (rule.message === undefined) {
                  throw new ValidationError(
                    i18n.t("validation.domains", {
                      field: propertyKey,
                      domains: rule.value,
                    })
                  );
                }
                throw new ValidationError(
                  rule.message ?? "validation.domains",
                  {
                    domains: rule.value,
                  }
                );
              }
              break;

            case "regex":
              if (!rule.value.test(str)) {
                if (rule.message === undefined) {
                  throw new ValidationError(
                    i18n.t("validation.regex", { field: propertyKey })
                  );
                }
                throw new ValidationError(rule.message ?? "validation.regex");
              }
              break;
          }
        });
      }
    };
  }
}

export function StField(): StFieldBuilder & PropertyDecorator {
  const builder = new StFieldBuilder();

  const decorator = ((target: Object, propertyKey: string | symbol) => {
    return builder.asDecorator()(target, propertyKey);
  }) as any;

  Object.setPrototypeOf(decorator, builder);

  return decorator as StFieldBuilder & PropertyDecorator;
}
