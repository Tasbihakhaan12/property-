import { useState } from 'react';
import { uploadImage, imgUrl } from '../api';
import { useUI } from '../context/UIContext';

export default function ImageUploader({ images, onChange, max = 8 }) {
  const [busy, setBusy] = useState(false);
  const { toast } = useUI();

  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    if (images.length + files.length > max) return toast(`Maximum ${max} photos allowed`, 'error');
    setBusy(true);
    const added = [];
    try {
      for (const file of files) added.push(await uploadImage(file));
      toast('Photos uploaded to MongoDB');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      if (added.length) onChange([...images, ...added]);
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((image, i) => (
          <div key={image.url} className="group relative aspect-[3/2] overflow-hidden rounded-xl border border-slate-200">
            <img src={imgUrl(image.url)} alt="" className="h-full w-full object-cover" />
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">COVER</span>}
            <button type="button" onClick={() => onChange(images.filter((item) => item.url !== image.url))}
              className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white opacity-90 hover:opacity-100">✕</button>
          </div>
        ))}
        {images.length < max && (
          <label className="flex aspect-[3/2] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50">
            {busy ? <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" /> : <span className="text-2xl">＋</span>}
            {busy ? 'Uploading...' : 'Add photos'}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden disabled={busy} onChange={pick} />
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-400">JPG, PNG, WEBP or GIF • max 4MB each • up to {max} photos • saved in MongoDB</p>
    </div>
  );
}
