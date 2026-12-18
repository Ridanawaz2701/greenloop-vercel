import { Link } from 'react-router-dom';
import StateBox from '../components/StateBox.jsx';

export default function NotFoundPage() {
  return <StateBox kind="empty" title="404 · Page not found" message="That address does not exist in GreenLoop."
    action={<Link className="btn btn-primary" to="/">Back to pickup slots</Link>} />;
}
