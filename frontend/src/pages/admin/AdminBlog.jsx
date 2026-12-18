import Paginator from "../../components/ui/Paginator";
import { lazy, Suspense, useEffect, useState, useCallback } from "react";
import apiClient from "../../lib/apiClient";
import toast from "react-hot-toast";
import Button from "../../components/ui/Button";

// El editor (TipTap + ProseMirror, ~120 KB comprimido) solo se descarga al
// crear o editar un post; la lista de posts carga sin el.
const PostForm = lazy(() => import('./PostForm'));
const FormFallback = () => <div className="glass-light rounded-[16px] min-h-[420px]" aria-busy="true" />;

const Spinner = () => (
  <div className="flex items-center justify-center py-16">
    <div className="w-6 h-6 rounded-full border-2 border-bg/10 border-t-acento animate-spin" />
  </div>
);

export default function AdminBlog() {
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(
    () =>
      apiClient
        .get(`/admin/blog/?page=${page}`)
        .then((r) => {
          setPosts(r.data?.data || r.data || []);
          setMeta(r.data?.meta || null);
          if (r.data?.meta?.pages && page > r.data.meta.pages)
            setPage(r.data.meta.pages);
        })
        .catch(console.error)
        .finally(() => setLoading(false)),
    [page],
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (form) => {
    setSaving(true);
    try {
      if (editing) {
        await apiClient.put(`/admin/blog/${editing.ID}`, form);
        toast.success("Post actualizado");
      } else {
        await apiClient.post("/admin/blog/", form);
        toast.success("Post creado");
      }
      setShowForm(false);
      setEditing(null);
      if (page !== 1 && !editing) setPage(1);
      else load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("¿Eliminar este post permanentemente?")) return;
    try {
      await apiClient.delete(`/admin/blog/${id}`);
      toast.success("Post eliminado");
      load();
    } catch {
      toast.error("Error al eliminar");
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-headline-s text-bg font-black leading-tight">
            Blog
          </h1>
          <p className="text-body-s text-bg/50 mt-0.5">
            {meta?.total || 0} publicaciones
          </p>
        </div>
        {!showForm && !editing && (
          <Button variant="filled" onClick={() => setShowForm(true)}>
            Nuevo post
          </Button>
        )}
      </div>

      {showForm && !editing && (
        <Suspense fallback={<FormFallback />}>
        <PostForm
          onSave={handleSave}
          onCancel={() => setShowForm(false)}
          loading={saving}
        />
        </Suspense>
      )}

      {loading ? (
        <Spinner />
      ) : (
        <div className="glass-light rounded-[24px] card-spring overflow-hidden">
          {posts.length === 0 ? (
            <div className="flex flex-col items-center py-20 gap-4 text-bg/50">
              <div className="text-center">
                <p className="text-body-l text-bg font-medium">Sin posts</p>
                <p className="text-body-s text-bg/50 mt-1">
                  Crea el primero con el botón de arriba.
                </p>
              </div>
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.ID} className="divide-y divide-bg/8">
                {editing?.ID === post.ID ? (
                  <div className="p-5">
                    <Suspense fallback={<FormFallback />}>
                    <PostForm
                      initial={{ ...post }}
                      onSave={handleSave}
                      onCancel={() => setEditing(null)}
                      loading={saving}
                    />
                    </Suspense>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 px-5 py-4 border-b border-bg/10 last:border-0 hover:bg-bg/8 transition-colors group">
                    {post.cover_image ? (
                      <img
                        src={post.cover_image}
                        alt=""
                        className="w-12 h-10 rounded-lg object-cover shrink-0 border border-bg/10"
                      />
                    ) : (
                      <div className="w-12 h-10 rounded-lg bg-bg/8 border border-bg/10 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-body-m text-bg font-medium truncate">
                        {post.title}
                      </p>
                      <p className="text-label-s text-bg/50 mt-0.5 truncate font-mono">
                        {post.slug}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-label-s text-bg/50 hidden sm:block">
                        {post.view_count ?? 0} vistas
                      </span>
                      <span
                        className={`inline-flex items-center h-7 px-3 rounded-lg text-label-m font-medium ${
                          post.status === "published"
                            ? "bg-emerald text-white"
                            : "bg-bg/8 text-bg/50"
                        }`}
                      >
                        {post.status === "published" ? "Publicado" : "Borrador"}
                      </span>
                      {post.redirect_url && (
                        <span className="inline-flex items-center h-7 px-3 rounded-lg bg-bg text-white text-label-m font-medium">
                          Externo
                        </span>
                      )}
                      <div className="flex items-center gap-3 text-13 font-semibold opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setEditing(post);
                            setShowForm(false);
                          }}
                          className="text-bg/55 hover:text-bg transition-colors"
                        >
                          Editar
                        </button>
                        <span className="text-bg/20">·</span>
                        <button
                          onClick={() => handleDelete(post.ID)}
                          className="text-bg/55 hover:text-rose transition-colors"
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
      {!loading && <Paginator meta={meta} onPage={setPage} />}
    </div>
  );
}
