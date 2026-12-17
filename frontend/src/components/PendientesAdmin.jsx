import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ListTodo, Plus, Trash2, Pencil, Check, X, ChevronDown, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import BotonDictado from "@/components/BotonDictado";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const hoyIso = () => new Date().toLocaleDateString("sv-SE");
const fmtFecha = (f) => new Date(f + "T00:00:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });

const PendientesAdmin = () => {
  const [lista, setLista] = useState([]);
  const [borrador, setBorrador] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [editando, setEditando] = useState(null);
  const [textoEdit, setTextoEdit] = useState("");
  const [verHechas, setVerHechas] = useState(false);

  const cargar = useCallback(async () => {
    try { setLista((await axios.get(`${API}/admin/pendientes`)).data); } catch { /* sin acceso */ }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const anadir = async () => {
    const t = borrador.trim();
    if (!t) return;
    setEnviando(true);
    try {
      const r = await axios.post(`${API}/admin/pendientes/desde-texto`, { texto: t });
      setLista((l) => [...l, ...r.data]);
      setBorrador("");
      if (r.data.length > 1) toast.success(`${r.data.length} tareas creadas`);
    } catch { toast.error("No se pudo añadir"); }
    finally { setEnviando(false); }
  };
  const marcar = async (t) => {
    setLista((l) => l.map((x) => (x.id === t.id ? { ...x, hecha: !x.hecha } : x)));
    try { await axios.patch(`${API}/admin/pendientes/${t.id}`, { hecha: !t.hecha }); }
    catch { toast.error("No se pudo guardar"); cargar(); }
  };
  const guardarEdicion = async (t) => {
    const tx = textoEdit.trim();
    if (!tx) return;
    try {
      const r = await axios.patch(`${API}/admin/pendientes/${t.id}`, { texto: tx });
      setLista((l) => l.map((x) => (x.id === t.id ? r.data : x)));
      setEditando(null);
    } catch { toast.error("No se pudo guardar"); }
  };
  const borrar = async (t) => {
    setLista((l) => l.filter((x) => x.id !== t.id));
    try { await axios.delete(`${API}/admin/pendientes/${t.id}`); } catch { cargar(); }
  };
  const borrarHechas = async () => {
    if (!window.confirm("¿Borrar todas las tareas hechas?")) return;
    await axios.delete(`${API}/admin/pendientes-hechas`);
    cargar();
  };

  const pend = lista.filter((t) => !t.hecha);
  const hechas = lista.filter((t) => t.hecha).sort((a, b) => (b.hecha_at || "").localeCompare(a.hecha_at || ""));

  return (
    <Card className="border-slate-100 shadow-sm mb-6" data-testid="pendientes-admin">
      <CardContent className="p-4 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <ListTodo className="w-4 h-4 text-slate-400" />
          Mis pendientes {pend.length > 0 && <span className="text-slate-400 font-normal">({pend.length})</span>}
        </h2>

        <div className="space-y-2">
          <Textarea rows={3} value={borrador} onChange={(e) => setBorrador(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); anadir(); } }}
            placeholder="Escribe o dicta lo que tengas pendiente. Puedes decir varias cosas seguidas y se separan en tareas." />
          <div className="flex items-center gap-2">
            <BotonDictado grande onTexto={(t) => setBorrador((b) => (b ? b + " " : "") + t)} />
            <Button className="h-12 px-5 text-base" onClick={anadir} disabled={enviando || !borrador.trim()}>
              <Plus className="w-4 h-4 mr-1" />{enviando ? "Creando tareas…" : "Añadir"}
            </Button>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {pend.length === 0 && <p className="text-xs text-slate-400 py-2">Nada pendiente.</p>}
          {pend.map((t) => (
            <div key={t.id} className="flex items-start gap-2 py-1.5">
              <input type="checkbox" className="mt-1 w-4 h-4 shrink-0" checked={false} onChange={() => marcar(t)} />
              <div className="flex-1 min-w-0">
                {editando === t.id ? (
                  <div className="flex gap-1">
                    <Input className="h-8" value={textoEdit} autoFocus onChange={(e) => setTextoEdit(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guardarEdicion(t)} />
                    <button onClick={() => guardarEdicion(t)} className="text-emerald-600"><Check className="w-4 h-4" /></button>
                    <button onClick={() => setEditando(null)} className="text-slate-400"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <p className="text-sm text-slate-800 break-words">
                    {t.texto}
                    {t.fecha && <span className={`ml-2 text-xs rounded-full px-2 py-0.5 ${t.fecha < hoyIso() ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>{fmtFecha(t.fecha)}</span>}
                  </p>
                )}
              </div>
              {editando !== t.id && (
                <>
                  <button onClick={() => { setEditando(t.id); setTextoEdit(t.texto); }} className="text-slate-300 hover:text-slate-700"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => borrar(t)} className="text-slate-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </>
              )}
            </div>
          ))}
        </div>

        {hechas.length > 0 && (
          <div>
            <div className="flex items-center">
              <button onClick={() => setVerHechas(!verHechas)} className="flex items-center gap-1 text-xs text-slate-500 flex-1 text-left">
                {verHechas ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}Hechas ({hechas.length})
              </button>
              {verHechas && <button onClick={borrarHechas} className="text-xs text-red-500">Borrar hechas</button>}
            </div>
            {verHechas && hechas.map((t) => (
              <div key={t.id} className="flex items-start gap-2 py-1">
                <input type="checkbox" className="mt-0.5 w-4 h-4 shrink-0" checked onChange={() => marcar(t)} />
                <p className="text-sm text-slate-400 line-through flex-1 break-words">{t.texto}</p>
                <button onClick={() => borrar(t)} className="text-slate-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PendientesAdmin;
