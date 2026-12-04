export function validDocumentId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value !== '.' &&
    value !== '..' &&
    !value.includes('/') &&
    Buffer.byteLength(value) <= 1500
  );
}

export function assignedAreas(value: unknown): string[] {
  return Array.isArray(value) && value.every(validDocumentId) ? [...new Set<string>(value)] : [];
}

export function normalizeInventoryKey(text: string): string {
  return text.normalize('NFKC').trim().toLowerCase();
}

export function inventoryViewTypes(view: 'activo' | 'historico') {
  return view === 'historico' ? ['archived'] : ['deployable', 'pending', 'undeployable'];
}
