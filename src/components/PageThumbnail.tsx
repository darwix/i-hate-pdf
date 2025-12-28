import * as pdfjsLib from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';

// Use a specific version for the worker to match the library
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

interface PageThumbnailProps {
  file: File;
  pageNumber: number;
  width?: number;
}

export function PageThumbnail({ file, pageNumber, width = 200 }: PageThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    let renderTask: any = null;

    const renderPage = async () => {
      try {
        setLoading(true);
        const arrayBuffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(pageNumber);

        if (isCancelled) return;

        const viewport = page.getViewport({ scale: 1 });
        const scale = width / viewport.width;
        const scaledViewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.height = scaledViewport.height;
        canvas.width = scaledViewport.width;

        const renderContext = {
          canvasContext: canvas.getContext('2d')!,
          viewport: scaledViewport,
        };

        renderTask = page.render(renderContext);
        await renderTask.promise;
      } catch (err: any) {
        if (err.name !== 'RenderingCancelledException') {
          console.error(`Error rendering page ${pageNumber}:`, err);
          if (!isCancelled) setError(true);
        }
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [file, pageNumber, width]);

  return (
    <div className="thumbnail-container" style={{ width, minHeight: width * 1.4 }}>
      {loading && <div className="thumbnail-loading">Loading...</div>}
      {error && <div className="thumbnail-error">Error</div>}
      <canvas ref={canvasRef} style={{ display: loading || error ? 'none' : 'block', width: '100%' }} />
    </div>
  );
}
