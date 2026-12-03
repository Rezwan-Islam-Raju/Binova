import {
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconGrid,
  IconMail,
  IconMailTemplate,
  IconSliders,
  IconTeam,
  IconUserCheck,
  IconUsers,
  IconWallet,
} from "@/components/icons";

export type SidebarNavItem = {
  label: string;
  name: string;
  Icon: typeof IconGrid;
  managers?: boolean;
};

export const PRIMARY_NAV: SidebarNavItem[] = [
  { label: "Dashboard", name: "dashboard", Icon: IconGrid },
  { label: "Jobs", name: "jobs.index", Icon: IconBriefcase },
  { label: "Applicants", name: "applications.index", Icon: IconUsers },
  { label: "Interviews", name: "interviews.index", Icon: IconCalendar },
];

export const SETTINGS_NAV: SidebarNavItem[] = [
  { label: "Company", name: "settings.company", Icon: IconBuilding, managers: true },
  { label: "Mail", name: "settings.mail", Icon: IconMail, managers: true },
  {
    label: "Mail templates",
    name: "settings.mail-templates",
    Icon: IconMailTemplate,
    managers: true,
  },
  { label: "Job settings", name: "settings.jobs", Icon: IconSliders, managers: true },
  {
    label: "Interviewers",
    name: "settings.interviewers",
    Icon: IconUserCheck,
    managers: true,
  },
  { label: "Team", name: "team.index", Icon: IconTeam },
  { label: "Billing", name: "billing.index", Icon: IconWallet, managers: true },
];
