import { useState } from 'react';
import { deletePages, downloadPdf, getPageCount } from '../../utils/pdfHandler';
import { DropZone } from '../DropZone';
import { PageThumbnail } from '../PageThumbnail';

interface DeleteFeatureProps {
  onBack: () => void;
}

export function DeleteFeature({ onBack }: DeleteFeatureProps) {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [pagesToDelete, setPagesToDelete] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFilesAdded = async (files: File[]) => {
    // Only accept the first file
    const selectedFile = files[0];
    setFile(selectedFile);
    try {
      const count = await getPageCount(selectedFile);
      setPageCount(count);
      setPagesToDelete([]); // Reset selection
    } catch (error) {
      console.error("Error reading PDF:", error);
      alert("Failed to read PDF.");
      setFile(null);
    }
  };

  const togglePage = (pageNum: number) => {
    setPagesToDelete(prev => {
      if (prev.includes(pageNum)) {
        return prev.filter(p => p !== pageNum);
      } else {
        return [...prev, pageNum];
      }
    });
  };

  const onDelete = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const newPdfBytes = await deletePages(file, pagesToDelete);
      downloadPdf(newPdfBytes, `modified_${file.name}`);
    } catch (error) {
      console.error('Error deleting pages:', error);
      alert('Failed to delete pages.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="feature-container">
      <div className="feature-header">
        <button onClick={onBack} className="back-btn">← Back</button>
        <h2>Delete Pages</h2>
      </div>

      {!file ? (
        <DropZone onFilesAdded={handleFilesAdded} />
      ) : (
        <div className="delete-workspace">
           <div className="file-summary">
             <span className="file-icon">📑</span>
             <strong>{file.name}</strong>
             <button className="change-file-btn" onClick={() => setFile(null)}>Change File</button>
           </div>
           
           <p className="instruction">Select pages to delete (Red = Deleted)</p>

           <div className="pages-grid">
             {Array.from({ length: pageCount }, (_, i) => i + 1).map(pageNum => (
               <div 
                 key={pageNum}
                 className={`page-card ${pagesToDelete.includes(pageNum) ? 'deleted' : ''}`}
                 onClick={() => togglePage(pageNum)}
               >
                 <PageThumbnail file={file} pageNumber={pageNum} width={300} />
                 <span className="page-number-overlay">Page {pageNum}</span>
                 {pagesToDelete.includes(pageNum) && <div className="delete-overlay">❌</div>}
               </div>
             ))}
           </div>

           <div className="actions-bar">
             <button 
               className="merge-btn delete-action-btn" // Reusing merge-btn style for consistency
               onClick={onDelete}
               disabled={isProcessing || pagesToDelete.length === 0}
             >
               {isProcessing ? 'Processing...' : `Remove ${pagesToDelete.length} Page(s)`}
             </button>
           </div>
        </div>
      )}
    </div>
  );
}
