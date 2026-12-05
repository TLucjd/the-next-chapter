import AdminClient from './AdminClient';
import { db } from '../../lib/db';
import { defaultEvent } from '../../lib/event';
import { authConfigured, configured, getPublicEvent, resolveAdminSession } from '../../lib/server';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const ready = configured() && authConfigured();
  const session = ready ? await resolveAdminSession() : null;

  if (!session) {
    return (
      <AdminClient
        initialAdmin={null}
        initialGuests={[]}
        initialEvent={defaultEvent}
        authReady={ready}
      />
    );
  }

  let initialGuests = [];
  let initialEvent = defaultEvent;
  try {
    const [guests, event] = await Promise.all([
      db('guests?select=*&order=created_at.desc'),
      getPublicEvent(),
    ]);
    initialGuests = guests || [];
    initialEvent = event || defaultEvent;
  } catch {
    // Client will surface errors on action/reload if DB query fails transiently.
  }

  return (
    <AdminClient
      initialAdmin={{ email: session.user.email }}
      initialGuests={initialGuests}
      initialEvent={initialEvent}
      authReady={ready}
    />
  );
}
