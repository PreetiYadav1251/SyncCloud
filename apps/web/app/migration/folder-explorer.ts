export type FileItem = {
  id: string;
  file_name: string;
  is_folder: boolean;
  file_size: number | null;
  parent_file_id?: string | null;
};

export function buildFileTree(files: FileItem[]) {
  const byId = new Map(files.map(file => [file.id, file]));
  const children = new Map<string | null, FileItem[]>();
  for (const file of files) {
    if (file.parent_file_id === undefined) continue;
    const siblings = children.get(file.parent_file_id) ?? [];
    siblings.push(file);
    children.set(file.parent_file_id, siblings);
  }

  function ancestors(file: FileItem): FileItem[] | null {
    const chain: FileItem[] = [];
    const seen = new Set([file.id]);
    let parent = file.parent_file_id;
    while (parent !== null) {
      if (typeof parent !== "string" || seen.has(parent)) return null;
      const folder = byId.get(parent);
      if (!folder?.is_folder) return null;
      seen.add(parent);
      chain.unshift(folder);
      parent = folder.parent_file_id;
    }
    return chain;
  }

  function path(file: FileItem): string | null {
    const chain = ancestors(file);
    return chain === null ? null : "/" + [...chain, file].map(item => item.file_name).join("/");
  }

  function descendants(folderId: string): FileItem[] {
    const found: FileItem[] = [];
    const seen = new Set([folderId]);
    const queue = [...(children.get(folderId) ?? [])];
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      if (item.is_folder) queue.push(...(children.get(item.id) ?? []));
      else found.push(item);
    }
    return found;
  }

  return { byId, children, ancestors, path, descendants };
}
