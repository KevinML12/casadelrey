import Paginator from "../../components/ui/Paginator";
import Chip from '../../components/ui/Chip';
import AdminPageHeader from '../../components/ui/AdminPageHeader';
import { lazy, Suspense, useEffect, useState, useCallback } from "react";
import apiClient from "../../lib/apiClient";
import toast from "react-hot-toast";
import Button from "../../components/ui/Button";

// El editor (TipTap + ProseMirror, ~120 KB comprimido) solo se descarga al
// crear o editar un post; la lista de posts carga sin el.
const PostForm = lazy(() => import('./PostForm'));
const FormFallback = () => <div className="glass-light rounded-2xl min-h-[420px]" aria-busy="true" />;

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
    <div>
      <AdminPageHeader title="Blog" meta={`${meta?.total || 0} publicaciones`}>
        {!showForm && !editing && (
          <Button variant="filled" onClick={() => setShowForm(true)}>
            Nuevo post
          </Button>
        )}
      </AdminPageHeader>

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
        <div className="panel-list">
          {posts.length === 0 ? (
            <div className="flex flex-col items-center py-20 gap-4 text-bg/65">
              <div className="text-center">
                <p className="font-medium text-16 text-bg">Sin posts</p>
                <p className="text-14 text-bg/65 mt-1">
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
                  <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4">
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
                      <p className="text-14 text-bg truncate">
                        {post.title}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                      <span className="text-12 text-bg/65 hidden md:block">
                        {post.view_count ?? 0} vistas
                      </span>
                      <Chip>{post.status === "published" ? "Publicado" : "Borrador"}</Chip>
                      {post.redirect_url && (
                        <Chip>Externo</Chip>
                      )}
                      <div className="flex items-center gap-3 text-14">
                        <button
                          onClick={() => {
                            setEditing(post);
                            setShowForm(false);
                          }}
                          className="text-bg/65 hover:text-bg transition-colors"
                        >
                          Editar
                        </button>
                        <span className="text-bg/20">·</span>
                        <button
                          onClick={() => handleDelete(post.ID)}
                          className="text-bg/65 hover:text-rose transition-colors"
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
