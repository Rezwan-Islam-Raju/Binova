import { useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PRIMARY_NAV, SETTINGS_NAV } from '@/components/layout/nav';
import { EmptyState } from '@/components/ui';

/** For modules whose screens aren't built yet; used to show the sidebar and shell */
export function PlaceholderPage() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const item = [...PRIMARY_NAV, ...SETTINGS_NAV].find((n) => n.to === pathname);
    const title = item?.label ?? 'My profile';

    return (
        <AppShell title={title}>
            <EmptyState
                title={`${title} screen comes in a later sprint`}
                description="The shell, navigation and components are ready. Build this page from the design system."
                actionLabel="Open design system"
                onAction={() => navigate('/')}
            />
        </AppShell>
    );
}
