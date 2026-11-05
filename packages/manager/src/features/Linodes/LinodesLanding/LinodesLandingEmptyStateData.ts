import {
  docsLink,
  guidesMoreLinkText,
  youtubeChannelLink,
  youtubeMoreLinkText,
} from 'src/utilities/emptyStateLandingUtils';

import type {
  LandingPagePlanCardsData,
  LandingPageResourceSectionData,
} from 'src/components/EmptyLandingPageResources/EmptyLandingPageResourceTypes';
import type {
  ResourcesHeaders,
  ResourcesLinks,
  ResourcesLinkSection,
} from 'src/components/EmptyLandingPageResources/ResourcesLinksTypes';

export const headers: ResourcesHeaders = {
  description:
    'Host your websites, applications, or any other Cloud-based workloads on a scalable and reliable platform.',
  subtitle: 'Cloud-based virtual machines',
  title: 'Linodes',
};

export const gettingStartedGuides: ResourcesLinkSection = {
  links: [
    {
      text: 'Create a Compute Instance',
      to: 'https://techdocs.akamai.com/cloud-computing/docs/create-a-compute-instance',
    },
    {
      text: 'Getting Started with Linode Compute Instances',
      to: 'https://techdocs.akamai.com/cloud-computing/docs/getting-started',
    },
    {
      text: 'Understanding Billing and Payment',
      to: 'https://techdocs.akamai.com/cloud-computing/docs/understanding-how-billing-works',
    },
    {
      text: 'Hosting a Website or Application on Linode',
      to: 'https://www.linode.com/docs/guides/set-up-web-server-host-website/',
    },
  ],
  moreInfo: {
    text: guidesMoreLinkText,
    to: docsLink,
  },
  title: 'Getting Started Guides',
};

export const youtubeLinkData: ResourcesLinkSection = {
  links: [
    {
      external: true,
      text: 'Linode Getting Started Guide',
      to: 'https://www.youtube.com/watch?v=KEK-ZxrGxMA',
    },
    {
      external: true,
      text: 'Common Linux Commands',
      to: 'https://www.youtube.com/watch?v=AVXYq8aL47Q',
    },
    {
      external: true,
      text: 'Copying Files to a Compute Instance',
      to: 'https://www.youtube.com/watch?v=lMC5VNoZFhg',
    },
    {
      external: true,
      text: 'How to use SSH',
      to: 'https://www.youtube.com/watch?v=ZVMckBHd7WA&list=PLTnRtjQN5ieb4XyvC9OUhp7nxzBENgCxJ&index=2',
    },
  ],
  moreInfo: {
    text: youtubeMoreLinkText,
    to: youtubeChannelLink,
  },
  title: 'Video Playlist',
};

export const linkAnalyticsEvent: ResourcesLinks['linkAnalyticsEvent'] = {
  action: 'Click:link',
  category: 'Linodes landing page empty',
};

export const planCards: LandingPagePlanCardsData = {
  pendoId: 'linodes-landing-see-pricing',
  plans: [
    {
      description:
        'Ideal for web servers, databases, backend APIs, and microservices needing general-purpose compute.',
      external: true,
      pendoId: 'linodes-landing-cpu-learn-more',
      text: 'CPU',
      to: 'https://techdocs.akamai.com/cloud-computing/docs/compute-instance',
    },
    {
      description:
        'Designed for parallel processing tasks like AI inference, LLMs, graphics, and massive vector data processing.',
      external: true,
      pendoId: 'linodes-landing-gpu-learn-more',
      text: 'GPU',
      to: 'https://techdocs.akamai.com/cloud-computing/docs/gpu-compute-instances',
    },
    {
      description:
        'Optimized for high-volume live video streaming and VOD transcoding with up to 80% lower cost per stream than general GPUs.',
      external: true,
      pendoId: 'linodes-landing-accelerated-learn-more',
      text: 'Accelerated',
      to: 'https://techdocs.akamai.com/cloud-computing/docs/accelerated-compute-instances',
    },
  ],
  pricingTo: 'https://www.akamai.com/cloud/pricing',
  title: 'Linode plans',
};

export const resourceSections: LandingPageResourceSectionData[] = [
  {
    links: [
      {
        description:
          'Begin setting up the foundational infrastructure for your cloud computing applications and workloads.',
        external: true,
        pendoId: 'linodes-landing-provision-first-linode',
        text: 'Provision your first Linode',
        to: 'https://techdocs.akamai.com/cloud-computing/docs/create-a-compute-instance',
      },
      {
        description:
          'Find core cloud services and hardware configurations deployed across our data centers.',
        external: true,
        pendoId: 'linodes-landing-locate-regional-availability',
        text: 'Locate Regional Availability',
        to: 'https://techdocs.akamai.com/cloud-computing/docs/how-to-choose-a-data-center#product-availability',
      },
      {
        description:
          'Review billing cycles, calculate revenue usage, examine pricing models, caps, and data transfer rates.',
        external: true,
        pendoId: 'linodes-landing-learn-about-billing',
        text: 'Learn about Billing',
        to: 'https://techdocs.akamai.com/cloud-computing/docs/understanding-how-billing-works',
      },
      {
        description:
          'Add a cloud-based firewall service to secure your compute instances.',
        external: true,
        pendoId: 'linodes-landing-configure-firewall',
        text: 'Configure a Firewall',
        to: 'https://techdocs.akamai.com/cloud-computing/docs/create-a-cloud-firewall',
      },
    ],
    moreLink: {
      external: true,
      pendoId: 'linodes-landing-getting-started-docs-view-all',
      text: 'View all',
      to: 'https://techdocs.akamai.com/cloud-computing/docs/compute-instance',
    },
    title: 'Getting started docs',
  },
  {
    links: [
      {
        description:
          'Deploy AI Open Source apps such as CrewAI, Hermes, and more.',
        pendoId: 'linodes-landing-deploy-quick-deploy-app',
        text: 'Deploy a Quick Deploy app',
        to: '/linodes/create/marketplace',
      },
      {
        description: 'Isolate network traffic using a virtual private cloud.',
        pendoId: 'linodes-landing-create-a-vpc',
        text: 'Create a VPC',
        to: '/vpcs/create',
      },
      {
        description:
          'Create a persistent storage device to store any type of data.',
        pendoId: 'linodes-landing-add-a-volume',
        text: 'Add a Volume',
        to: '/volumes',
      },
      {
        description: 'Find the best region for your location.',
        external: true,
        pendoId: 'linodes-landing-run-a-region-speedtest',
        text: 'Run a region speedtest',
        to: 'https://www.akamai.com/cloud/speed-test',
      },
    ],
    title: 'Scale your cloud',
  },
];
