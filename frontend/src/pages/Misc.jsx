import { Link } from 'react-router-dom';

const Box = ({ emoji, title, text }) => (
  <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
    <div className="text-6xl">{emoji}</div>
    <h1 className="mt-4 text-3xl font-extrabold">{title}</h1>
    <p className="mt-2 text-slate-500">{text}</p>
    <Link to="/" className="btn btn-primary mt-6">Back to home</Link>
  </div>
);
export const AccessDenied = () => <Box emoji="🔒" title="Access Denied" text="You do not have permission to open this page with your current role." />;
export const NotFound = () => <Box emoji="🧭" title="Page not found" text="The page you are looking for does not exist." />;
