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
