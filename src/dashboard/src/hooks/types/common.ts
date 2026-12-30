export type Pagination = {
  page: number;
  page_size: number;
  total_count: number;
  max_page: number;
  has_prev: boolean;
  has_next: boolean;
};

export type DiscordUserRef = {
  id: string;
  username: string | null;
  global_name?: string | null;
  avatar_url: string | null;
};

export type GuildRef = {
  id: string;
  name: string;
  icon_url: string | null;
};

export type Guild = GuildRef & {
  banner: string | null;
  member_count: number | null;
};

export type RoleRef = {
  id: string;
  name: string;
  icon_url: string | null;
};

export type TypeStats = {
  total: number;
  by_type: Record<string, number>;
};

export type Progress = { current: number; required: number };

export type QuotaPeriod = "1d" | "7d" | "30d";

export type Sentiment = "positive" | "negative" | "neutral";

export type Change = {
  current: number;
  previous: number;
  difference: number;
  percentage_change: number | null;
  sentiment: Sentiment;
};
