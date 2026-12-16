import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Network, Plus, Trash2, Save, X, Users, Calculator, Building2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const uid = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : String(Date.now() + Math.random()));
const n = (v) => { const x = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(x) ? x : 0; };
const f1 = (v) => (Math.round(v * 100) / 100).toLocaleString("es-ES");
const TIPOS = { fijo: "Fijo (centro fijo)", ruta: "Ruta / puesto" };

/* Añadir asignación: elige operario o destino + horas */
const NuevaAsignacion = ({ opciones, etiqueta, onAdd, onCancel }) => {
  const [sel, setSel] = useState("");
  const [h, setH] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-1">
      <select value={sel} onChange={(e) => setSel(e.target.value)} className="border border-slate-200 rounded-md px-2 h-8 text-sm bg-white">
        <option value="">{etiqueta}</option>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
      </select>
      <Input className="h-8 w-20" inputMode="decimal" placeholder="h/sem" value={h} onChange={(e) => setH(e.target.value)} />
      <Button size="sm" className="h-8" onClick={() => { if (!sel) return toast.error("Elige uno"); onAdd(sel, n(h)); }}>Añadir</Button>
      <button onClick={onCancel} className="text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
    </div>
  );
};

const AdminEstructuraPage = () => {
  const [year, setYear] = useState(2026);
  const [doc, setDoc] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [sucio, setSucio] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [abierto, setAbierto] = useState(null); // clave del formulario "añadir asignación" abierto

  const cargar = useCallback(async () => {
    setDoc(null);
    try {
      const d = (await axios.get(`${API}/admin/estructura/${year}`)).data;
      setUsuarios(d.usuarios || []);
      setDoc({ grupos: d.grupos || [], operarios: d.operarios || [], asignaciones: d.asignaciones || [], params: d.params || {}, copiado_de: d.copiado_de });
      setSucio(false);
    } catch { toast.error("No se pudo cargar la estructura"); }
  }, [year]);
  useEffect(() => { cargar(); }, [cargar]);

  const upd = (fn) => { setDoc((d) => fn(structuredClone(d))); setSucio(true); };
  const guardar = async () => {
    setGuardando(true);
    try {
      await axios.put(`${API}/admin/estructura/${year}`, { grupos: doc.grupos, operarios: doc.operarios, asignaciones: doc.asignaciones, params: doc.params });
      setSucio(false); toast.success("Estructura guardada");
    } catch { toast.error("No se pudo guardar"); }
    finally { setGuardando(false); }
  };

  const op = useMemo(() => Object.fromEntries((doc?.operarios || []).map((o) => [o.id, o])), [doc]);
  const centros = useMemo(() => (doc?.grupos || []).flatMap((g) => g.centros.map((c) => ({ ...c, grupo: g.nombre, gid: g.id }))), [doc]);
  const destinos = useMemo(() => [
    ...(doc?.grupos || []).map((g) => ({ id: `g:${g.id}`, nombre: `Grupo · ${g.nombre}` })),
    ...centros.map((c) => ({ id: `c:${c.id}`, nombre: `${c.nombre} (${c.grupo})` })),
  ], [doc, centros]);
  const nombreDestino = (a) => {
    if (a.owner === "g") return `Grupo · ${doc.grupos.find((g) => g.id === a.owner_id)?.nombre || "?"}`;
    return centros.find((c) => c.id === a.owner_id)?.nombre || "?";
  };

  const calc = useMemo(() => {
    if (!doc) return null;
    const p = doc.params;
    const sum = (tipo) => doc.grupos.filter((g) => g.tipo === tipo).reduce((s, g) => s + g.centros.filter((c) => c.cuenta !== false).reduce((a, c) => a + n(c.horas), 0), 0);
    const fijo = sum("fijo"), ruta = sum("ruta");
    const semanas = n(p.semanas) || 52, hj = n(p.horas_jornada) || 7.5;
    const nop = p.num_operarios ? n(p.num_operarios) : doc.operarios.length;
    const asignadas = doc.asignaciones.reduce((s, a) => s + n(a.horas), 0);
    const jardines = (fijo + ruta) * semanas;
    const brutas = asignadas * semanas;
    const permisos = n(p.dias_permiso) * hj * nop, bajas = n(p.dias_baja) * hj * nop, obras = n(p.dias_obras) * hj;
    const neto = brutas - permisos - bajas - obras;
    return { fijo, ruta, semanas, hj, nop, asignadas, jardines, brutas, permisos, bajas, obras, neto, dif: jardines - neto };
  }, [doc]);

  if (!doc) return <p className="p-6 text-slate-400">Cargando…</p>;

  const setParam = (k, v) => upd((d) => { d.params[k] = v; return d; });
  const addAsig = (owner, owner_id, operario_id, horas) => upd((d) => { d.asignaciones.push({ id: uid(), owner, owner_id, operario_id, horas, nota: "" }); return d; });
  const delAsig = (id) => upd((d) => { d.asignaciones = d.asignaciones.filter((a) => a.id !== id); return d; });
  const setAsigH = (id, v) => upd((d) => { d.asignaciones.find((a) => a.id === id).horas = v; return d; });

  const Chips = ({ lista, mostrar }) => (
    <div className="flex flex-wrap gap-1.5">
      {lista.map((a) => (
        <span key={a.id} className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-800 rounded-full pl-2.5 pr-1 py-0.5 text-xs">
          {mostrar(a)}
          <input className="w-12 bg-white/70 rounded px-1 text-center border border-indigo-100" inputMode="decimal" value={a.horas} onChange={(e) => setAsigH(a.id, e.target.value)} title="Horas semanales" />h
          <button onClick={() => delAsig(a.id)} className="text-indigo-300 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
        </span>
      ))}
    </div>
  );

  const AsigOwner = ({ owner, owner_id, clave }) => {
    const lista = doc.asignaciones.filter((a) => a.owner === owner && a.owner_id === owner_id);
    return (
      <div className="mt-1">
        <div className="flex flex-wrap items-center gap-2">
          {Chips({ lista, mostrar: (a) => <b>{op[a.operario_id]?.nombre || "?"}</b> })}
          {abierto !== clave && <button onClick={() => setAbierto(clave)} className="text-xs text-indigo-600 hover:underline">+ operario</button>}
        </div>
        {abierto === clave && <NuevaAsignacion opciones={doc.operarios} etiqueta="Operario…" onCancel={() => setAbierto(null)}
          onAdd={(sel, h) => { addAsig(owner, owner_id, sel, h); setAbierto(null); }} />}
      </div>
    );
  };

  return (
    <div className="pb-24" data-testid="admin-estructura-page">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center"><Network className="w-6 h-6 text-indigo-600" /></div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight font-['Manrope']">Estructura de la empresa</h1>
          <p className="text-sm text-slate-500">Horas por jardín, operarios asignados y cálculo anual de obras y contratación</p>
        </div>
        <select value={year} onChange={(e) => { if (sucio && !window.confirm("Hay cambios sin guardar. ¿Descartarlos?")) return; setYear(Number(e.target.value)); }}
          className="border border-slate-200 rounded-md px-2 py-2 text-sm bg-white">
          {[2026, 2027, 2028].map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>
      {doc.copiado_de && !sucio && <p className="text-xs text-amber-700 mb-3">Año nuevo: se ha copiado la estructura de {doc.copiado_de}. Ajústala y guarda.</p>}

      <Tabs defaultValue="semanal">
        <TabsList>
          <TabsTrigger value="semanal"><Building2 className="w-4 h-4 mr-1" />Jardines y horas</TabsTrigger>
          <TabsTrigger value="operarios"><Users className="w-4 h-4 mr-1" />Operarios</TabsTrigger>
          <TabsTrigger value="anual"><Calculator className="w-4 h-4 mr-1" />Cálculo anual</TabsTrigger>
        </TabsList>

        {/* ---------- JARDINES Y HORAS ---------- */}
        <TabsContent value="semanal" className="space-y-4 mt-4">
          {doc.grupos.map((g, gi) => {
            const tot = g.centros.filter((c) => c.cuenta !== false).reduce((s, c) => s + n(c.horas), 0);
            return (
              <Card key={g.id} className="border-slate-200"><CardContent className="p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Input className="h-9 w-48 font-semibold" value={g.nombre} onChange={(e) => upd((d) => { d.grupos[gi].nombre = e.target.value; return d; })} />
                  <select value={g.tipo} onChange={(e) => upd((d) => { d.grupos[gi].tipo = e.target.value; return d; })} className="border border-slate-200 rounded-md px-2 h-9 text-sm bg-white">
                    {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <span className="text-sm text-slate-500 flex-1">{f1(tot)} h/semana</span>
                  <button className="text-slate-300 hover:text-red-500" title="Borrar grupo" onClick={() => {
                    if (!window.confirm(`¿Borrar el grupo «${g.nombre}» con sus ${g.centros.length} centros?`)) return;
                    upd((d) => { const ids = new Set([g.id, ...g.centros.map((c) => c.id)]); d.grupos.splice(gi, 1); d.asignaciones = d.asignaciones.filter((a) => !ids.has(a.owner_id)); return d; });
                  }}><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="text-xs text-slate-500">Equipo del grupo (operarios que cubren todo el grupo):</div>
                {AsigOwner({ owner: "g", owner_id: g.id, clave: `g-${g.id}` })}
                <div className="space-y-2 pt-1">
                  {g.centros.map((c, ci) => {
                    const asg = doc.asignaciones.filter((a) => a.owner === "c" && a.owner_id === c.id);
                    const hAs = asg.reduce((s, a) => s + n(a.horas), 0);
                    const descuadre = asg.length > 0 && Math.abs(hAs - n(c.horas)) > 0.01;
                    return (
                      <div key={c.id} className="border border-slate-100 rounded-md p-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Input className="h-8 flex-1 min-w-[140px]" placeholder="Centro / jardín" value={c.nombre} onChange={(e) => upd((d) => { d.grupos[gi].centros[ci].nombre = e.target.value; return d; })} />
                          <Input className="h-8 w-20 text-center" inputMode="decimal" value={c.horas} onChange={(e) => upd((d) => { d.grupos[gi].centros[ci].horas = e.target.value; return d; })} title="Horas semanales" />
                          <span className="text-xs text-slate-400">h/sem</span>
                          <label className="flex items-center gap-1 text-xs text-slate-500" title="Si se desmarca, no suma en el cálculo anual">
                            <input type="checkbox" checked={c.cuenta !== false} onChange={(e) => upd((d) => { d.grupos[gi].centros[ci].cuenta = e.target.checked; return d; })} />suma
                          </label>
                          <button className="text-slate-300 hover:text-red-500" onClick={() => upd((d) => { d.grupos[gi].centros.splice(ci, 1); d.asignaciones = d.asignaciones.filter((a) => a.owner_id !== c.id); return d; })}><Trash2 className="w-4 h-4" /></button>
                        </div>
                        <Input className="h-8 mt-1.5 text-xs" placeholder="Notas (p. ej. horas distintas según la época del año)" value={c.nota || ""} onChange={(e) => upd((d) => { d.grupos[gi].centros[ci].nota = e.target.value; return d; })} />
                        {AsigOwner({ owner: "c", owner_id: c.id, clave: `c-${c.id}` })}
                        {descuadre && <p className="text-xs text-amber-600 mt-1">Asignadas {f1(hAs)} h de {f1(n(c.horas))} h</p>}
                      </div>
                    );
                  })}
                </div>
                <Button variant="outline" size="sm" onClick={() => upd((d) => { d.grupos[gi].centros.push({ id: uid(), nombre: "", horas: 0, cuenta: true, nota: "" }); return d; })}><Plus className="w-4 h-4 mr-1" />Añadir centro</Button>
              </CardContent></Card>
            );
          })}
          <Button variant="outline" onClick={() => upd((d) => { d.grupos.push({ id: uid(), nombre: "Nuevo grupo", tipo: "fijo", centros: [] }); return d; })}><Plus className="w-4 h-4 mr-1" />Añadir grupo</Button>
        </TabsContent>

        {/* ---------- OPERARIOS ---------- */}
        <TabsContent value="operarios" className="space-y-3 mt-4">
          <p className="text-xs text-slate-500">Aquí ves a cada operario con los jardines donde va habitualmente y sus horas. Es la misma asignación de la otra pestaña, vista por persona: lo que cambies aquí se refleja allí.</p>
          <datalist id="usuarios-app">{usuarios.map((u) => <option key={u} value={u} />)}</datalist>
          {doc.operarios.map((o, oi) => {
            const lista = doc.asignaciones.filter((a) => a.operario_id === o.id);
            const tot = lista.reduce((s, a) => s + n(a.horas), 0);
            const dif = tot - n(o.horas_contrato);
            const clave = `o-${o.id}`;
            return (
              <Card key={o.id} className="border-slate-200"><CardContent className="p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Input list="usuarios-app" className="h-9 w-44 font-semibold" placeholder="Nombre" value={o.nombre} onChange={(e) => upd((d) => { d.operarios[oi].nombre = e.target.value; return d; })} />
                  <Input className="h-9 w-20 text-center" inputMode="decimal" value={o.horas_contrato} onChange={(e) => upd((d) => { d.operarios[oi].horas_contrato = e.target.value; return d; })} title="Horas de contrato semanales" />
                  <span className="text-xs text-slate-400">h contrato</span>
                  <span className={`text-xs flex-1 ${Math.abs(dif) < 0.01 ? "text-emerald-600" : "text-amber-600"}`}>
                    Asignadas {f1(tot)} h{Math.abs(dif) < 0.01 ? " ✓" : dif > 0 ? ` (${f1(dif)} h de más)` : ` (faltan ${f1(-dif)} h)`}
                  </span>
                  <button className="text-slate-300 hover:text-red-500" onClick={() => {
                    if (!window.confirm(`¿Quitar a ${o.nombre || "este operario"} y sus asignaciones?`)) return;
                    upd((d) => { d.operarios.splice(oi, 1); d.asignaciones = d.asignaciones.filter((a) => a.operario_id !== o.id); return d; });
                  }}><Trash2 className="w-4 h-4" /></button>
                </div>
                <Input className="h-8 text-xs" placeholder="Nota (p. ej. hasta 16 enero 2027)" value={o.nota || ""} onChange={(e) => upd((d) => { d.operarios[oi].nota = e.target.value; return d; })} />
                <div className="text-xs text-slate-500">Jardines habituales:</div>
                <div className="flex flex-wrap items-center gap-2">
                  {Chips({ lista, mostrar: (a) => <b>{nombreDestino(a)}</b> })}
                  {abierto !== clave && <button onClick={() => setAbierto(clave)} className="text-xs text-indigo-600 hover:underline">+ jardín</button>}
                </div>
                {abierto === clave && <NuevaAsignacion opciones={destinos} etiqueta="Jardín o grupo…" onCancel={() => setAbierto(null)}
                  onAdd={(sel, h) => { const [t, id] = sel.split(":"); addAsig(t, id, o.id, h); setAbierto(null); }} />}
              </CardContent></Card>
            );
          })}
          <Button variant="outline" onClick={() => upd((d) => { d.operarios.push({ id: uid(), nombre: "", user_id: "", horas_contrato: 37.5, nota: "" }); return d; })}><Plus className="w-4 h-4 mr-1" />Añadir operario</Button>
        </TabsContent>

        {/* ---------- CÁLCULO ANUAL ---------- */}
        <TabsContent value="anual" className="space-y-4 mt-4">
          <Card className="border-slate-200"><CardContent className="p-4 space-y-3">
            <p className="font-semibold text-slate-900">Parámetros</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-slate-600">
              {[["semanas", "Semanas del año"], ["dias_permiso", "Días de permiso/vacaciones por operario"], ["dias_baja", "Días de baja por operario (2 semanas)"],
                ["dias_obras", "Jornadas extra de obras al año"], ["horas_jornada", "Horas por jornada"], ["num_operarios", `Nº de operarios (vacío = ${doc.operarios.length})`]].map(([k, etq]) => (
                <label key={k}>{etq}<Input className="h-9 mt-1" inputMode="decimal" value={doc.params[k] ?? ""} onChange={(e) => setParam(k, e.target.value === "" ? null : e.target.value)} /></label>
              ))}
            </div>
            <label className="text-xs text-slate-600 block">Notas
              <Textarea rows={2} className="mt-1" value={doc.params.notas || ""} onChange={(e) => setParam("notas", e.target.value)} /></label>
          </CardContent></Card>

          <Card className="border-slate-200"><CardContent className="p-4">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {[["Fijo semanal (h)", calc.fijo], ["Ruta semanal (h)", calc.ruta], ["Horas asignadas a operarios / semana", calc.asignadas]].map(([l, v]) => (
                  <tr key={l}><td className="py-1.5 text-slate-600">{l}</td><td className="text-right font-medium">{f1(v)}</td></tr>))}
                <tr><td className="py-1.5 font-semibold">Anual jardines (horas contratadas)</td><td className="text-right font-bold">{f1(calc.jardines)}</td></tr>
                <tr><td className="py-1.5">Anual operarios (horas disponibles)</td><td className="text-right font-medium">{f1(calc.brutas)}</td></tr>
                <tr><td className="py-1.5 text-slate-600">− Permisos ({f1(n(doc.params.dias_permiso))} días × {f1(calc.hj)} h × {calc.nop} operarios)</td><td className="text-right">{f1(calc.permisos)}</td></tr>
                <tr><td className="py-1.5 text-slate-600">− Bajas ({f1(n(doc.params.dias_baja))} días × {f1(calc.hj)} h × {calc.nop} operarios)</td><td className="text-right">{f1(calc.bajas)}</td></tr>
                <tr><td className="py-1.5 text-slate-600">− Obras ({f1(n(doc.params.dias_obras))} jornadas × {f1(calc.hj)} h)</td><td className="text-right">{f1(calc.obras)}</td></tr>
                <tr><td className="py-1.5 font-semibold">Anual total operarios (netas)</td><td className="text-right font-bold">{f1(calc.neto)}</td></tr>
                <tr className={calc.dif > 0 ? "bg-red-50" : "bg-emerald-50"}>
                  <td className="py-2 px-2 font-semibold">Diferencia (jardines − operarios)<div className="text-xs font-normal text-slate-500">{calc.dif > 0 ? "En rojo: hace falta contratar para cubrir estas horas de servicio anual" : "Sobra capacidad de operarios"}</div></td>
                  <td className={`text-right px-2 font-bold ${calc.dif > 0 ? "text-red-600" : "text-emerald-700"}`}>{f1(calc.dif)} h{calc.dif > 0 ? ` (≈ ${f1(calc.dif / (calc.hj * 5 * calc.semanas) )} operarios a jornada completa)` : ""}</td>
                </tr>
              </tbody>
            </table>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      {sucio && (
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 p-3 flex items-center justify-center gap-3">
          <span className="text-sm text-amber-700">Cambios sin guardar</span>
          <Button onClick={guardar} disabled={guardando}><Save className="w-4 h-4 mr-1" />{guardando ? "Guardando…" : "Guardar"}</Button>
        </div>
      )}
    </div>
  );
};

export default AdminEstructuraPage;
