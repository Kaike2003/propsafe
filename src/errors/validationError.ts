export class ValidationError extends Error {
  constructor(
    public readonly key: string, // chave i18n OU texto literal
    public readonly params?: Record<string, unknown> // params (opcional)
  ) {
    super(key);
    this.name = "ValidationError";
  }
}
