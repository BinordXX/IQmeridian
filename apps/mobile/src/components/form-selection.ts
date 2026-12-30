type Source = { id: string; sourceIds?: string[]; issues: string[] };
export function sourceKeys(form?: Source) {
  return form?.sourceIds?.length ? form.sourceIds : form ? [form.id] : [];
}
export function resolveSelection<T extends Source>(forms: T[], ids: string[]) {
  if (!ids.length || new Set(ids).size !== ids.length) return;
  return forms.find((f) => {
    const keys = sourceKeys(f);
    return keys.length === ids.length && ids.every((id) => keys.includes(id));
  });
}
