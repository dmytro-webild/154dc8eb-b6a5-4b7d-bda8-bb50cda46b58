export interface Route {
  path: string;
  label: string;
  pageFile: string;
}

export const routes: Route[] = [
  { path: '/', label: 'Početna', pageFile: 'HomePage' },
  { path: '/politika-privatnosti', label: 'Politika privatnosti', pageFile: 'PrivacyPolicyPage' },
];
