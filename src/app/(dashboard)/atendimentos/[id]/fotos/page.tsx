"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";


type PhotoType = "entry" | "service" | "delivery" | "damage";

type VehiclePhoto = {
  id: string;
  storage_path: string;
  photo_type: PhotoType;
  category: string | null;
  description: string | null;
  created_at: string;
  url: string;
};

const photoCategories = [
  "Frente",
  "Traseira",
  "Lateral esquerda",
  "Lateral direita",
  "Painel e quilometragem",
  "Interior dianteiro",
  "Interior traseiro",
  "Porta-malas",
  "Avaria específica",
];

const photoTypes: { value: PhotoType; label: string }[] = [
  { value: "entry", label: "Entrada" },
  { value: "service", label: "Durante o serviço" },
  { value: "delivery", label: "Entrega" },
  { value: "damage", label: "Avaria" },
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function PhotosPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const orderId = params.id as string;

  const [photos, setPhotos] = useState<VehiclePhoto[]>([]);
  const [category, setCategory] = useState("Frente");
  const [photoType, setPhotoType] = useState<PhotoType>("entry");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchPhotos() {
      setLoading(true);

      const { data, error } = await supabase
        .from("vehicle_photos")
        .select(
          "id, storage_path, photo_type, category, description, created_at",
        )
        .eq("service_order_id", orderId)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (error) {
        setMessage(`Erro ao carregar fotos: ${error.message}`);
        setLoading(false);
        return;
      }

      const photosWithUrls = (data ?? []).map((photo) => {
        const { data: publicUrl } = supabase.storage
          .from("vehicle-photos")
          .getPublicUrl(photo.storage_path);

        return {
          ...photo,
          url: publicUrl.publicUrl,
        };
      });

      setPhotos(photosWithUrls);
      setLoading(false);
    }

    void fetchPhotos();

    return () => {
      cancelled = true;
    };
  }, [orderId, supabase]);

  async function handlePhotoUpload(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Selecione apenas arquivos de imagem.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("A imagem deve ter no máximo 5 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    setMessage("");

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const fileName = `${crypto.randomUUID()}.${extension}`;
    const filePath = `${orderId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("vehicle-photos")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      setMessage(`Erro ao enviar imagem: ${uploadError.message}`);
      setUploading(false);
      event.target.value = "";
      return;
    }

    const { error: insertError } = await supabase
      .from("vehicle_photos")
      .insert({
        service_order_id: orderId,
        storage_path: filePath,
        photo_type: photoType,
        category,
        description: description.trim() || null,
      });

    if (insertError) {
      await supabase.storage
        .from("vehicle-photos")
        .remove([filePath]);

      setMessage(`Erro ao salvar foto: ${insertError.message}`);
      setUploading(false);
      event.target.value = "";
      return;
    }

    const { data: publicUrl } = supabase.storage
      .from("vehicle-photos")
      .getPublicUrl(filePath);

    const newPhoto: VehiclePhoto = {
      id: crypto.randomUUID(),
      storage_path: filePath,
      photo_type: photoType,
      category,
      description: description.trim() || null,
      created_at: new Date().toISOString(),
      url: publicUrl.publicUrl,
    };

    setPhotos((currentPhotos) => [newPhoto, ...currentPhotos]);
    setDescription("");
    setMessage("Imagem enviada com sucesso.");
    setUploading(false);
    event.target.value = "";
  }

  async function deletePhoto(photo: VehiclePhoto) {
    const confirmed = window.confirm(
      "Deseja realmente excluir esta foto?",
    );

    if (!confirmed) return;

    setDeletingId(photo.id);
    setMessage("");

    const { error: storageError } = await supabase.storage
      .from("vehicle-photos")
      .remove([photo.storage_path]);

    if (storageError) {
      setMessage(`Erro ao excluir arquivo: ${storageError.message}`);
      setDeletingId(null);
      return;
    }

    const { error: databaseError } = await supabase
      .from("vehicle_photos")
      .delete()
      .eq("id", photo.id);

    if (databaseError) {
      setMessage(`Erro ao excluir registro: ${databaseError.message}`);
      setDeletingId(null);
      return;
    }

    setPhotos((currentPhotos) =>
      currentPhotos.filter((item) => item.id !== photo.id),
    );

    setMessage("Foto excluída com sucesso.");
    setDeletingId(null);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-[#263241] p-2 text-[#94A3B8] transition hover:bg-[#141A22] hover:text-white"
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <p className="text-sm text-[#94A3B8]">
              Ordem de serviço
            </p>

            <h1 className="text-2xl font-bold text-[#F8FAFC]">
              Fotos do veículo
            </h1>
          </div>
        </div>

        <div className="rounded-lg border border-[#263241] bg-[#141A22] px-4 py-3 text-sm text-[#94A3B8]">
          {photos.length} {photos.length === 1 ? "foto" : "fotos"}
        </div>
      </header>

      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm text-[#34D399]">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5 sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-lg bg-[#2563EB]/15 p-2 text-[#60A5FA]">
            <Camera size={22} />
          </div>

          <div>
            <h2 className="font-semibold text-[#F8FAFC]">
              Adicionar foto
            </h2>

            <p className="text-sm text-[#94A3B8]">
              Registre o estado do veículo durante o atendimento.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm text-[#CBD5E1]">
              Categoria
            </label>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none focus:border-[#2563EB]"
            >
              {photoCategories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-[#CBD5E1]">
              Momento da foto
            </label>

            <select
              value={photoType}
              onChange={(event) =>
                setPhotoType(event.target.value as PhotoType)
              }
              className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none focus:border-[#2563EB]"
            >
              {photoTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm text-[#CBD5E1]">
              Descrição
            </label>

            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ex.: risco na porta"
              className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
            />
          </div>
        </div>

        <label className="mt-5 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#2563EB] bg-[#2563EB]/5 px-4 text-center transition hover:bg-[#2563EB]/10">
          {uploading ? (
            <>
              <Loader2
                className="animate-spin text-[#60A5FA]"
                size={28}
              />

              <span className="mt-3 text-sm text-[#CBD5E1]">
                Enviando imagem...
              </span>
            </>
          ) : (
            <>
              <Upload className="text-[#60A5FA]" size={28} />

              <span className="mt-3 font-medium text-[#F8FAFC]">
                Tirar foto ou selecionar arquivo
              </span>

              <span className="mt-1 text-xs text-[#94A3B8]">
                JPG, PNG ou WEBP — máximo de 5 MB
              </span>
            </>
          )}

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handlePhotoUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </section>

      <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <ImageIcon className="text-[#60A5FA]" size={21} />

          <div>
            <h2 className="font-semibold text-[#F8FAFC]">
              Fotos registradas
            </h2>

            <p className="text-sm text-[#94A3B8]">
              Imagens vinculadas a este atendimento.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-40 items-center justify-center text-[#94A3B8]">
            Carregando fotos...
          </div>
        ) : photos.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center rounded-lg border border-[#263241] bg-[#0B0F14] text-center">
            <ImageIcon className="text-[#64748B]" size={30} />

            <p className="mt-3 text-sm font-medium text-[#F8FAFC]">
              Nenhuma foto registrada
            </p>

            <p className="mt-1 text-xs text-[#94A3B8]">
              As fotos adicionadas aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="overflow-hidden rounded-xl border border-[#263241] bg-[#0B0F14]"
              >
                <div className="aspect-video bg-[#10151D]">
                  <div className="relative h-64 w-full overflow-hidden rounded-lg">
  <Image
    src={photo.url}
    alt={photo.description || photo.category || "Foto do veículo"}
    fill
    sizes="(max-width: 768px) 100vw, 50vw"
    className="object-cover"
  />
</div>
                </div>

                <div className="space-y-3 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#F8FAFC]">
                        {photo.category || "Sem categoria"}
                      </p>

                      <p className="mt-1 text-xs text-[#94A3B8]">
                        {photoTypes.find(
                          (item) => item.value === photo.photo_type,
                        )?.label || "Entrada"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => deletePhoto(photo)}
                      disabled={deletingId === photo.id}
                      className="rounded-lg p-2 text-[#F43F5E] transition hover:bg-[#F43F5E]/10 disabled:opacity-50"
                      title="Excluir foto"
                    >
                      {deletingId === photo.id ? (
                        <Loader2
                          className="animate-spin"
                          size={17}
                        />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>
                  </div>

                  {photo.description && (
                    <p className="text-xs text-[#CBD5E1]">
                      {photo.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}