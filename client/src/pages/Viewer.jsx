import { PageHeader } from '../components/ui.jsx';
import ResourceMonitor from '../components/ResourceMonitor.jsx';
import Reports from './admin/Reports.jsx';

export default function Viewer() {
  return (
    <>
      <PageHeader title="Library overview" />
      <p className="-mt-3 mb-6 text-sm text-slate-500">Read-only view of computers, study areas and usage.</p>
      <ResourceMonitor />
      <div className="mt-10"><Reports embedded /></div>
    </>
  );
}
