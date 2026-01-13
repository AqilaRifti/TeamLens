import { NavItem } from '@/types';

/**
 * Navigation configuration for Scouting Report Generator
 */
export const navItems: NavItem[] = [
  {
    title: 'Scouting',
    url: '/dashboard/scouting',
    icon: 'target',
    isActive: true,
    shortcut: ['s', 's'],
    items: [
      {
        title: 'Overview',
        url: '/dashboard/scouting',
        icon: 'dashboard'
      },
      {
        title: 'New Report',
        url: '/dashboard/scouting/new',
        icon: 'add',
        shortcut: ['s', 'n']
      },
      {
        title: 'History',
        url: '/dashboard/scouting/history',
        icon: 'history'
      }
    ]
  },
  {
    title: 'Account',
    url: '#',
    icon: 'account',
    isActive: true,
    items: [
      {
        title: 'Login',
        shortcut: ['l', 'l'],
        url: '/',
        icon: 'login'
      }
    ]
  }
];
