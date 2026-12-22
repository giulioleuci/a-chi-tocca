import { Directory, File } from "expo-file-system";

export type BackupFileResult = "done" | "canceled";

/** Lets the person pick a folder and writes the backup there. */
export async function saveBackupFile(name: string, content: string): Promise<BackupFileResult> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return "canceled";
  }
  const file = folder.createFile(name, "application/json");
  file.write(content);
  return "done";
}

/** Lets the person pick a backup file and returns its text, or null when they cancel. */
export async function openBackupFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ["application/json"] });
  if (picked.canceled) return null;
  return picked.result.text();
}
