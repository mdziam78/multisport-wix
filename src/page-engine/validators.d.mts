type Validator = ((value: unknown) => boolean) & { errors?: { instancePath: string; keyword: string; params: Record<string, unknown> }[] | null };
export const draft: Validator;
export const published: Validator;
