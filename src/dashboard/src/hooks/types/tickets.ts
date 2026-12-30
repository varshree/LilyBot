import type { GuildRef, Pagination } from "./common";

export type Ticket = {
  id: string;
  guild: GuildRef;
  ticket_type: string;
  reason: string | null;
  timestamp: string | null;
};

export type TicketQuery = {
  page: number;
  guildId: string | null;
  ticketType: string | null;
};

export type TicketsResponse = { tickets: Ticket[]; pagination: Pagination };
export type TicketTypesResponse = { types: string[] };

export type Option = { id: string; name: string };
export type Channels = {
  categories: (Option & { channels: Option[] })[];
  uncategorized: Option[];
};
export type Panel = {
  title: string | null;
  description: string | null;
  footer_text: string | null;
  thumbnail_url: string | null;
};
export type Settings = {
  channel_id: string;
  logging_channel_id: string | null;
  ticket_type: string;
  staff_role_ids: string[];
};
export type Section = {
  id: string;
  label: string;
  description?: string | null;
  emoji?: string | null;
};
export type SectionDetail = Section & {
  channel_id: string | null;
  ticket_base_name: string;
};
export type SectionOptions = {
  channel_emoji: string | null;
  ping_role_ids: string[];
  mention_staff_role: boolean;
  claim_system: boolean;
};
export type FieldType = { type: string; name: string; description: string };
export type Field = {
  label: string;
  type: string;
  description?: string;
  length?: number;
  options: string[];
  min_values?: number;
  max_values?: number;
};
