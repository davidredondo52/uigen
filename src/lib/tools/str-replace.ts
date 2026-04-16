import { tool } from "ai";
import { z } from "zod";
import { VirtualFileSystem } from "@/lib/file-system";

const TextEditorParameters = z.object({
  command: z
    .enum(["view", "create", "str_replace", "insert", "undo_edit"])
    .describe("The operation to perform"),
  path: z.string().describe("The path to the file"),
  file_text: z
    .string()
    .optional()
    .describe("The content of the file (for create command)"),
  insert_line: z
    .number()
    .optional()
    .describe("The line number to insert at"),
  new_str: z
    .string()
    .optional()
    .describe("The new string to insert or replace with"),
  old_str: z
    .string()
    .optional()
    .describe("The old string to replace"),
  view_range: z
    .array(z.number())
    .optional()
    .describe("The range of lines to view [start, end]"),
});

export const buildStrReplaceTool = (fileSystem: VirtualFileSystem) => {
  return tool({
    description:
      "Create, view, or edit files in the file system. Use this tool to create new files or modify existing files.",
    parameters: TextEditorParameters,
    execute: async ({
      command,
      path,
      file_text,
      insert_line,
      new_str,
      old_str,
      view_range,
    }: z.infer<typeof TextEditorParameters>) => {
      switch (command) {
        case "view":
          return fileSystem.viewFile(
            path,
            view_range as [number, number] | undefined
          );

        case "create":
          return fileSystem.createFileWithParents(path, file_text || "");

        case "str_replace":
          return fileSystem.replaceInFile(path, old_str || "", new_str || "");

        case "insert":
          return fileSystem.insertInFile(path, insert_line || 0, new_str || "");

        case "undo_edit":
          return `Error: undo_edit command is not supported in this version. Use str_replace to revert changes.`;
      }
    },
  });
};
