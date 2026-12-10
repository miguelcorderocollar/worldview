/** The 11 domains. Kept free of zod so client code can import it cheaply. */
export const DOMAINS = [
  { id: "demography", name: "Demography & population", short: "Demography" },
  { id: "health", name: "Health & biology", short: "Health" },
  { id: "economics", name: "Economics & development", short: "Economics" },
  { id: "psychology", name: "Human nature & psychology", short: "Psychology" },
  { id: "sex-differences", name: "Men & women", short: "Men & women", sensitive: true },
  { id: "group-differences", name: "Populations & groups", short: "Groups", sensitive: true },
  { id: "cultures", name: "Countries & cultures", short: "Cultures", sensitive: true },
  { id: "energy", name: "Energy, environment & climate", short: "Energy & climate" },
  { id: "violence", name: "Violence, crime & conflict", short: "Violence" },
  { id: "education", name: "Education, science & technology", short: "Education & tech" },
  { id: "government", name: "Government & politics", short: "Government" },
] as const;

export type DomainId = (typeof DOMAINS)[number]["id"];
export const DOMAIN_IDS = DOMAINS.map((d) => d.id) as [DomainId, ...DomainId[]];

export const SENSITIVE_DOMAINS: readonly DomainId[] = DOMAINS.filter((d) => "sensitive" in d && d.sensitive).map((d) => d.id);
