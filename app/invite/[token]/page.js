import Experience from '../../Experience';
import { loadExperienceProps } from '../../../lib/server';

export const dynamic = 'force-dynamic';

export default async function Invitation({ params }) {
  const { token } = await params;
  const invitationToken = typeof token === 'string' ? token : '';
  const props = await loadExperienceProps(invitationToken);
  return <Experience invitationToken={invitationToken} {...props} />;
}
