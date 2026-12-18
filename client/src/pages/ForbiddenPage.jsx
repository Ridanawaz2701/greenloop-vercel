import { Link } from 'react-router-dom';
import StateBox from '../components/StateBox.jsx';

export default function ForbiddenPage({ allowed = [], role }) {
  return (
    <StateBox kind="error" title="403 · This page is not for your account type"
      message={`It is only available to ${allowed.join(' or ') || 'other'} accounts${role ? `, and you are signed in as a ${role}` : ''}.`}
      action={<Link className="btn btn-primary" to="/">Back to pickup slots</Link>} />
  );
}
