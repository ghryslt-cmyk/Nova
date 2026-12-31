import { useState, type FormEvent } from "react";
import { api, useApi } from "./api";
import { TABLES } from "../shared/tables";
export default function Admin() {
  const [table, setTable] = useState("products"), [edit, setEdit] = useState<any>(null), [msg, setMsg] = useState("");
  const { data, error, load } = useApi(`admin/${table}`);
  const run = async (f: () => Promise<unknown>, ok: string) => { try { await f(); setMsg(ok); setEdit(null); load(); } catch (e) { setMsg((e as Error).message); } };
  const save = (e: FormEvent) => { e.preventDefault(); run(() => api(`admin/${table}${edit.id ? "/" + edit.id : ""}`, { method: edit.id ? "PUT" : "POST", body: JSON.stringify(edit) }), "Saved"); };
  const fresh = () => Object.fromEntries(TABLES[table].map(c => [c, c === "available" ? 1 : ["published","featured","sort_order"].includes(c) ? 0 : ""]));
  return <div className="max-w-5xl mx-auto p-5 grid gap-5 md:grid-cols-[180px_1fr]">
    <aside className="flex md:flex-col gap-2 flex-wrap items-start">{Object.keys(TABLES).map(t => <button key={t} className={t === table ? "font-bold underline" : ""} onClick={() => { setTable(t); setEdit(null); setMsg(""); }}>{t.replace("_", " ")}</button>)}</aside>
    <main>
      <p role="status">{msg || error}</p>
      <label className="row">Upload image (then paste its address into an image field)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { setMsg("Image address: " + (await api("admin/media", { method: "POST", body: f })).url); } catch (x) { setMsg((x as Error).message); } }} /></label>
      {edit ? <form onSubmit={save} className="grid gap-3">{TABLES[table].map(c => <label key={c}>{c}{["available","published","featured"].includes(c) ? " (1 = yes, 0 = no)" : ""}<textarea rows={["description","features","value"].includes(c) ? 4 : 1} value={edit[c] ?? ""} onChange={e => setEdit({ ...edit, [c]: e.target.value })} /></label>)}<button className="btn">Save</button><button type="button" onClick={() => setEdit(null)}>Cancel</button></form>
      : <>{TABLES[table].length > 0 && <button className="btn" onClick={() => setEdit(fresh())}>Add new</button>}
        {!data ? (!error && <p>Loading…</p>) : data.map((r: any) => <div key={r.id} className="row">
          <p className="whitespace-pre-line">{table === "submissions" ? `${r.kind}: ${r.name}, ${r.contact}\n${r.category ?? ""} ${r.portfolio_url ?? ""}\n${r.message}` : `#${r.id} ${r.title ?? r.name ?? r.key}`}</p>
          {TABLES[table].length > 0 && <button className="underline mr-4" onClick={() => setEdit(r)}>Edit</button>}
          <button className="underline" onClick={() => confirm("Delete this item?") && run(() => api(`admin/${table}/${r.id}`, { method: "DELETE" }), "Deleted")}>Delete</button></div>)}</>}
    </main></div>;
}
