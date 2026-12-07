import type { Application } from './model';
import { priority } from './priority';
export interface Filters {
  search: string;
  status: string;
  category: string;
  interest: string;
  sort: string;
}
export const defaultFilters: Filters = {
  search: '',
  status: '',
  category: '',
  interest: '',
  sort: 'priority',
};
export function filterApplications(apps: Application[], filters: Filters, today: string) {
  const search = filters.search.trim().toLocaleLowerCase();
  return apps
    .filter(
      (app) =>
        `${app.company} ${app.title}`.toLocaleLowerCase().includes(search) &&
        (!filters.status || app.status === filters.status) &&
        (!filters.category || app.category === filters.category) &&
        (!filters.interest || app.interest === filters.interest),
    )
    .sort(
      (a, b) =>
        (filters.sort === 'deadline'
          ? (a.deadline || '9999').localeCompare(b.deadline || '9999')
          : filters.sort === 'date'
            ? b.applicationDate.localeCompare(a.applicationDate)
            : priority(b, today).score - priority(a, today).score) ||
        a.company.localeCompare(b.company),
    );
}
