export interface LandingPageLink {
  description?: string;
  external?: boolean;
  text: string;
  to: string;
}

export type LandingPagePlan = LandingPageLink & { description: string };

export interface LandingPagePlanCardsData {
  plans: LandingPagePlan[];
  pricingTo: string;
  title: string;
}

export interface LandingPageResourceSectionData {
  links: LandingPageLink[];
  moreLink?: LandingPageLink;
  title: string;
}
