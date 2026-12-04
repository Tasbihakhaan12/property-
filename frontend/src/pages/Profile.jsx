import { useState } from 'react';
import { api, uploadImage } from '../api';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import Badge from '../components/Badge';

export default function Profile() {
  const { user, setUser } = useAuth(); const { toast } = useUI();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', password: '' });
  const [busy, setBusy] = useState(false); const [up, setUp] = useState(false);

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const body = { name: f.name, phone: f.phone }; if (f.password) body.password = f.password;
      setUser(await api(`/users/${user._id}`, { method: 'PUT', body })); setF({ ...f, password: '' }); toast('Profile updated');
    } catch (er) { toast(er.message, 'error'); } finally { setBusy(false); }
  };
  const pic = async (e) => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    setUp(true);
    try {
      const image = await uploadImage(file);
      setUser(await api(`/users/${user._id}`, { method: 'PUT', body: { profileImageUrl: image.url, profileImageFileId: image.fileId } }));
      toast('Profile photo saved to MongoDB');
    } catch (er) { toast(er.message, 'error'); } finally { setUp(false); }
  };
  const removePic = async () => {
    try { setUser(await api(`/users/${user._id}`, { method: 'PUT', body: { profileImageUrl: '' } })); toast('Photo removed'); }
    catch (er) { toast(er.message, 'error'); }
  };
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="card p-6 sm:p-8">
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <img src={user.profileImageUrl || '/images/avatar.png'} alt="" className="h-24 w-24 rounded-full object-cover ring-4 ring-indigo-100" />
          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-extrabold">{user.name}</h1>
            <p className="text-sm text-slate-500">{user.email}</p>
            <div className="mt-1"><Badge>{user.role}</Badge></div>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <label className="btn btn-ghost btn-sm cursor-pointer">{up ? 'Uploading...' : 'Change photo'}<input type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" disabled={up} onChange={pic} /></label>
              {user.profileImageUrl && <button className="btn btn-ghost btn-sm" onClick={removePic}>Remove</button>}
            </div>
          </div>
        </div>
        <form onSubmit={save} className="mt-8 space-y-4">
          <div><label className="label">Full name</label><input className="input" required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div><label className="label">New password (optional)</label><input className="input" type="password" minLength={6} placeholder="Leave empty to keep current" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
        </form>
      </div>
    </div>
  );
}
