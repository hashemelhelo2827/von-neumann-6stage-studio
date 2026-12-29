export interface RepoLink {
  label: string;
  shortLabel: string;
  path: string;
  url: string;
}

export interface TeamMember {
  name: string;
  handle: string;
  role: string;
  url: string;
}

export const PROJECT_REPOS: RepoLink[] = [
  {
    label: 'Processor RTL (VHDL)',
    shortLabel: 'Processor (VHDL)',
    path: 'Muhmd95/6-stage-pipelined-VonNeumann-processor',
    url: 'https://github.com/Muhmd95/6-stage-pipelined-VonNeumann-processor',
  },
  {
    label: 'Web Studio',
    shortLabel: 'Web Studio',
    path: 'hashemelhelo2827/von-neumann-6stage-studio',
    url: 'https://github.com/hashemelhelo2827/von-neumann-6stage-studio',
  },
];

export const TEAM_MEMBERS: TeamMember[] = [
  {
    name: 'Hashim Elhelo',
    handle: 'hashemelhelo2827',
    role: 'EX1, Hazards & Web',
    url: 'https://github.com/hashemelhelo2827',
  },
  {
    name: 'Mohamed Osama',
    handle: 'Muhmd95',
    role: 'ISA & Decode',
    url: 'https://github.com/Muhmd95',
  },
  {
    name: 'Youmna Mohamed',
    handle: 'Youmna148',
    role: 'Fetch, Memory & WB',
    url: 'https://github.com/Youmna148',
  },
  {
    name: 'Yasmine Ismail',
    handle: 'Jasminex6',
    role: 'EX2 & Integration',
    url: 'https://github.com/Jasminex6',
  },
];
