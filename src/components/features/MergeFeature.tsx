import { DragDropContext, DropResult } from '@hello-pangea/dnd';
import { useState } from 'react';
import { downloadPdf, generateTimestampedFilename, mergePdfs } from '../../utils/pdfHandler';
import { DropZone } from '../DropZone';
import { FileList } from '../FileList';

interface MergeFeatureProps {
  onBack: () => void;
}

export function MergeFeature({ onBack }: MergeFeatureProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isMerging, setIsMerging] = useState(false);

  const handleFilesAdded = (newFiles: File[]) => {
    setFiles(prev => [...prev, ...newFiles]);
  };

  const handleRemove = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const items = Array.from(files);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setFiles(items);
  };

  const onMerge = async () => {
    if (files.length === 0) return;
    setIsMerging(true);
    try {
      const mergedPdfBytes = await mergePdfs(files);
      const filename = generateTimestampedFilename();
      downloadPdf(mergedPdfBytes, filename);
    } catch (error) {
      console.error('Error merging PDFs:', error);
      alert('Failed to merge PDFs. Please check generic console errors.');
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <div className="feature-container">
      <div className="feature-header">
        <button onClick={onBack} className="back-btn">← Back</button>
        <h2>Merge PDFs</h2>
      </div>
      
      <DropZone onFilesAdded={handleFilesAdded} />
      
      <DragDropContext onDragEnd={handleDragEnd}>
        <FileList 
          files={files} 
          onRemove={handleRemove} 
        />
      </DragDropContext>

      {files.length > 0 && (
        <div className="actions-bar">
          <button 
            className="merge-btn" 
            onClick={onMerge} 
            disabled={isMerging}
          >
            {isMerging ? 'Merging...' : 'Merge PDFs'}
          </button>
          <button 
             className="clear-btn"
             onClick={() => setFiles([])}
             disabled={isMerging}
          >
            Clear All
          </button>
        </div>
      )}
    </div>
  );
}
