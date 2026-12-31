import { useState, type FormEvent, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { api, useApi } from "./api";
import Admin from "./admin";
import "./style.css";
type Line = { key: string; title: string; price: number | null; qty: number };
const rp = (n?: number | null) => (n == null ? "Tanya harga" : "Rp" + n.toLocaleString("id-ID"));
const wa = (no: string, text: string) => `https://wa.me/${no.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
const readCart = (): Line[] => { try { return JSON.parse(localStorage.getItem("nova-cart") ?? "[]"); } catch { return []; } };
function useCart() {
  const [cart, set] = useState(readCart);
  const save = (c: Line[]) => { set(c); try { localStorage.setItem("nova-cart", JSON.stringify(c)); } catch { /* private mode */ } };
  const add = (l: Line) => save(cart.some(x => x.key === l.key) ? cart.map(x => x.key === l.key ? { ...x, price: l.price, qty: x.qty + l.qty } : x) : [...cart, l]);
  return { cart, save, add };
}
type Cart = ReturnType<typeof useCart>;
const Pic = ({ x }: { x: any }) => x.image
  ? <img src={x.image} alt={x.title} loading="lazy" className="w-full aspect-square object-cover" />
  : <div aria-hidden className="aspect-square grid place-items-center bg-[#dfe4fb] text-[#2743d6] text-6xl font-bold">{x.title.replace(/^Sample: /, "")[0]}</div>;
const Title = ({ children, href }: { children: ReactNode; href?: string }) =>
  <div className="flex justify-between items-end mt-10 mb-4"><h2 className="text-2xl font-bold">{children}</h2>{href && <a href={href} className="text-[#2743d6] font-bold">Lihat semua</a>}</div>;
const Card = ({ p }: { p: any }) => <a href={`/products/${p.id}`} className="card flex flex-col hover:border-[#2743d6]">
  <div className="relative"><Pic x={p} />{(p.available === 0 || p.featured === 1) && <span className="absolute top-2 left-2 rounded px-2 py-0.5 text-xs font-bold bg-[#ffb020]">{p.available === 0 ? "Habis" : "Unggulan"}</span>}</div>
  <div className="p-3 flex-1"><h3 className="font-bold leading-snug">{p.title}</h3><p className="text-sm text-gray-600 line-clamp-2">{p.summary}</p><p className="mt-2 text-lg font-bold text-[#2743d6]">{p.price != null && <span className="text-xs text-gray-500">Mulai </span>}{rp(p.price)}</p></div></a>;
function Load({ path, children }: { path: string; children: (d: any) => ReactNode }) {
  const { data, error } = useApi(path);
  if (error) return <p role="alert" className="card p-6">{error}</p>;
  if (!data) return <div className="card h-40 animate-pulse" aria-label="Memuat" />;
  return Array.isArray(data) && !data.length ? <p className="card p-6">Belum ada yang ditampilkan.</p> : <>{children(data)}</>;
}
function Catalog() {
  const [q, setQ] = useState(new URLSearchParams(location.search).get("q") ?? ""), [cat, setCat] = useState(Number(new URLSearchParams(location.search).get("cat"))), [sort, setSort] = useState(""), [n, setN] = useState(12);
  const cats = useApi("categories").data ?? [];
  return <><Title>Semua produk</Title>
    <div className="flex gap-2 overflow-x-auto pb-3">{[{ id: 0, name: "Semua" }, ...cats].map((c: any) => <button key={c.id} className={`chip ${cat === c.id ? "on" : ""}`} onClick={() => setCat(c.id)}>{c.name}</button>)}</div>
    <div className="grid sm:grid-cols-[1fr_200px] gap-2 mb-4"><input aria-label="Cari" placeholder="Cari produk" value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Urutkan" value={sort} onChange={e => setSort(e.target.value)}><option value="">Unggulan dulu</option><option value="new">Terbaru</option><option value="low">Harga terendah</option><option value="high">Harga tertinggi</option></select></div>
    <Load path="products">{d => {
      const list = d.filter((p: any) => (!cat || p.category_id === cat) && `${p.title} ${p.summary ?? ""}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a: any, b: any) => sort === "new" ? b.id - a.id : sort === "low" ? (a.price ?? 1e15) - (b.price ?? 1e15) : sort === "high" ? (b.price ?? -1) - (a.price ?? -1) : 0);
      return <><div className="grid-p">{list.slice(0, n).map((p: any) => <Card key={p.id} p={p} />)}</div>{!list.length && <p className="card p-6">Produk tidak ditemukan.</p>}{list.length > n && <button className="btn2 mt-4" onClick={() => setN(n + 12)}>Muat lagi</button>}</>;
    }}</Load></>;
}
function Detail({ p, s, cart }: { p: any; s: any; cart: Cart }) {
  const [i, setI] = useState(0), [qty, setQty] = useState(1), [done, setDone] = useState(false);
  const k = p.packages[i];
  return <><div className="grid md:grid-cols-2 gap-6 mt-6">
    <div className="card self-start"><Pic x={p} /></div>
    <div><h1 className="text-3xl font-bold">{p.title}</h1><p className="text-gray-600">{p.summary}</p>
      <p className="my-4 text-3xl font-bold text-[#2743d6]">{rp(k?.price)}</p>
      <fieldset className="grid gap-2"><legend className="font-bold mb-2">Pilih paket</legend>{p.packages.map((x: any, j: number) => <label key={x.id} className={`card p-3 flex gap-3 ${i === j ? "!border-[#2743d6] !border-2" : ""}`}><input type="radio" name="pkg" checked={i === j} onChange={() => { setI(j); setDone(false); }} /><span><b>{x.name}</b> ({rp(x.price)})<span className="block text-sm text-gray-600">{x.description}</span></span></label>)}</fieldset>
      {p.available === 0 ? <p className="mt-4 font-bold">Stok sedang habis.</p> : <>
        {k && <><label className="block w-28 my-3">Jumlah<input type="number" min={1} max={99} value={qty} onChange={e => setQty(Math.min(99, Math.max(1, Math.floor(+e.target.value) || 1)))} /></label>
          <button className="btn mr-2" onClick={() => { cart.add({ key: `${p.id}-${k.id}`, title: `${p.title} (${k.name})`, price: k.price, qty }); setDone(true); }}>Tambah ke keranjang</button></>}
        {s.whatsapp && <a className="btn2 mt-2" href={wa(s.whatsapp, `Halo NOVA, saya mau tanya ${p.title}${k ? `, paket ${k.name}, ${rp(k.price)}` : ""}.`)}>Konsultasi via WhatsApp</a>}
        <p role="status" className="mt-2">{done && <a className="underline" href="/cart">Sudah masuk. Buka keranjang</a>}</p></>}
    </div></div>
    <div className="card p-5 mt-6"><h2 className="text-xl font-bold mb-2">Deskripsi</h2><p className="whitespace-pre-line">{p.description}</p>{p.features && <ul className="list-disc pl-5 mt-3">{p.features.split("\n").filter(Boolean).map((f: string) => <li key={f}>{f}</li>)}</ul>}</div>
    <Title>Produk lainnya</Title><Load path="products">{d => <div className="grid-p">{d.filter((x: any) => x.id !== p.id).sort((a: any) => a.category_id === p.category_id ? -1 : 1).slice(0, 4).map((x: any) => <Card key={x.id} p={x} />)}</div>}</Load></>;
}
function CartPage({ s, cart: { cart, save } }: { s: any; cart: Cart }) {
  const [name, setName] = useState(""), total = cart.reduce((t, l) => t + (l.price ?? 0) * l.qty, 0);
  if (!cart.length) return <div className="card p-8 mt-8 text-center"><p className="mb-4">Keranjang masih kosong.</p><a className="btn" href="/products">Belanja sekarang</a></div>;
  const text = `Halo NOVA, saya ${name || "pembeli"} mau pesan:\n${cart.map(l => `- ${l.title} x${l.qty}, ${rp(l.price)}`).join("\n")}\nPerkiraan total: ${rp(total)}`;
  return <><Title>Keranjang</Title><div className="grid md:grid-cols-[1fr_300px] gap-4 items-start">
    <ul className="card divide-y divide-gray-200">{cart.map(l => <li key={l.key} className="p-4 flex flex-wrap gap-3 items-center"><div className="mr-auto"><b>{l.title}</b><p>{rp(l.price)}</p></div>
      <button className="chip" aria-label="Kurangi" onClick={() => save(cart.map(x => x === l ? { ...l, qty: Math.max(1, l.qty - 1) } : x))}>−</button>{l.qty}<button className="chip" aria-label="Tambah" onClick={() => save(cart.map(x => x === l ? { ...l, qty: l.qty + 1 } : x))}>+</button>
      <button className="underline text-red-700" onClick={() => save(cart.filter(x => x !== l))}>Hapus</button></li>)}</ul>
    <div className="card p-4 grid gap-3"><p className="flex justify-between text-lg font-bold"><span>Total</span><span>{rp(total)}</span></p><label>Nama kamu<input value={name} onChange={e => setName(e.target.value)} /></label>
      {s.whatsapp ? <a className="btn" href={wa(s.whatsapp, text)}>Checkout via WhatsApp</a> : <p>Nomor WhatsApp belum diatur.</p>}
      <p className="text-sm text-gray-600">Harga dan pembayaran dikonfirmasi lewat chat.</p>
      {s.payment_instructions && <details><summary>Cara bayar ({s.payment_provider})</summary><p className="whitespace-pre-line">{s.payment_instructions}</p>{s.payment_qris_image && <img src={s.payment_qris_image} alt="Kode QRIS" />}</details>}</div></div></>;
}
function Shelf({ kind, no }: { kind: string; no?: string }) {
  return <Load path={kind}>{d => <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{d.map((x: any) => <article key={x.id} className="card flex flex-col"><Pic x={x} /><div className="p-4 flex-1 flex flex-col gap-2"><h3 className="text-lg font-bold">{x.title}</h3><p className="text-sm">{x.description}</p>
    {kind === "pc_builds" && <dl className="text-sm">{["usage","cpu","gpu","motherboard","ram","storage","psu","pc_case","cooling"].filter(k => x[k]).map(k => <div key={k} className="flex justify-between gap-3 border-t border-gray-200 py-1"><dt className="capitalize text-gray-500">{k === "usage" ? "Kegunaan" : k.replace("pc_", "")}</dt><dd className="text-right">{x[k]}</dd></div>)}</dl>}
    {kind !== "portfolio" && <p className="font-bold text-[#2743d6] mt-auto">{kind === "services" ? [x.pricing, x.turnaround].filter(Boolean).join(", ") : rp(x.price)}{x.available === 0 && " (tidak tersedia)"}</p>}
    {no && <a className="btn" href={wa(no, `Halo NOVA, saya tertarik dengan ${x.title}.`)}>Tanya via WhatsApp</a>}</div></article>)}</div>}</Load>;
}
function Contact({ kind }: { kind: string }) {
  const [msg, setMsg] = useState("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget;
    try { await api("submissions", { method: "POST", body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), kind }) }); form.reset(); setMsg("Pesan terkirim. Kami akan menghubungi kamu."); }
    catch (x) { setMsg((x as Error).message); }
  }
  return <form onSubmit={send} className="card p-5 grid gap-3 max-w-lg mx-auto">
    <label>Nama<input name="name" required /></label><label>WhatsApp atau email<input name="contact" required /></label><label>Kategori layanan<input name="category" /></label>
    {kind === "collaboration" && <label>Link portofolio<input name="portfolio_url" type="url" /></label>}
    <label>Ceritakan kebutuhanmu<textarea name="message" rows={5} required /></label><input name="website" tabIndex={-1} autoComplete="off" className="!hidden" />
    <button className="btn">Kirim pesan</button><p role="status">{msg}</p></form>;
}
const NAV = [["/products","Produk"],["/pc-build","Rakit PC"],["/services","Jasa kreatif"],["/collaboration","Kolaborasi"],["/minecraft","Minecraft"],["/contact","Kontak"]];
function Site() {
  const cart = useCart(), { data: s = {} } = useApi("settings"), [, page, id] = location.pathname.split("/");
  const count = cart.cart.reduce((t, l) => t + l.qty, 0);
  return <>
    <header className="sticky top-0 z-10 bg-white border-b border-gray-200"><div className="max-w-6xl mx-auto px-4">
      <div className="flex items-center gap-3 py-3"><a href="/" className="text-2xl font-bold text-[#2743d6]">{s.site_title ?? "NOVA"}</a>
        <form action="/products" className="flex-1 min-w-0"><input name="q" aria-label="Cari produk" placeholder="Cari di NOVA" /></form>
        <a href="/cart" className="btn whitespace-nowrap">Keranjang{count > 0 && <span className="ml-2 rounded-full bg-[#ffb020] text-black px-2">{count}</span>}</a></div>
      <nav className="flex gap-5 overflow-x-auto pb-2 whitespace-nowrap">{NAV.map(([h, t]) => <a key={h} href={h} className={h === "/" + page ? "font-bold text-[#2743d6]" : ""}>{t}</a>)}</nav></div></header>
    <main className="max-w-6xl mx-auto px-4 pb-16">
      {!page ? <>
        <section className="mt-5 rounded-xl bg-[#2743d6] text-white p-7 sm:p-14"><h1 className="text-3xl sm:text-5xl font-bold max-w-2xl">{s.hero_title}</h1><p className="my-4 max-w-xl">{s.hero_text}</p><a href="/products" className="inline-block rounded-lg bg-[#ffb020] text-black font-bold px-5 py-3">Belanja sekarang</a></section>
        <Load path="categories">{d => <div className="flex gap-2 overflow-x-auto mt-4">{d.map((c: any) => <a key={c.id} className="chip" href={`/products?cat=${c.id}`}>{c.name}</a>)}</div>}</Load>
        <Title href="/products">Produk pilihan</Title><Load path="products">{d => <div className="grid-p">{d.slice(0, 8).map((p: any) => <Card key={p.id} p={p} />)}</div>}</Load>
        <Title>Cara pesan</Title><ol className="grid sm:grid-cols-3 gap-3 list-decimal list-inside">{["Pilih produk dan paket","Kirim pesanan lewat WhatsApp","Bayar setelah dikonfirmasi"].map(t => <li key={t} className="card p-4 font-bold">{t}</li>)}</ol>
        <Title href="/pc-build">Rakit PC</Title><Shelf kind="pc_builds" /><Title href="/services">Jasa kreatif</Title><Shelf kind="services" />
        <section className="card p-7 mt-10"><h2 className="text-2xl font-bold">Freelancer atau mitra usaha?</h2><p className="my-3">Ajak NOVA berkolaborasi.</p><a className="btn" href="/collaboration">Ajukan kolaborasi</a></section></>
      : page === "products" ? (id ? <Load path={`products/${id}`}>{p => <Detail p={p} s={s} cart={cart} />}</Load> : <Catalog />)
      : page === "cart" ? <CartPage s={s} cart={cart} />
      : page === "pc-build" ? <><Title>Rakit PC</Title><Shelf kind="pc_builds" no={s.whatsapp} /></>
      : page === "services" ? <><Title>Jasa kreatif</Title><Shelf kind="services" no={s.whatsapp} /><Title>Portofolio</Title><Shelf kind="portfolio" /></>
      : page === "collaboration" || page === "contact" ? <><Title>{page === "contact" ? "Hubungi kami" : "Kolaborasi"}</Title><Contact key={page} kind={page === "contact" ? "inquiry" : "collaboration"} /></>
      : page === "minecraft" ? <div className="card p-10 mt-8 text-center"><h1 className="text-3xl font-bold">Toko Minecraft segera hadir</h1><p className="mt-3">Rank, role, kosmetik, dan perk server.</p></div>
      : <Title>Halaman tidak ditemukan</Title>}
    </main>
    <footer className="bg-[#17191f] text-white"><div className="max-w-6xl mx-auto px-4 py-8 flex flex-wrap gap-5"><b className="mr-auto text-xl">{s.site_title ?? "NOVA"}</b>{NAV.map(([h, t]) => <a key={h} href={h}>{t}</a>)}</div></footer></>;
}
createRoot(document.getElementById("root")!).render(location.pathname.startsWith("/admin") ? <Admin /> : <Site />);
