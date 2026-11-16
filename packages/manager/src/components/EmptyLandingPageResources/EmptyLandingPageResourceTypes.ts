export interface LandingPageLink {
  description?: string;
  external?: boolean;
  pendoId: string;
  text: string;
  to: string;
}

export type LandingPagePlan = LandingPageLink & { description: string };

export interface LandingPagePlanCardsData {
  pendoId: string;
  plans: LandingPagePlan[];
  pricingTo: string;
  title: string;
}

export interface LandingPageResourceSectionData {
  links: LandingPageLink[];
  moreLink?: LandingPageLink;
  title: string;
}
