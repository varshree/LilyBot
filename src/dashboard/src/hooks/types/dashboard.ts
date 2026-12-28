export type NavLeaf = {
  id: string;
  label: string;
  icon: string;
  path: string;
};

export type NavItem = Omit<NavLeaf, "path"> & {
  path: string | null;
  children: NavLeaf[];
};

export type NavSection = {
  title: string;
  items: NavItem[];
};
