import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";

import { cn } from "@/lib/utils";

type Photo = { src: string; alt: string };

/**
 * Visor de fotos para galerías de noticias.
 *
 * Envuelve una cuadrícula de enlaces `<a href="foto-grande"><img alt="…" /></a>`.
 * Sin JavaScript cada enlace sigue abriendo la foto; con JavaScript se abre un
 * visor con flechas del teclado, botones, deslizamiento táctil y descarga.
 */
export function PhotoLightbox({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [photos, setPhotos] = React.useState<Photo[]>([]);
  const [index, setIndex] = React.useState<number | null>(null);
  const touchStartX = React.useRef<number | null>(null);

  const readPhotos = React.useCallback((): Photo[] => {
    const links = containerRef.current?.querySelectorAll<HTMLAnchorElement>("a[href]") ?? [];
    return Array.from(links).map((link) => ({
      src: link.getAttribute("href") ?? "",
      alt: link.querySelector("img")?.getAttribute("alt") ?? "",
    }));
  }, []);

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as HTMLElement).closest("a[href]");
    if (!link || !containerRef.current?.contains(link)) return;
    event.preventDefault();
    const list = readPhotos();
    setPhotos(list);
    setIndex(list.findIndex((photo) => photo.src === link.getAttribute("href")));
  };

  const open = index !== null && index >= 0 && photos.length > 0;
  const total = photos.length;

  const go = React.useCallback(
    (step: number) =>
      setIndex((current) => (current === null ? current : (current + step + total) % total)),
    [total],
  );

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  // Precarga las fotos vecinas para que el cambio sea instantáneo.
  React.useEffect(() => {
    if (!open || index === null) return;
    for (const step of [1, -1]) {
      const neighbour = photos[(index + step + total) % total];
      if (neighbour) new Image().src = neighbour.src;
    }
  }, [open, index, photos, total]);

  const photo = open && index !== null ? photos[index] : null;
  const fileName = photo?.src.split("/").pop() ?? "foto";

  return (
    <>
      <div ref={containerRef} onClick={handleClick} className={className}>
        {children}
      </div>

      <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && setIndex(null)}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/90 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content
            className="fixed inset-0 z-50 flex flex-col text-white outline-none"
            onTouchStart={(event) => {
              touchStartX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const start = touchStartX.current;
              const end = event.changedTouches[0]?.clientX;
              touchStartX.current = null;
              if (start === null || end === undefined) return;
              const delta = end - start;
              if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1);
            }}
          >
            <DialogPrimitive.Title className="sr-only">Visor de fotos</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Usa las flechas del teclado o los botones para cambiar de foto.
            </DialogPrimitive.Description>

            <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
              <p className="text-sm font-semibold tabular-nums" aria-live="polite">
                {index !== null ? index + 1 : 0} / {total}
              </p>
              <div className="flex items-center gap-1">
                {photo && (
                  <a
                    href={photo.src}
                    download={fileName}
                    className={iconButton}
                    aria-label={`Descargar foto ${index! + 1}`}
                  >
                    <Download className="size-5" />
                  </a>
                )}
                <DialogPrimitive.Close className={iconButton} aria-label="Cerrar">
                  <X className="size-5" />
                </DialogPrimitive.Close>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 sm:px-16">
              {photo && (
                <img
                  key={photo.src}
                  src={photo.src}
                  alt={photo.alt}
                  className="max-h-full max-w-full select-none object-contain"
                  draggable={false}
                />
              )}
              {total > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    className={cn(iconButton, "absolute left-2 top-1/2 -translate-y-1/2 sm:left-4")}
                    aria-label="Foto anterior"
                  >
                    <ChevronLeft className="size-7" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    className={cn(
                      iconButton,
                      "absolute right-2 top-1/2 -translate-y-1/2 sm:right-4",
                    )}
                    aria-label="Foto siguiente"
                  >
                    <ChevronRight className="size-7" />
                  </button>
                </>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

const iconButton =
  "inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";
