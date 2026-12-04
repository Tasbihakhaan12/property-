import { useState } from 'react';
import { api } from '../api';
import { useUI } from '../context/UIContext';

export default function AgentAssign({ property, agents, onDone }) {
  const { toast } = useUI();
  const [val, setVal] = useState(property.assignedAgent?._id || '');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      await api('/assignments', { method: 'POST', body: { propertyId: property._id, agentId: val || null } });
      toast(val ? 'Agent assigned' : 'Agent removed'); onDone?.();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div>
      <label className="label">Assigned agent</label>
      <div className="flex gap-2">
        <select className="input" value={val} onChange={(e) => setVal(e.target.value)}>
          <option value="">No agent</option>
          {agents.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
        <button className="btn btn-ghost" disabled={busy} onClick={save}>Save</button>
      </div>
    </div>
  );
}
