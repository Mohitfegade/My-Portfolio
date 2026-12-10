export type CredentialEmblem = "orbit" | "nodes" | "signal";

export interface CredentialItem {
  id: string;
  name: string;
  organization: string;
  oneLiner: string;
  year: string;
  link: string;
  emblem: CredentialEmblem;
}

export interface LocationInfo {
  city: string;
  country: string;
  timezone: string;
  label: string;
}

export interface PortraitCardInfo {
  src: string;
  alt: string;
  caption: string;
}

export interface StatusInfo {
  text: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface CurrentlyBuildingInfo {
  label: string;
  value: string;
}

export interface BeyondCodeInfo {
  label: string;
  value: string;
  chips: readonly string[];
}

export interface AboutStatsInfo {
  yearOfStudy: number;
  projectsLabel: string;
  communitiesLabel: string;
  yearLabel: string;
}

export interface AboutData {
  eyebrow: string;
  statement: string;
  highlightedPhrases: readonly string[];
  bio: readonly string[];
  portrait: PortraitCardInfo;
  credentials: readonly CredentialItem[];
  location: LocationInfo;
  status: StatusInfo;
  currentlyBuilding: CurrentlyBuildingInfo;
  beyondCode: BeyondCodeInfo;
  stats: AboutStatsInfo;
}
