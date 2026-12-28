export type User = {
  id: string;
  username: string;
  global_name: string | null;
  discriminator: string;

  avatar_url: string;
  banner_url: string | null;
  accent_color: number | null;

  avatar_decoration: { asset: string } | null;
  collectibles: {
    nameplate: { asset: string } | null;
  } | null;

  bot: boolean;
  system: boolean;
  premium_type: number;
};
