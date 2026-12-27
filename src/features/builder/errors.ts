export class BuilderError extends Error { constructor(public status: number, message: string) { super(message); } }
