export const copies = new WeakMap<object, string>();

/** A picked file, even one with the same name, can never be uploaded as a statement. */
export function statementPdf(file: object): string {
  const body = copies.get(file);
  if (!body) throw new Error('Only a statement preview may be sent');
  return body;
}
