import Experience from './Experience';
import { loadExperienceProps } from '../lib/server';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }) {
  const params = await searchParams;
  const invitationToken = typeof params?.invite === 'string' ? params.invite : '';
  const props = await loadExperienceProps(invitationToken);
  return <Experience invitationToken={invitationToken} {...props} />;
}
