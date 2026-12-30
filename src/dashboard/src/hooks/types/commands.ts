export interface BotCommand {
  name: string;
  description: string;
  permissions: string[];
  match: "all" | "any";
  restrict: boolean;
}

export interface CommandCategory {
  id: string;
  commands: (BotCommand & { key: string })[];
}

export type CommandRoles = Record<string, string[]>;

export interface RoleChange {
  commands: string[];
  add: string[];
  remove: string[];
}
