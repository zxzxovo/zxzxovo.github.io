export interface TocHeading {
  depth: 2 | 3;
  slug: string;
  text: string;
}

export interface PostMeta {
  slug: string;
  title: string;
  date: string;
  updated?: string;
  description: string;
  cover?: string;
  categories: string[];
  tags: string[];
  draft: boolean;
  readingMinutes: number;
  wordCount: number;
  toc: TocHeading[];
  excerpt: string;
}

export interface PostItem extends PostMeta {
  html: string;
}

export interface ProjectLink {
  label: string;
  href: string;
}

export interface ProjectItem {
  slug: string;
  title: string;
  description: string;
  status?: string;
  order: number;
  tags: string[];
  cover?: string;
  links: ProjectLink[];
  draft: boolean;
  html: string;
}

export interface FriendItem {
  title: string;
  description: string;
  url: string;
  avatar?: string;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: "github" | "twitter" | "mail" | "send";
}

export interface CategoryInfo {
  key: string;
  name: string;
  description: string;
  count: number;
}

export interface TagInfo {
  name: string;
  count: number;
}

export interface SiteProfile {
  siteName: string;
  siteUrl: string;
  siteDescription: string;
  author: {
    name: string;
    nickname: string;
    avatar: string;
    bio: string[];
  };
  socials: SocialLink[];
  footer: {
    copyrightYears: string;
    owner: string;
    githubUrl: string;
  };
  comments?: {
    server: string;
    site: string;
  };
  categories: Record<string, { name: string; description: string }>;
}

export interface ResumeData {
  title: string;
  subtitle?: string;
  updated?: string;
  html: string;
}

export interface SearchDocument {
  slug: string;
  title: string;
  description: string;
  date: string;
  categories: string[];
  tags: string[];
  excerpt: string;
}

export interface SiteContentBundle {
  profile: SiteProfile;
  homeHtml: string;
  resume: ResumeData;
  posts: PostMeta[];
  categories: CategoryInfo[];
  tags: TagInfo[];
  projects: ProjectItem[];
  friends: FriendItem[];
  searchIndex: SearchDocument[];
  getSsrPostHtml?: (slug: string) => string | undefined;
  loadPostHtml: (slug: string) => Promise<string>;
}
