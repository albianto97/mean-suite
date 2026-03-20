export type ProjectKey = 'sanremo' | 'regali' | 'spese' | 'pingpong';

export type ProjectConfig = {
    key: ProjectKey;
    label: string;
    route: string;
    dashboardRoute: string;
    theme: 'violet' | 'green' | 'blue' | 'orange';
};

export const PROJECTS: ProjectConfig[] = [
    {
        key: 'sanremo',
        label: 'Sanremo',
        route: '/sanremo',
        dashboardRoute: '/sanremo/dashboard',
        theme: 'violet',
    },
    {
        key: 'regali',
        label: 'Sito regali',
        route: '/regali',
        dashboardRoute: '/regali/dashboard',
        theme: 'green',
    },
    {
        key: 'spese',
        label: 'Spese',
        route: '/spese',
        dashboardRoute: '/spese/dashboard',
        theme: 'blue',
    },
    {
        key: 'pingpong',
        label: 'Pingpong',
        route: '/pingpong',
        dashboardRoute: '/pingpong/dashboard',
        theme: 'orange',
    },
];

export function getProjectByKey(key: string | null | undefined) {
    return PROJECTS.find(p => p.key === key);
}